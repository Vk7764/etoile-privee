import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendCloudinarySignedParams,
  getCloudinaryUploadError,
  getCloudinaryUploadProgress,
  normalizeCloudinaryPublicId,
  uploadCloudinaryFile,
} from '../src/cloudinaryUpload.js';
import {
  createEmptyMediaDraft,
  getMediaReadinessIssues,
  getStagedMediaCounts,
  isMediaDraftForDifferentTribute,
  normalizeInterruptedMediaUpload,
} from '../src/mediaReadiness.js';
import { makeT } from '../src/i18n.js';
import { normalizeMessageQuotes } from '../src/displayText.js';

test('uploads exactly the backend-signed Cloudinary parameters', () => {
  const form = new FormData();
  form.append('file', new Blob(['image']), 'photo.jpg');
  const signedParams = {
    allowed_formats: 'jpg,png,webp',
    folder: 'etoile',
    overwrite: 'false',
    public_id: 'tribute_photo_abc',
    timestamp: 1700000000,
  };

  appendCloudinarySignedParams(form, {
    api_key: 'public-api-key',
    signature: 'signature',
    signed_params: signedParams,
  });

  for (const [name, value] of Object.entries(signedParams)) {
    assert.equal(form.get(name), String(value));
  }
  assert.equal(form.get('overwrite'), 'false');
  assert.equal(form.has('cloud_name'), false);
  assert.equal(form.has('resource_type'), false);
});

test('retains the complete Cloudinary error message', () => {
  const message = 'Invalid Signature abc. String to sign - allowed_formats=jpg,png,webp&folder=etoile';
  assert.equal(getCloudinaryUploadError({ error: { message } }), `Cloudinary upload failed: ${message}`);
});

test('normalizes folder-prefixed Cloudinary IDs before attaching uploaded media', () => {
  assert.equal(normalizeCloudinaryPublicId('etoile/tribute_photo_abc'), 'tribute_photo_abc');
  assert.equal(normalizeCloudinaryPublicId('tribute_photo_abc'), 'tribute_photo_abc');
  assert.throws(() => normalizeCloudinaryPublicId(''), /invalid asset identifier/i);
});

test('reports uploaded and remaining percentages from XHR progress events', () => {
  assert.deepEqual(
    getCloudinaryUploadProgress({ lengthComputable: true, loaded: 42, total: 100 }),
    { uploaded: 42, remaining: 58 },
  );
  assert.deepEqual(
    getCloudinaryUploadProgress({ lengthComputable: true, loaded: 120, total: 100 }),
    { uploaded: 100, remaining: 0 },
  );
  assert.equal(getCloudinaryUploadProgress({ lengthComputable: false, loaded: 42, total: 100 }), null);
});

test('streams XMLHttpRequest upload progress and finishes at 100 percent', async () => {
  const originalXhr = globalThis.XMLHttpRequest;
  const progressEvents = [];
  globalThis.XMLHttpRequest = class {
    upload = {};
    status = 200;
    responseText = JSON.stringify({ secure_url: 'https://cloud/photo.jpg' });
    open() {}
    send() {
      this.upload.onprogress({ lengthComputable: true, loaded: 42, total: 100 });
      this.onload();
    }
  };

  try {
    const result = await uploadCloudinaryFile('/upload', new FormData(), (progress) => {
      progressEvents.push(progress);
    });
    assert.equal(result.secure_url, 'https://cloud/photo.jpg');
    assert.deepEqual(progressEvents, [
      { uploaded: 42, remaining: 58 },
      { uploaded: 100, remaining: 0 },
    ]);
  } finally {
    if (originalXhr === undefined) delete globalThis.XMLHttpRequest;
    else globalThis.XMLHttpRequest = originalXhr;
  }
});

