import React from 'react';
import { Sparkles } from 'lucide-react';
import { birthdayText, getCakePhotoUrl } from './birthday.js';

export default function BirthdaySliceCard({
  recipientName,
  cakeStyle = 'classic',
  note = '',
  locale = 'en',
  onContinue,
  continueLabel,
}) {
  const name = recipientName || birthdayText(locale, 'birthday_star');
  const title = birthdayText(locale, 'slice_received_title').replaceAll('{name}', name);
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[radial-gradient(ellipse_at_50%_0%,rgba(212,175,55,0.16),transparent_62%),#050507] px-4 py-10 text-center text-[#FAF6EE]">
      <div className="w-full max-w-md rounded-3xl border border-[#D4AF37]/45 bg-[#0b090d]/90 p-6 shadow-[0_0_70px_rgba(212,175,55,0.18)] sm:p-8">
        <Sparkles className="mx-auto mb-3 h-5 w-5 text-[#e9cb74]" aria-hidden="true" />
        <h1 className="font-serif text-2xl leading-snug text-[#fff1bd] sm:text-3xl">{title}</h1>
        <div className="relative mx-auto my-7 h-52 w-52">
          <div className="absolute inset-0 rounded-full border-[6px] border-[#e7c76d] bg-[radial-gradient(circle,#211a1e_45%,#8d6823_100%)] shadow-[0_8px_30px_rgba(0,0,0,0.7)]" />
          <img
            src={getCakePhotoUrl(cakeStyle, 600)}
            alt={birthdayText(locale, cakeStyle)}
            className="absolute left-1/2 top-1/2 h-36 w-36 -translate-x-1/2 -translate-y-1/2 -rotate-6 rounded-xl border border-[#f3d780]/70 object-cover shadow-[0_6px_20px_rgba(0,0,0,0.6)]"
          />
        </div>
        {note && (
          <blockquote className="mx-auto rounded-2xl border border-[#D4AF37]/45 bg-[#D4AF37]/[0.07] px-4 py-3 font-serif text-base italic leading-relaxed text-[#fff1bd]">
            “{note}”
          </blockquote>
        )}
        {onContinue && (
          <button
            type="button"
            onClick={onContinue}
            className="mt-6 rounded-full border border-[#e5c56e]/70 bg-gradient-to-b from-[#fff0b5] to-[#c39b3b] px-6 py-3 text-sm font-semibold text-[#241606] transition hover:brightness-110"
          >
            {continueLabel || birthdayText(locale, 'slice_view_tribute')}
          </button>
        )}
      </div>
    </div>
  );
}