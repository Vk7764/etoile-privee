import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Mic, Music, Sparkles, Square, Trash2 } from 'lucide-react';
import BirthdaySurpriseTheatre from './BirthdaySurpriseTheatre.jsx';
import {
  BIRTHDAY_OPTIONS,
  birthdayText,
  getCakePhotoUrl,
  normalizeBirthdayConfig,
} from './birthday.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_VOICE_BYTES = 3 * 1024 * 1024;

function VoiceWishRecorder({ locale, previewUrl, onChange, busy, error }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [localError, setLocalError] = useState('');
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(0);

  const stopTracks = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(
    () => () => {
      window.clearInterval(timerRef.current);
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        recorder.stop();
      }
      stopTracks();
    },
    [],
  );

  const stop = () => {
    window.clearInterval(timerRef.current);
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== 'inactive') recorder.stop();
  };

  const start = async () => {
    setLocalError('');
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setLocalError(birthdayText(locale, 'voice_unsupported'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((candidate) =>
        MediaRecorder.isTypeSupported?.(candidate),
      );
      const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data?.size) chunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stopTracks();
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || type || 'audio/webm' });
        if (blob.size > MAX_VOICE_BYTES) {
          setLocalError(birthdayText(locale, 'voice_wish_size_error'));
          return;
        }
        if (blob.size > 0) onChange(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setSeconds(0);
      setRecording(true);
      let elapsed = 0;
      timerRef.current = window.setInterval(() => {
        elapsed += 1;
        setSeconds(elapsed);
        if (elapsed >= 20) stop();
      }, 1000);
    } catch (err) {
      stopTracks();
      setLocalError(
        birthdayText(
          locale,
          err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError'
            ? 'mic_denied'
            : 'mic_error',
        ),
      );
    }
  };

  return (
    <div className="mt-3">
      {recording ? (
        <div className="flex items-center gap-2">
          <span className="animate-pulse text-xs text-rose-200">
            {birthdayText(locale, 'voice_wish_recording').replace('{seconds}', String(seconds))}
          </span>
          <button
            type="button"
            onClick={stop}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-rose-500/80 px-3 py-1.5 text-xs font-semibold text-white"
          >
            <Square className="h-3 w-3" />
            {birthdayText(locale, 'voice_wish_stop')}
          </button>
        </div>
      ) : previewUrl ? (
        <div className="flex items-center gap-2">
          <audio controls src={previewUrl} className="h-9 min-w-0 flex-1" />
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={busy}
            aria-label={birthdayText(locale, 'voice_wish_remove')}
            title={birthdayText(locale, 'voice_wish_remove')}
            className="rounded-lg border border-rose-300/25 p-2 text-rose-200 disabled:opacity-50"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#D4AF37]/35 bg-black/20 px-3 py-3 text-xs text-[#f6df9a] transition hover:bg-[#D4AF37]/10 disabled:opacity-50"
        >
          <Mic className="h-4 w-4" />
          {birthdayText(locale, 'voice_wish_record')}
        </button>
      )}
      {busy && <p className="mt-2 text-[11px] text-[#f6df9a]/80">{birthdayText(locale, 'voice_wish_uploading')}</p>}
      {(localError || error) && (
        <p role="alert" className="mt-2 text-[11px] text-rose-200">{localError || error}</p>
      )}
    </div>
  );
}