test('blocks checkout for each staged media item until it is attached', () => {
  const issues = getMediaReadinessIssues({
    photos: [{ id: 'p1', status: 'failed' }, { id: 'p2', status: 'queued' }],
    video: { id: 'v1', status: 'uploading' },
    voice: { status: 'failed' },
  });

  assert.deepEqual(issues.map(({ label, status }) => [label, status]), [
    ['Photo 1', 'failed'],
    ['Photo 2', 'queued'],
    ['Video', 'uploading'],
    ['Voice note', 'failed'],
  ]);
});

test('requires a public URL for every item marked attached', () => {
  const issues = getMediaReadinessIssues({
    photos: [{ id: 'p1', status: 'attached', url: 'blob:local-photo' }],
    video: { id: 'v1', status: 'attached', uploaded: { url: 'https://cloud/video.mp4' } },
    voice: { status: 'attached', url: 'blob:local-voice' },
  });

  assert.deepEqual(issues.map(({ label }) => label), ['Photo 1', 'Voice note']);
});

test('restores interrupted uploads as queued or already uploaded', () => {
  assert.equal(normalizeInterruptedMediaUpload({ status: 'uploading' }).status, 'queued');
  assert.deepEqual(
    normalizeInterruptedMediaUpload({
      status: 'uploading',
      uploaded: { url: 'https://cloud/photo.jpg' },
    }),
    { status: 'uploaded', uploaded: { url: 'https://cloud/photo.jpg' } },
  );
});

test('translates media upload and checkout labels in all supported locales', () => {
  const english = makeT('en');
  for (const locale of ['en', 'hi', 'hi-Latn', 'es', 'fr']) {
    const translations = makeT(locale);
    for (const key of [
      'media_retry_failed',
      'media_remove_failed',
      'media_status_queued',
      'media_status_uploading',
      'media_status_uploaded',
      'media_status_failed',
      'media_upload_progress_percent',
      'media_queued_checkout',
      'media_checkout_blocked',
      'media_preview_unuploaded',
      'media_voice_size_error',
      'media_draft_recovery',
      'media_staged_summary',
      'media_open_target',
      'media_discard_old',
      'media_discard_confirm',
      'media_discard_error',
    ]) {
      assert.ok(translations[key], `${locale} is missing ${key}`);
      if (locale !== 'en') {
        assert.notEqual(translations[key], english[key], `${locale} is using the English fallback for ${key}`);
      }
    }
  }
});

test('old cross-tribute media can be discarded without blocking a new tribute draft', () => {
  const oldDraft = {
    targetToken: 'old-token',
    photos: [{ id: 'p1', file: new Blob(['photo']), status: 'failed' }],
    video: { id: 'v1', file: new Blob(['video']), status: 'queued' },
    voice: null,
    pendingOrder: { order: { token: 'old-token' } },
  };
  assert.equal(isMediaDraftForDifferentTribute(oldDraft, '', ''), true);
  assert.deepEqual(getStagedMediaCounts(oldDraft), { photos: 1, video: 1, voice: 0 });

  const discardedDraft = createEmptyMediaDraft();
  assert.equal(isMediaDraftForDifferentTribute(discardedDraft, '', ''), false);
  assert.deepEqual(getMediaReadinessIssues(discardedDraft), []);
  assert.deepEqual(getStagedMediaCounts(discardedDraft), { photos: 0, video: 0, voice: 0 });
});

test('strips only unmatched outer message quotes and preserves balanced inner quotes', () => {
  assert.equal(normalizeMessageQuotes('A sincere message."'), 'A sincere message.');
  assert.equal(normalizeMessageQuotes('"A sincere message.'), 'A sincere message.');
  assert.equal(normalizeMessageQuotes('She said "hello" to me.'), 'She said "hello" to me.');
  assert.equal(normalizeMessageQuotes('A sincere “message.”'), 'A sincere “message.”');
  assert.equal(normalizeMessageQuotes('A sincere “message.'), 'A sincere “message.');
  assert.equal(normalizeMessageQuotes('“A sincere message.'), 'A sincere message.');
  assert.equal(normalizeMessageQuotes('A sincere message.”'), 'A sincere message.');
});
