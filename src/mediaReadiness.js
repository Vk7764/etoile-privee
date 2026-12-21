export function getMediaReadinessIssues({
  photos = [],
  video = null,
  voice = null,
  labels = {},
} = {}) {
  const issues = [];
  const hasPublicUrl = (value) => typeof value === 'string' && /^https?:\/\//i.test(value);

  photos.forEach((photo, index) => {
    const hasUploadedUrl = hasPublicUrl(photo?.url) || hasPublicUrl(photo?.uploaded?.url);
    if (photo?.status !== 'attached' || !hasUploadedUrl) {
      issues.push({
        key: photo?.id || `photo-${index}`,
        label: labels.photo?.replace('{index}', String(index + 1)) || `Photo ${index + 1}`,
        status: photo?.status || (photo?.uploaded?.url ? 'uploaded' : 'queued'),
      });
    }
  });

  const videoHasUrl = hasPublicUrl(video?.url) || hasPublicUrl(video?.uploaded?.url);
  if (video && (video.status !== 'attached' || !videoHasUrl)) {
    issues.push({
      key: video.id || 'video',
      label: labels.video || 'Video',
      status: video.status || (video.uploaded?.url ? 'uploaded' : 'queued'),
    });
  }

  const voiceHasUrl = hasPublicUrl(voice?.url) || hasPublicUrl(voice?.uploaded?.url);
  if (voice && (voice.status !== 'attached' || !voiceHasUrl)) {
    issues.push({
      key: 'voice',
      label: labels.voice || 'Voice note',
      status: voice.status || (voice.url ? 'uploaded' : 'queued'),
    });
  }

  return issues;
}

export function getMediaUploadStatus(item) {
  if (item?.status) return item.status;
  return item?.uploaded?.url ? 'uploaded' : 'queued';
}

export function normalizeInterruptedMediaUpload(item) {
  if (item?.status !== 'uploading') return item;
  return { ...item, status: item.uploaded?.url ? 'uploaded' : 'queued' };
}

export function isMediaDraftForDifferentTribute(draft, currentToken = '', pendingToken = '') {
  return Boolean(
    draft?.targetToken &&
    draft.targetToken !== currentToken &&
    draft.targetToken !== pendingToken
  );
}

export function getStagedMediaCounts(draft = {}) {
  return {
    photos: Array.isArray(draft.photos) ? draft.photos.length : 0,
    video: draft.video ? 1 : 0,
    voice: draft.voice ? 1 : 0,
  };
}

export function createEmptyMediaDraft() {
  return { photos: [], video: null, voice: null, targetToken: '', pendingOrder: null };
}