export default function BirthdayExperience({
  config,
  recipientName,
  senderName,
  interaction = {},
  onAction,
  onConfigChange,
  onSurprisePhotoChange,
  surprisePhotoPreview = '',
  voiceWishPreview = '',
  onVoiceWishChange,
  voiceWishBusy = false,
  voiceWishError = '',
  sliceShareUrl = '',
  photoError = '',
  photoBusy = false,
  previewMode = false,
  actionBusy = false,
  actionError = '',
  locale = 'en',
  compact = false,
}) {
  const settings = useMemo(() => normalizeBirthdayConfig(config), [config]);
  const [theatreOpen, setTheatreOpen] = useState(false);
  const [photoValidationError, setPhotoValidationError] = useState('');
  const swipeStartRef = useRef(null);
  const builderMode = Boolean(onConfigChange);
  const recipientCakeName = recipientName || birthdayText(locale, 'birthday_star');
  const wishName = (settings.cake_name || '').trim() || recipientCakeName;
  const currentCake = BIRTHDAY_OPTIONS.cake_style.indexOf(settings.cake_style);
  const displayedPhoto = surprisePhotoPreview || settings.surprise_photo_url || '';

  const selectCake = (index) => {
    const wrapped = (index + BIRTHDAY_OPTIONS.cake_style.length) % BIRTHDAY_OPTIONS.cake_style.length;
    onConfigChange?.({ cake_style: BIRTHDAY_OPTIONS.cake_style[wrapped] });
  };

  const updatePhoto = (file) => {
    setPhotoValidationError('');
    if (!file) {
      onSurprisePhotoChange?.(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > MAX_PHOTO_BYTES) {
      setPhotoValidationError(birthdayText(locale, 'photo_size_error'));
      return;
    }
    onSurprisePhotoChange?.(file);
  };

  if (!builderMode) {
    return (
      <>
        <section className={`${compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'} mx-auto max-w-2xl rounded-3xl border border-[#D4AF37]/45 bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,175,55,0.13),transparent_62%),linear-gradient(135deg,#171016,#09080c)] text-center shadow-[0_16px_60px_rgba(0,0,0,0.4)]`}>
          <Sparkles className="mx-auto mb-3 h-5 w-5 text-[#e9cb74]" aria-hidden="true" />
          <h2 className="font-serif text-xl text-[#fff1bd] sm:text-2xl">{birthdayText(locale, 'invitation')}</h2>
          <button
            type="button"
            onClick={() => setTheatreOpen(true)}
            className="mt-5 rounded-full border border-[#e5c56e]/70 bg-gradient-to-b from-[#fff0b5] to-[#c39b3b] px-6 py-3 text-sm font-semibold text-[#241606] shadow-[0_0_22px_rgba(212,175,55,0.2)] transition hover:brightness-110"
          >
            {birthdayText(locale, previewMode ? 'preview_surprise' : 'open_surprise')}
          </button>
        </section>
        <BirthdaySurpriseTheatre
          open={theatreOpen}
          onClose={() => setTheatreOpen(false)}
          config={settings}
          recipientName={recipientCakeName}
          senderName={senderName || ''}
          locale={locale}
          interaction={interaction}
          onAction={onAction}
          actionBusy={actionBusy}
          actionError={actionError}
          previewMode={previewMode}
          surprisePhotoPreview={surprisePhotoPreview}
          voiceWishPreview={voiceWishPreview}
          sliceShareUrl={sliceShareUrl}
        />
      </>
    );
  }

  const handleSwipeStart = (event) => {
    if (event.target.closest?.('button')) return;
    swipeStartRef.current = { x: event.clientX, pointerId: event.pointerId };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handleSwipeEnd = (event) => {
    if (!swipeStartRef.current || swipeStartRef.current.pointerId !== event.pointerId) return;
    const difference = event.clientX - swipeStartRef.current.x;
    swipeStartRef.current = null;
    if (Math.abs(difference) > 48) selectCake(currentCake + (difference < 0 ? 1 : -1));
  };

  return (
    <>
      <section className="mx-auto w-full max-w-2xl rounded-3xl border border-[#D4AF37]/30 bg-[#0b090d]/95 p-4 text-left shadow-[0_20px_65px_rgba(0,0,0,0.35)] sm:p-6">
        <header className="mb-5 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#D4AF37]">
            {birthdayText(locale, 'title')}
          </p>
          <p className="mt-1 text-xs text-[#FAF6EE]/55">{birthdayText(locale, 'note')}</p>
        </header>

        <fieldset>
          <legend className="mb-3 text-[10px] font-semibold uppercase tracking-[0.17em] text-[#FAF6EE]/65">
            {birthdayText(locale, 'cake')}
          </legend>
          <div
            className="relative overflow-hidden rounded-[1.4rem] border border-[#D4AF37]/35 bg-[#100d10] shadow-[0_0_32px_rgba(212,175,55,0.08)]"
            onPointerDown={handleSwipeStart}
            onPointerUp={handleSwipeEnd}
            onPointerCancel={handleSwipeEnd}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft') selectCake(currentCake - 1);
              if (event.key === 'ArrowRight') selectCake(currentCake + 1);
            }}
            tabIndex={0}
            style={{ touchAction: 'pan-y' }}
          >
            <img
              key={settings.cake_style}
              src={getCakePhotoUrl(settings.cake_style, 1600)}
              alt={birthdayText(locale, settings.cake_style)}
              draggable={false}
              className="aspect-[16/10] w-full select-none object-cover sm:aspect-[2/1]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/5" />
            <button
              type="button"
              onClick={() => selectCake(currentCake - 1)}
              aria-label={birthdayText(locale, 'previous_cake')}
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-sm transition hover:border-[#D4AF37]/70 hover:bg-black/70"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => selectCake(currentCake + 1)}
              aria-label={birthdayText(locale, 'next_cake')}
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-sm transition hover:border-[#D4AF37]/70 hover:bg-black/70"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <p aria-live="polite" className="absolute bottom-4 left-16 right-16 text-center font-serif text-lg text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.85)]">
              {birthdayText(locale, settings.cake_style)}
            </p>
          </div>
          <div className="mt-3 flex items-center justify-center gap-2" role="group" aria-label={birthdayText(locale, 'cake')}>
            {BIRTHDAY_OPTIONS.cake_style.map((style, index) => (
              <button
                key={style}
                type="button"
                onClick={() => selectCake(index)}
                aria-label={birthdayText(locale, style)}
                aria-current={index === currentCake ? 'true' : undefined}
                className={`h-1.5 rounded-full transition-all ${
                  index === currentCake ? 'w-6 bg-[#e7c76d]' : 'w-1.5 bg-white/25 hover:bg-white/50'
                }`}
              />
            ))}
          </div>
        </fieldset>

        <div className="mt-5 grid gap-3">
          <label className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FAF6EE]/65">
            {birthdayText(locale, 'cake_name')}
            <input
              type="text"
              maxLength={40}
              value={settings.cake_name}
              onChange={(event) => onConfigChange({ cake_name: event.target.value })}
              placeholder={recipientCakeName || birthdayText(locale, 'cake_name_hint')}
              className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#070609] px-3 py-2.5 text-sm font-normal normal-case tracking-normal text-[#FAF6EE] outline-none placeholder:text-[#FAF6EE]/30 focus:border-[#D4AF37]/60"
            />
          </label>

        </div>

        <p className="mt-5 flex items-center gap-2 rounded-xl border border-[#D4AF37]/30 bg-[#D4AF37]/[0.06] px-3.5 py-3 text-xs text-[#fff1bd]">
          <Music className="h-3.5 w-3.5 shrink-0 text-[#e7c76d]" />
          {birthdayText(locale, 'song_single').replace('{name}', wishName)}
        </p>

        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#FAF6EE]/85">{birthdayText(locale, 'surprise_photo')}</p>
              <p className="mt-1 text-[10px] text-[#FAF6EE]/45">{birthdayText(locale, 'surprise_photo_hint')}</p>
            </div>
            {displayedPhoto && (
              <button
                type="button"
                onClick={() => updatePhoto(null)}
                className="text-[10px] text-[#e7c76d] hover:text-[#fff1bd]"
              >
                {birthdayText(locale, 'remove_photo')}
              </button>
            )}
          </div>
          <label className="mt-3 flex cursor-pointer items-center justify-center rounded-xl border border-dashed border-[#D4AF37]/35 bg-black/20 px-3 py-3 text-xs text-[#f6df9a] transition hover:bg-[#D4AF37]/10">
            {photoBusy ? birthdayText(locale, 'photo_uploading') : birthdayText(locale, 'add_photo')}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={photoBusy}
              onChange={(event) => updatePhoto(event.target.files?.[0] || null)}
              className="sr-only"
            />
          </label>
          {displayedPhoto && (
            <img
              src={displayedPhoto}
              alt={birthdayText(locale, 'surprise_photo')}
              className="mt-3 max-h-44 w-full rounded-xl object-cover"
            />
          )}
          {(photoValidationError || photoError) && (
            <p role="alert" className="mt-2 text-[11px] text-rose-200">{photoValidationError || photoError}</p>
          )}
        </div>

        <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.025] p-3.5">
          <p className="text-xs font-semibold text-[#FAF6EE]/85">{birthdayText(locale, 'voice_wish_title')}</p>
          <p className="mt-1 text-[10px] text-[#FAF6EE]/45">{birthdayText(locale, 'voice_wish_hint')}</p>
          <VoiceWishRecorder
            locale={locale}
            previewUrl={voiceWishPreview}
            onChange={(blob) => onVoiceWishChange?.(blob)}
            busy={voiceWishBusy}
            error={voiceWishError}
          />
        </div>

        <button
          type="button"
          onClick={() => setTheatreOpen(true)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-gradient-to-r from-[#d8b650]/20 via-[#f3d780]/15 to-[#d8b650]/20 px-4 py-3 text-sm font-semibold text-[#fff1bd] shadow-[0_0_20px_rgba(212,175,55,0.08)] transition hover:border-[#D4AF37]/75 hover:bg-[#D4AF37]/20"
        >
          <Sparkles className="h-4 w-4" />
          {birthdayText(locale, 'preview_surprise')}
        </button>
      </section>
      <BirthdaySurpriseTheatre
        open={theatreOpen}
        onClose={() => setTheatreOpen(false)}
        config={settings}
        recipientName={recipientCakeName}
        senderName={senderName || ''}
        locale={locale}
        interaction={{}}
        previewMode
        surprisePhotoPreview={surprisePhotoPreview}
        voiceWishPreview={voiceWishPreview}
      />
    </>
  );
}
