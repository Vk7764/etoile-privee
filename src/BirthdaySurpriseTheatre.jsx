import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Mic, MicOff, Sparkles, X, ZoomIn } from 'lucide-react';
import { birthdayText, getCakePhotoUrl, normalizeBirthdayConfig } from './birthday.js';
import { playBirthdaySong, stopBirthdaySong } from './birthdayMusic.js';
import BirthdaySliceCard from './BirthdaySliceCard.jsx';

const CONFETTI = Array.from({ length: 32 }, (_, index) => ({
  left: `${(index * 37 + 11) % 100}%`,
  dx: `${((index * 53) % 170) - 85}px`,
  dy: `${38 + ((index * 29) % 110)}px`,
  rotate: `${180 + ((index * 47) % 360)}deg`,
  delay: `${(index % 9) * 35}ms`,
  color: ['#f8dc86', '#d4af37', '#fff0b3', '#b8860b'][index % 4],
}));

function text(locale, key, values = {}) {
  return Object.entries(values).reduce(
    (result, [name, value]) => result.replaceAll(`{${name}}`, value || ''),
    birthdayText(locale, key),
  );
}

function playBreathWhoosh() {
  try {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) return;
    const context = new AudioContextConstructor();
    const length = Math.floor(context.sampleRate * 0.75);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      const progress = index / length;
      samples[index] = (Math.random() * 2 - 1) * Math.sin(Math.PI * progress) * (1 - progress * 0.4);
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(700, context.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2300, context.currentTime + 0.42);
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, context.currentTime + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.75);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.start();
    source.stop(context.currentTime + 0.8);
    source.onended = () => context.close().catch(() => {});
  } catch {
    // The visual celebration remains available if the browser blocks audio.
  }
}

const SIGNATURE_SONG = 'family_chorus';

function prefersReducedMotion() {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function playFxTone(ctx, freq, start, length, peak) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + length + 0.05);
}

function playFxPop(ctx) {
  const now = ctx.currentTime;
  const length = Math.floor(ctx.sampleRate * 0.12);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    data[index] = (Math.random() * 2 - 1) * Math.pow(1 - index / length, 3);
  }
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  filter.type = 'highpass';
  filter.frequency.value = 900;
  gain.gain.value = 0.14;
  source.buffer = buffer;
  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
  [1318.5, 1568, 1975.5, 2349.3].forEach((freq, index) => {
    playFxTone(ctx, freq, now + 0.08 + index * 0.07, 0.5, 0.03);
  });
}

function playFxIgnite(ctx) {
  const now = ctx.currentTime;
  const duration = 0.07 + Math.random() * 0.04;
  const length = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index += 1) {
    const t = index / length;
    const envelope = Math.min(1, t / 0.12) * Math.pow(1 - t, 1.8);
    data[index] = (Math.random() * 2 - 1) * envelope;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = 0.9 + Math.random() * 0.25;
  const hiss = ctx.createBiquadFilter();
  hiss.type = 'bandpass';
  hiss.frequency.value = 1100 + Math.random() * 600;
  hiss.Q.value = 0.6;
  const puff = ctx.createBiquadFilter();
  puff.type = 'lowpass';
  puff.frequency.value = 260;
  const hissGain = ctx.createGain();
  hissGain.gain.value = 0.05 + Math.random() * 0.025;
  const puffGain = ctx.createGain();
  puffGain.gain.value = 0.11 + Math.random() * 0.04;
  source.connect(hiss);
  hiss.connect(hissGain);
  hissGain.connect(ctx.destination);
  source.connect(puff);
  puff.connect(puffGain);
  puffGain.connect(ctx.destination);
  source.start(now);
}

// Dense field: 3 depth rows + 1 hero. Array order is the ignition order (hero last).
const CANDLE_FIELD = (() => {
  const rows = [
    { n: 10, from: 5, to: 95, bottom: 56, w: 24, o: 0.6 },
    { n: 8, from: 9, to: 91, bottom: 33, w: 34, o: 0.8 },
    { n: 6, from: 14, to: 86, bottom: 9, w: 48, o: 1 },
  ];
  const items = [];
  rows.forEach((row, rowIndex) => {
    const step = (row.to - row.from) / (row.n - 1);
    const rowItems = Array.from({ length: row.n }, (_, i) => ({
      x: row.from + step * i + (((i * 7 + rowIndex * 3) % 5) - 2) * 0.35,
      bottom: row.bottom + (((i * 5 + rowIndex) % 3) - 1) * 1.2,
      w: row.w + ((i + rowIndex) % 3) * 2,
      o: row.o,
      row: rowIndex,
      seed: rowIndex * 10 + i,
    }));
    rowItems.sort((a, b) => Math.abs(b.x - 50) - Math.abs(a.x - 50));
    items.push(...rowItems);
  });
  items.push({ x: 50, bottom: 15, w: 62, o: 1, row: 3, seed: 99, hero: true });
  return items;
})();

const CandleUnit = React.memo(function CandleUnit({ w, lit, blown, hero, seed }) {
  const uid = useId().replace(/:/g, '');
  const h = Math.round(w * 0.95);
  const flameW = Math.max(7, Math.round(w * 0.34));
  const flameH = Math.max(16, Math.round(w * 0.86));
  const baseY = Math.round(h * 0.84);
  const poolW = Math.round(w * (hero ? 9 : 6.5));
  const poolH = Math.round(w * (hero ? 6 : 4.2));
  const floorW = Math.round(w * 5.2);
  const flickerDelay = `${-((seed * 137) % 900)}ms`;
  const fade = { opacity: lit ? 1 : 0, transition: 'opacity 700ms ease-out' };
  const bodyPath = 'M4 14 L4 50 Q4 56 30 56 Q56 56 56 50 L56 14 Z';

  return (
    <div className="relative" style={{ width: w, height: h }}>
      <span
        className="absolute left-1/2 rounded-full"
        style={{
          ...fade,
          width: poolW,
          height: poolH,
          marginLeft: -poolW / 2,
          bottom: baseY + flameH * 0.35 - poolH / 2,
          background:
            'radial-gradient(closest-side, rgba(255,178,84,0.38), rgba(255,140,50,0.13) 58%, rgba(255,120,30,0) 100%)',
        }}
      />
      <span
        className="absolute left-1/2 rounded-full"
        style={{
          ...fade,
          width: floorW,
          height: Math.round(w * 1.05),
          marginLeft: -floorW / 2,
          bottom: -Math.round(w * 0.5),
          background:
            'radial-gradient(closest-side, rgba(255,170,70,0.4), rgba(255,140,40,0.1) 60%, rgba(255,120,30,0) 100%)',
        }}
      />
      <svg viewBox="0 0 60 57" className="absolute inset-0 h-full w-full overflow-visible">
        <defs>
          <linearGradient id={`${uid}-d`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#1c1610" />
            <stop offset="0.45" stopColor="#2a2118" />
            <stop offset="1" stopColor="#100c08" />
          </linearGradient>
          <linearGradient id={`${uid}-w`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#d98f3e" />
            <stop offset="0.35" stopColor="#ffe2a8" />
            <stop offset="0.55" stopColor="#fff4d6" />
            <stop offset="0.85" stopColor="#e9a24c" />
            <stop offset="1" stopColor="#b8681f" />
          </linearGradient>
          <radialGradient id={`${uid}-t`} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#fffbe6" />
            <stop offset="0.5" stopColor="#ffd37a" />
            <stop offset="1" stopColor="#f0a040" />
          </radialGradient>
        </defs>
        <ellipse cx="30" cy="53" rx="27" ry="4.5" fill="#000000" opacity="0.55" />
        <path d={bodyPath} fill={`url(#${uid}-d)`} stroke="#d4af37" strokeOpacity="0.14" strokeWidth="0.6" />
        <g style={fade}>
          <path d={bodyPath} fill={`url(#${uid}-w)`} />
          <rect x="4" y="31" width="52" height="2.4" fill="#d4af37" opacity="0.55" />
        </g>
        <ellipse cx="30" cy="14" rx="26" ry="7" fill="#33291d" />
        <g style={fade}>
          <ellipse cx="30" cy="14" rx="26" ry="7" fill={`url(#${uid}-t)`} />
        </g>
        <ellipse cx="30" cy="14" rx="26" ry="7" fill="none" stroke="#d4af37" strokeOpacity="0.25" strokeWidth="0.6" />
        <path d="M30 14 L30.6 7.5" stroke="#1a1210" strokeWidth="1.6" strokeLinecap="round" />
      </svg>

      {lit && (
        <span
          className="bday-theatre-ignite pointer-events-none absolute left-1/2"
          style={{ bottom: baseY, width: flameW, height: flameH, marginLeft: -flameW / 2 }}
        >
          <span
            className="bday-theatre-flame absolute inset-0"
            style={{
              animationDelay: flickerDelay,
              transform:
                'skewX(calc(var(--wind, 0) * 52deg)) scale(calc(1 - var(--wind, 0) * 0.2), calc(1 - var(--wind, 0) * 0.34))',
              transition: 'transform 80ms linear',
            }}
          >
            <svg viewBox="0 0 20 40" className="h-full w-full overflow-visible">
              <defs>
                <radialGradient id={`${uid}-fo`} cx="0.5" cy="0.75" r="0.65">
                  <stop offset="0" stopColor="#fff6cf" />
                  <stop offset="0.35" stopColor="#ffc54a" />
                  <stop offset="0.7" stopColor="#ff8a1e" />
                  <stop offset="1" stopColor="#ff640a" stopOpacity="0" />
                </radialGradient>
                <radialGradient id={`${uid}-fi`} cx="0.5" cy="0.7" r="0.6">
                  <stop offset="0" stopColor="#ffffff" />
                  <stop offset="1" stopColor="#fff3b0" />
                </radialGradient>
              </defs>
              <path
                d="M10 1 C12.5 9 19 16 19 26 C19 33.5 15 39 10 39 C5 39 1 33.5 1 26 C1 16 7.5 9 10 1 Z"
                fill={`url(#${uid}-fo)`}
              />
              <path
                d="M10 14 C12 19 15 22 15 28 C15 33 12.8 36.5 10 36.5 C7.2 36.5 5 33 5 28 C5 22 8 19 10 14 Z"
                fill={`url(#${uid}-fi)`}
              />
              <ellipse cx="10" cy="35.5" rx="3.6" ry="3" fill="#5aa7ff" opacity="0.55" />
            </svg>
          </span>
        </span>
      )}

      {blown && (
        <span
          className="pointer-events-none absolute left-1/2"
          style={{ bottom: baseY + flameH * 0.3, width: 1, height: 1 }}
        >
          {[0, 1].map((index) => (
            <span
              key={index}
              className="bday-theatre-wisp absolute rounded-full bg-white/25 blur-md"
              style={{
                left: 0,
                bottom: 0,
                width: flameW * 1.2,
                height: flameW * 2,
                animationDelay: `${index * 300 + (seed % 5) * 60}ms`,
              }}
            />
          ))}
        </span>
      )}
    </div>
  );
});

function CandleField({ litCount, blown, wind }) {
  const scale =
    typeof window === 'undefined' ? 1 : Math.max(0.6, Math.min(1, window.innerWidth / 1000));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-[44vh] max-h-[440px] min-h-[260px]"
      style={{ '--wind': wind }}
    >
      <div
        className="absolute inset-x-0 bottom-0 h-[18%]"
        style={{
          background: 'linear-gradient(180deg, rgba(2,2,4,0) 0%, rgba(14,10,7,0.85) 38%, #050403 100%)',
          borderTop: '1px solid rgba(212,175,55,0.07)',
        }}
      />
      {CANDLE_FIELD.map((candle, index) => {
        const lit = index < litCount && !blown;
        return (
          <div
            key={index}
            className="absolute"
            style={{
              left: `${candle.x}%`,
              bottom: `${candle.bottom}%`,
              transform: 'translateX(-50%)',
              zIndex: candle.row + 1,
              opacity: lit ? Math.min(1, candle.o + 0.25) : candle.o,
              transition: 'opacity 600ms ease-out',
            }}
          >
            <CandleUnit
              w={Math.round(candle.w * scale)}
              lit={lit}
              blown={blown && index < litCount}
              hero={Boolean(candle.hero)}
              seed={candle.seed}
            />
          </div>
        );
      })}
    </div>
  );
}

function Tassel() {
  return (
    <svg width="22" height="50" viewBox="0 0 22 50" aria-hidden="true">
      <circle cx="11" cy="7" r="5" fill="#e8c766" />
      <rect x="7" y="11" width="8" height="5" fill="#b8892b" />
      <path d="M4 16 H18 L20 48 H2 Z" fill="#d4af37" />
      <path d="M7 16 V48 M11 16 V48 M15 16 V48" stroke="#8a6a1e" strokeWidth="1" opacity="0.6" />
    </svg>
  );
}

const DRAPE_Y = [0, 12.5, 25, 37.5, 50, 62.5, 75, 87.5, 100];
const DRAPE_OPEN_EDGE = [9, 8, 7, 6, 6, 6, 7, 8, 9];

function drapeClip(open, side, extra = 0) {
  const xs = DRAPE_Y.map((_, i) => Math.min(100, (open ? DRAPE_OPEN_EDGE[i] : 98.6) + extra));
  const pts =
    side === 'left'
      ? [[0, 0], ...xs.map((x, i) => [x, DRAPE_Y[i]]), [0, 100]]
      : [[100, 0], ...xs.map((x, i) => [100 - x, DRAPE_Y[i]]), [100, 100]];
  return `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
}

function OperaTieback({ side, open }) {
  const left = side === 'left';
  return (
    <div
      className="absolute"
      style={{
        top: '62.5%',
        [left ? 'left' : 'right']: 0,
        width: '9%',
        height: 0,
        opacity: open ? 1 : 0,
        transition: 'opacity 900ms ease 1.7s',
      }}
    >
      <span
        className="absolute"
        style={{
          top: 0,
          [left ? 'left' : 'right']: 0,
          width: '100%',
          height: 6,
          borderRadius: 3,
          background: 'linear-gradient(180deg,#fff0b5,#b88a2e 55%,#6a4d14)',
          boxShadow: '0 2px 6px rgba(0,0,0,0.6)',
          transform: `rotate(${left ? 3 : -3}deg)`,
          transformOrigin: left ? '0 50%' : '100% 50%',
        }}
      />
      <span
        className="absolute"
        style={{
          top: 4,
          [left ? 'right' : 'left']: 0,
          transform: `translateX(${left ? 50 : -50}%)`,
        }}
      >
        <Tassel />
      </span>
    </div>
  );
}

function OperaValance() {
  const uid = useId().replace(/:/g, '');
  const swags = [
    { xa: 0, xb: 350, d: 94 },
    { xa: 650, xb: 1000, d: 94 },
    { xa: 285, xb: 715, d: 128 },
  ];
  return (
    <div className="bday-opera-valance" aria-hidden="true">
      <svg
        viewBox="0 0 1000 170"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={`${uid}-v`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#070d26" />
            <stop offset="0.5" stopColor="#1b3274" />
            <stop offset="1" stopColor="#0c1844" />
          </linearGradient>
          <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8a6a1e" />
            <stop offset="0.25" stopColor="#f6dc86" />
            <stop offset="0.5" stopColor="#b88a2e" />
            <stop offset="0.75" stopColor="#fff0b5" />
            <stop offset="1" stopColor="#8a6a1e" />
          </linearGradient>
        </defs>
        {swags.map((s, index) => {
          const c = 46 + (s.d - 46) / 0.75;
          const hem = `M ${s.xb} 46 C ${s.xb - 55} ${c} ${s.xa + 55} ${c} ${s.xa} 46`;
          const mid = (s.xa + s.xb) / 2;
          const bez = (t) => {
            const u = 1 - t;
            return [
              u * u * u * s.xb + 3 * u * u * t * (s.xb - 55) + 3 * u * t * t * (s.xa + 55) + t * t * t * s.xa,
              u * u * u * 46 + 3 * u * u * t * c + 3 * u * t * t * c + t * t * t * 46,
            ];
          };
          const folds = Array.from({ length: 6 }, (_, k) => {
            const t = (k + 1) / 7;
            const [hx, hy] = bez(t);
            const tx = s.xb - (s.xb - s.xa) * t;
            const bend = (hx - mid) * 0.18;
            return `M ${tx} 26 Q ${(tx + hx) / 2 - bend} ${(26 + hy) / 2} ${hx} ${hy}`;
          });
          return (
            <g key={index}>
              <path
                d={hem}
                transform="translate(0 9)"
                fill="none"
                stroke="#c9a24a"
                strokeWidth="10"
                strokeDasharray="2 3"
                opacity="0.9"
                vectorEffect="non-scaling-stroke"
              />
              <path d={`${hem} L ${s.xa} 20 L ${s.xb} 20 Z`} fill={`url(#${uid}-v)`} />
              {folds.map((d, k) => (
                <g key={k}>
                  <path d={d} fill="none" stroke="rgba(160,185,255,0.2)" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
                  <path d={d} transform="translate(5 0)" fill="none" stroke="rgba(0,0,12,0.35)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                </g>
              ))}
              <path
                d={hem}
                transform="translate(0 -9)"
                fill="none"
                stroke="#f6dc86"
                strokeOpacity="0.55"
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
              <path d={hem} fill="none" stroke={`url(#${uid}-g)`} strokeWidth="5" vectorEffect="non-scaling-stroke" />
            </g>
          );
        })}
        <rect x="0" y="0" width="1000" height="34" fill={`url(#${uid}-v)`} />
        <rect x="0" y="31" width="1000" height="4" fill={`url(#${uid}-g)`} />
      </svg>
      {['31.8%', '68.2%'].map((left) => (
        <span key={left} className="absolute" style={{ left, top: '24%', transform: 'translateX(-50%)' }}>
          <Tassel />
        </span>
      ))}
    </div>
  );
}

function OperaCurtains({ open }) {
  return (
    <>
      <OperaValance />
      {['left', 'right'].map((side) => (
        <div key={side} className={`bday-opera-side bday-opera-${side}`} aria-hidden="true">
          <div className="bday-opera-gold" style={{ clipPath: drapeClip(open, side, 1.7) }} />
          <div className="bday-opera-velvet" style={{ clipPath: drapeClip(open, side, 0) }}>
            <div className={`bday-opera-folds ${open ? 'is-open' : ''}`} />
          </div>
          <OperaTieback side={side} open={open} />
        </div>
      ))}
    </>
  );
}

// Legacy layout, no longer rendered. Safe to delete along with CandleStage.
// Ceremony order: outer background candles first, hero candle last.
const CANDLE_LAYOUT = [
  { x: 7, y: 36, w: 20, o: 0.62 },
  { x: 93, y: 36, w: 20, o: 0.62 },
  { x: 20, y: 30, w: 24, o: 0.74 },
  { x: 80, y: 30, w: 24, o: 0.74 },
  { x: 12, y: 6, w: 28, o: 0.82 },
  { x: 88, y: 6, w: 28, o: 0.82 },
  { x: 32, y: 16, w: 32, o: 0.92 },
  { x: 68, y: 16, w: 32, o: 0.92 },
  { x: 50, y: 0, w: 44, o: 1, hero: true },
];

const CANDLE_BODY = 'M17 36 Q30 28 43 36 L46 52 L46 206 Q46 213 39 213 L21 213 Q14 213 14 206 L14 52 Z';

function IvoryCandle({ width, lit, blown, wind }) {
  const uid = useId().replace(/:/g, '');
  const height = Math.round(width * (220 / 60));
  const flameW = Math.round(width * 0.5);
  const flameH = Math.round(width * 1.05);
  const flameBottom = Math.round(height * 0.895);

  return (
    <div className="relative" style={{ width, height }}>
      <svg
        viewBox="0 0 60 220"
        className="absolute inset-0 h-full w-full overflow-visible"
        style={{ filter: 'drop-shadow(0 6px 8px rgba(0,0,0,0.55))' }}
      >
        <defs>
          <linearGradient id={`${uid}-wax`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#b8a884" />
            <stop offset="0.18" stopColor="#efe4c8" />
            <stop offset="0.42" stopColor="#fffaf0" />
            <stop offset="0.7" stopColor="#eadfc3" />
            <stop offset="1" stopColor="#a8976f" />
          </linearGradient>
          <linearGradient id={`${uid}-gold`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#5a431a" />
            <stop offset="0.22" stopColor="#c9a24a" />
            <stop offset="0.45" stopColor="#f6dc86" />
            <stop offset="0.7" stopColor="#b88a2e" />
            <stop offset="1" stopColor="#4a3414" />
          </linearGradient>
          <linearGradient id={`${uid}-shade`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#000000" stopOpacity="0.35" />
            <stop offset="0.3" stopColor="#000000" stopOpacity="0" />
            <stop offset="0.7" stopColor="#000000" stopOpacity="0" />
            <stop offset="1" stopColor="#000000" stopOpacity="0.45" />
          </linearGradient>
          <clipPath id={`${uid}-clip`}>
            <path d={CANDLE_BODY} />
          </clipPath>
        </defs>
        <ellipse cx="30" cy="214" rx="22" ry="4" fill="#000000" opacity="0.45" />
        <path d={CANDLE_BODY} fill={`url(#${uid}-wax)`} />
        <g clipPath={`url(#${uid}-clip)`}>
          {Array.from({ length: 14 }, (_, k) => {
            const y = 30 + k * 14;
            return (
              <path
                key={k}
                d={`M12 ${y} Q30 ${y + 3} 48 ${y + 12} L48 ${y + 19} Q30 ${y + 10} 12 ${y + 7} Z`}
                fill={`url(#${uid}-gold)`}
                stroke="#3a2a0a"
                strokeOpacity="0.35"
                strokeWidth="0.5"
              />
            );
          })}
          <rect x="14" y="30" width="32" height="186" fill={`url(#${uid}-shade)`} />
        </g>
        <ellipse cx="30" cy="35" rx="13" ry="4.2" fill="#f4ead2" />
        <ellipse cx="30" cy="35" rx="4.5" ry="1.8" fill="#bfae86" />
        <path d="M30 33 Q31 27 30 21" stroke="#1b1310" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </svg>

      {lit && (
        <span
          className="bday-theatre-ignite pointer-events-none absolute left-1/2"
          style={{ bottom: flameBottom, width: flameW, height: flameH, marginLeft: -flameW / 2 }}
        >
          <span
            className="absolute left-1/2 top-1/2 rounded-full bg-orange-400/25 blur-xl"
            style={{ width: flameW * 3, height: flameW * 3, transform: 'translate(-50%, -55%)' }}
          />
          <span
            className="bday-theatre-flame absolute inset-0"
            style={{
              transform: `skewX(${wind * 36}deg) scale(${1 - wind * 0.16}, ${1 - wind * 0.3})`,
              transition: 'transform 70ms linear',
            }}
          >
            <span
              className="absolute inset-0"
              style={{
                borderRadius: '50% 50% 45% 45% / 65% 65% 35% 35%',
                background:
                  'radial-gradient(ellipse at 50% 80%, #fff8d6 0%, #ffc947 34%, #ff8a1e 68%, rgba(255,110,20,0) 100%)',
                boxShadow: '0 0 14px 5px rgba(255,155,40,0.5)',
              }}
            />
            <span
              className="absolute left-1/2 -translate-x-1/2 rounded-full bg-[#fffbe8]/90 blur-[1px]"
              style={{ bottom: '6%', width: '34%', height: '52%' }}
            />
            <span
              className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-full bg-sky-400/50 blur-[2px]"
              style={{ width: '30%', height: '18%' }}
            />
          </span>
        </span>
      )}

      {blown && (
        <span className="pointer-events-none absolute left-1/2" style={{ bottom: flameBottom, width: 1, height: 1 }}>
          {[0, 1, 2].map((index) => (
            <span
              key={index}
              className="bday-theatre-wisp absolute rounded-full bg-white/25 blur-md"
              style={{
                left: 0,
                bottom: 0,
                width: flameW * 0.9,
                height: flameW * 1.4,
                animationDelay: `${index * 350}ms`,
              }}
            />
          ))}
        </span>
      )}
    </div>
  );
}

function CandleStage({ litCount, blown, wind }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-full w-[100vw] -translate-x-1/2">
      <div className="absolute inset-x-[4%] bottom-0 h-6 rounded-[50%] bg-black/60 blur-xl" />
      {CANDLE_LAYOUT.map((candle, index) => (
        <div
          key={index}
          className="absolute"
          style={{
            left: `${candle.x}%`,
            bottom: `${candle.y}%`,
            transform: 'translateX(-50%)',
            opacity: candle.o,
            filter: candle.o < 0.8 ? 'blur(0.5px)' : undefined,
            zIndex: Math.round(candle.o * 10),
          }}
        >
          <IvoryCandle
            width={candle.w}
            lit={index < litCount && !blown}
            blown={blown && index < litCount}
            wind={wind}
          />
        </div>
      ))}
    </div>
  );
}

const DUST = Array.from({ length: 26 }, (_, index) => ({
  left: `${(index * 41 + 7) % 100}%`,
  size: 2 + (index % 4),
  delay: `${-((index * 700) % 14000)}ms`,
  duration: `${12000 + ((index * 937) % 9000)}ms`,
  drift: `${((index * 23) % 60) - 30}px`,
}));

const BALLOON_COLORS = [
  ['#fff0b5', '#d4af37', '#8a6a1e'],
  ['#ffffff', '#efe6d2', '#b9ab8c'],
  ['#d9566f', '#7b1a30', '#3d0814'],
  ['#fdf1d0', '#e9cf94', '#a98a45'],
];

const BALLOONS = Array.from({ length: 12 }, (_, index) => ({
  side: index % 2 === 0 ? 'left' : 'right',
  edge: `${2 + ((index * 5) % 11)}%`,
  size: 46 + ((index * 7) % 5) * 6,
  colors: BALLOON_COLORS[index % 4],
  delay: `${(index * 330) % 2600}ms`,
  duration: `${8200 + ((index * 613) % 4200)}ms`,
  sway: `${10 + ((index * 3) % 14)}px`,
}));

const PIECE_COLORS = ['#f8dc86', '#d4af37', '#fff3d6', '#e9cf94', '#8c1c34', '#b8860b'];

function makePieces(count, direction, upward) {
  return Array.from({ length: count }, (_, index) => ({
    dx: `${direction * (70 + ((index * 53) % 260))}px`,
    dy: `${upward ? -(110 + ((index * 71) % 250)) : 30 + ((index * 59) % 220)}px`,
    rot: `${200 + ((index * 47) % 500)}deg`,
    delay: `${(index % 6) * 40}ms`,
    color: PIECE_COLORS[index % PIECE_COLORS.length],
    ribbon: index % 3 === 0,
  }));
}

const POPPER_LEFT = makePieces(16, 1, false);
const POPPER_RIGHT = makePieces(16, -1, false);
const SIDE_LEFT = makePieces(22, 1, true);
const SIDE_RIGHT = makePieces(22, -1, true);

const FIREWORKS = [
  { x: '18%', y: '20%', delay: '0ms' },
  { x: '82%', y: '16%', delay: '380ms' },
  { x: '50%', y: '10%', delay: '760ms' },
  { x: '30%', y: '38%', delay: '1150ms' },
  { x: '72%', y: '34%', delay: '1500ms' },
];

function BalloonLayer({ count }) {
  const uid = useId().replace(/:/g, '');
  return (
    <>
      {BALLOONS.slice(0, count).map((balloon, index) => {
        const gradientId = `${uid}-b${index}`;
        const [light, mid, dark] = balloon.colors;
        return (
          <svg
            key={index}
            viewBox="0 0 60 100"
            width={balloon.size}
            height={Math.round((balloon.size * 100) / 60)}
            className="bday-theatre-balloon"
            style={{
              [balloon.side]: balloon.edge,
              animationDuration: balloon.duration,
              animationDelay: balloon.delay,
              '--sway': balloon.sway,
            }}
          >
            <defs>
              <radialGradient id={gradientId} cx="0.35" cy="0.3" r="0.8">
                <stop offset="0" stopColor={light} />
                <stop offset="0.55" stopColor={mid} />
                <stop offset="1" stopColor={dark} />
              </radialGradient>
            </defs>
            <path d="M30 60 Q27 78 31 99" stroke="#d9b44a" strokeWidth="0.8" fill="none" strokeOpacity="0.8" />
            <path d="M30 56 L26.5 62 L33.5 62 Z" fill={dark} />
            <ellipse cx="30" cy="30" rx="24" ry="29" fill={`url(#${gradientId})`} />
            <ellipse cx="21" cy="17" rx="4.6" ry="8.5" fill="#ffffff" opacity="0.5" transform="rotate(24 21 17)" />
          </svg>
        );
      })}
    </>
  );
}

function PieceBurst({ pieces, style }) {
  return (
    <span className="absolute h-0 w-0" style={style}>
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="bday-theatre-piece absolute rounded-[1px]"
          style={{
            width: piece.ribbon ? 3 : 7,
            height: piece.ribbon ? 22 : 5,
            backgroundColor: piece.color,
            animationDelay: piece.delay,
            '--bday-dx': piece.dx,
            '--bday-dy': piece.dy,
            '--bday-rot': piece.rot,
          }}
        />
      ))}
    </span>
  );
}

function FireworkBurst({ x, y, delay }) {
  return (
    <span className="absolute h-0 w-0" style={{ left: x, top: y }}>
      <span
        className="bday-theatre-flash absolute -left-14 -top-14 h-28 w-28 rounded-full"
        style={{ animationDelay: delay }}
      />
      {Array.from({ length: 18 }, (_, index) => (
        <span
          key={index}
          className="bday-theatre-ray absolute left-0 top-0 h-[60px] w-[2px] origin-top rounded-full"
          style={{
            '--a': `${index * 20}deg`,
            animationDelay: delay,
            background:
              index % 2
                ? 'linear-gradient(180deg, transparent, #fff3c4)'
                : 'linear-gradient(180deg, transparent, #e0a935)',
          }}
        />
      ))}
    </span>
  );
}

function CelebrationLayer({ blowWave, cutWave }) {
  if (prefersReducedMotion()) return null;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[8] overflow-hidden">
      {DUST.map((mote, index) => (
        <span
          key={index}
          className="bday-theatre-dust"
          style={{
            left: mote.left,
            width: mote.size,
            height: mote.size,
            animationDelay: mote.delay,
            animationDuration: mote.duration,
            '--drift': mote.drift,
          }}
        />
      ))}
      {blowWave > 0 && (
        <div key={`blow-${blowWave}`}>
          <PieceBurst pieces={POPPER_LEFT} style={{ left: '2%', top: '4%' }} />
          <PieceBurst pieces={POPPER_RIGHT} style={{ right: '2%', top: '4%' }} />
          <BalloonLayer count={8} />
        </div>
      )}
      {cutWave > 0 && (
        <div key={`cut-${cutWave}`}>
          {FIREWORKS.map((burst) => (
            <FireworkBurst key={burst.delay} x={burst.x} y={burst.y} delay={burst.delay} />
          ))}
          <PieceBurst pieces={SIDE_LEFT} style={{ left: 0, bottom: '14%' }} />
          <PieceBurst pieces={SIDE_RIGHT} style={{ right: 0, bottom: '14%' }} />
          <BalloonLayer count={12} />
        </div>
      )}
    </div>
  );
}

export default function BirthdaySurpriseTheatre({
  open,
  onClose,
  config,
  recipientName,
  senderName,
  locale = 'en',
  interaction = {},
  onAction,
  actionBusy = false,
  actionError = '',
  previewMode = false,
  surprisePhotoPreview = '',
  voiceWishPreview = '',
  sliceShareUrl = '',
}) {
  const settings = useMemo(() => normalizeBirthdayConfig(config), [config]);
  const cakeName = settings.cake_name.trim() || recipientName || birthdayText(locale, 'birthday_star');
  const [curtainsOpen, setCurtainsOpen] = useState(false);
  const [stage, setStage] = useState('candles');
  const [promptVisible, setPromptVisible] = useState(false);
  const [micListening, setMicListening] = useState(false);
  const [micError, setMicError] = useState('');
  const [songError, setSongError] = useState('');
  const [blowProgress, setBlowProgress] = useState(0);
  const [showTapFallback, setShowTapFallback] = useState(false);
  const fallbackTimerRef = useRef(0);
  const [cutStart, setCutStart] = useState(null);
  const blowingOutRef = useRef(false);
  const fxContextRef = useRef(null);
  const [litCount, setLitCount] = useState(0);
  const [headlineLit, setHeadlineLit] = useState(false);
  const [blowWave, setBlowWave] = useState(0);
  const [cutWave, setCutWave] = useState(0);
  const [sceneKey, setSceneKey] = useState(0);
  const [wind, setWind] = useState(0);
  const [locallyBlown, setLocallyBlown] = useState(false);
  const [cutPosition, setCutPosition] = useState(null);
  const [cutComplete, setCutComplete] = useState(false);
  const [sliceSent, setSliceSent] = useState(Boolean(interaction?.bite_sent_at));
  const [confettiKey, setConfettiKey] = useState(0);
  const [photoLightboxOpen, setPhotoLightboxOpen] = useState(false);
  const [biteNote, setBiteNote] = useState(interaction?.bite_note || '');
  const [sliceCopied, setSliceCopied] = useState(false);
  const [showSenderPreview, setShowSenderPreview] = useState(false);
  const voiceAudioRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const animationFrameRef = useRef(0);
  const blowStartedAtRef = useRef(0);
  const lastBlowFrameRef = useRef(0);
  const lastWindUpdateRef = useRef(0);
  const cutStartRef = useRef(null);
  const cutPointerIdRef = useRef(null);
  const stageTimerRef = useRef(0);
  const songTimerRef = useRef(0);

  const playFx = (kind) => {
    try {
      if (!fxContextRef.current) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        fxContextRef.current = new Ctor();
      }
      const ctx = fxContextRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (ctx.state !== 'running') return;
      if (kind === 'pop') {
        playFxPop(ctx);
      } else if (kind === 'hero') {
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, index) => {
          playFxTone(ctx, freq, ctx.currentTime + index * 0.11, 1.9, 0.026);
        });
      } else if (kind === 'ignite') {
        playFxIgnite(ctx);
      }
    } catch {
      // Sound effects are optional.
    }
  };

  const persistedCut = Boolean(interaction?.cake_cut_at);
  const persistedBlow = Boolean(interaction?.candles_blown_at);
  const candlesBlown = locallyBlown || persistedBlow;
  const finale = stage === 'finale' || cutComplete || persistedCut;
  const photoUrl = surprisePhotoPreview || settings.surprise_photo_url || '';

  const stopMic = () => {
    if (animationFrameRef.current) window.cancelAnimationFrame(animationFrameRef.current);
    animationFrameRef.current = 0;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    blowStartedAtRef.current = 0;
    lastBlowFrameRef.current = 0;
    if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
    fallbackTimerRef.current = 0;
    setShowTapFallback(false);
    setBlowProgress(0);
    setMicListening(false);
    setWind(0);
  };

  const stopVoiceWish = () => {
    const audio = voiceAudioRef.current;
    voiceAudioRef.current = null;
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    try {
      audio.pause();
    } catch {
      /* ignore */
    }
    audio.src = '';
  };

  const stopSong = () => {
    stopVoiceWish();
    if (songTimerRef.current) window.clearTimeout(songTimerRef.current);
    songTimerRef.current = 0;
    stopBirthdaySong();
  };

  const voiceWishUrl = voiceWishPreview || settings.voice_wish_url || '';

  const beginSong = async () => {
    if (songTimerRef.current) window.clearTimeout(songTimerRef.current);
    songTimerRef.current = 0;
    try {
      const playback = await playBirthdaySong(SIGNATURE_SONG, locale, cakeName);
      songTimerRef.current = window.setTimeout(() => {
        stopBirthdaySong();
        songTimerRef.current = 0;
      }, playback.durationMs + 100);
    } catch (error) {
      if (error?.name !== 'SupersededPlayback') setSongError(birthdayText(locale, 'song_error'));
    }
  };

  // Sender's voice wish first (if any); instrumental starts the moment it ends/fails.
  const beginCelebrationAudio = () => {
    stopSong();
    if (!voiceWishUrl) {
      beginSong();
      return;
    }
    const audio = new Audio(voiceWishUrl);
    voiceAudioRef.current = audio;
    const advance = () => {
      if (voiceAudioRef.current !== audio) return;
      voiceAudioRef.current = null;
      audio.onended = null;
      audio.onerror = null;
      beginSong();
    };
    audio.onended = advance;
    audio.onerror = advance;
    audio.play().catch(advance);
  };

  const resetScene = () => {
    stopMic();
    stopSong();
    if (stageTimerRef.current) window.clearTimeout(stageTimerRef.current);
    stageTimerRef.current = 0;
    setCurtainsOpen(false);
    setStage('candles');
    setPromptVisible(false);
    setMicError('');
    setSongError('');
    setCutStart(null);
    blowingOutRef.current = false;
    setLocallyBlown(false);
    setCutPosition(null);
    setCutComplete(false);
    setSliceSent(Boolean(interaction?.bite_sent_at));
    setLitCount(0);
    setHeadlineLit(false);
    setBlowWave(0);
    setCutWave(0);
    setPhotoLightboxOpen(false);
    setShowSenderPreview(false);
    setBiteNote(interaction?.bite_note || '');
  };

  const restartScene = () => {
    resetScene();
    setSceneKey((current) => current + 1);
  };

  useEffect(() => {
    if (!open) return undefined;
    const initialStage = interaction?.cake_cut_at ? 'finale' : interaction?.candles_blown_at ? 'cake' : 'candles';
    setStage(initialStage);
    setLocallyBlown(Boolean(interaction?.candles_blown_at));
    setCutComplete(Boolean(interaction?.cake_cut_at));
    setSliceSent(Boolean(interaction?.bite_sent_at));
    setCurtainsOpen(false);
    setPromptVisible(false);
    setMicError('');
    setSongError('');
    setCutStart(null);
    setCutPosition(null);
    blowingOutRef.current = false;
    const reduced = prefersReducedMotion();
    const ceremonyTimers = [];
    let promptDelay = 600;
    if (initialStage === 'candles' && !reduced) {
      setLitCount(0);
      setHeadlineLit(false);
      let at = 1900;
      playFx('prime');
      CANDLE_FIELD.forEach((candle, index) => {
        at += candle.hero ? 520 : 90 + ((index * 37) % 50);
        ceremonyTimers.push(
          window.setTimeout(() => {
            setLitCount(index + 1);
            playFx(candle.hero ? 'hero' : 'ignite');
            if (candle.hero) setHeadlineLit(true);
          }, at),
        );
      });
      promptDelay = at + 1300;
    } else {
      setLitCount(CANDLE_FIELD.length);
      setHeadlineLit(true);
    }
    const openCurtainTimer = window.setTimeout(() => setCurtainsOpen(true), 120);
    const promptTimer = window.setTimeout(() => setPromptVisible(true), promptDelay);
    if (initialStage === 'cake' && interaction?.candles_blown_at) {
      beginCelebrationAudio();
    }
    return () => {
      window.clearTimeout(openCurtainTimer);
      window.clearTimeout(promptTimer);
      ceremonyTimers.forEach((timer) => window.clearTimeout(timer));
      fxContextRef.current?.close().catch(() => {});
      fxContextRef.current = null;
      if (stageTimerRef.current) window.clearTimeout(stageTimerRef.current);
      if (animationFrameRef.current) window.cancelAnimationFrame(animationFrameRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
      stopVoiceWish();
      stopBirthdaySong();
      if (songTimerRef.current) window.clearTimeout(songTimerRef.current);
      songTimerRef.current = 0;
    };
  }, [open, sceneKey]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key !== 'Escape') return;
      if (photoLightboxOpen) {
        setPhotoLightboxOpen(false);
        return;
      }
      if (showSenderPreview) {
        setShowSenderPreview(false);
        return;
      }
      onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, photoLightboxOpen, showSenderPreview]);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) return null;

  const saveAction = async (action, note) => {
    if (previewMode || !onAction) return true;
    try {
      return (await onAction(action, note)) !== false;
    } catch {
      return false;
    }
  };



  const extinguishCandles = async () => {
    if (blowingOutRef.current) return;
    blowingOutRef.current = true;
    stopMic();
    setLocallyBlown(true);
    playBreathWhoosh();
    const saved = await saveAction('blow_candles');
    if (!saved) {
      blowingOutRef.current = false;
      setLocallyBlown(false);
      return;
    }
    stageTimerRef.current = window.setTimeout(() => {
      setStage('cake');
      setBlowWave((wave) => wave + 1);
      playFx('pop');
      beginCelebrationAudio();
    }, 850);
  };

  const startMicListening = async () => {
    if (micListening) {
      stopMic();
      return;
    }
    setMicError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError(birthdayText(locale, 'mic_unsupported'));
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) throw new Error('Audio context is unavailable.');
      const context = new AudioContextConstructor();
      await context.resume();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.25;
      source.connect(analyser);
      streamRef.current = stream;
      audioContextRef.current = context;
      setMicListening(true);
      setShowTapFallback(false);
      if (fallbackTimerRef.current) window.clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = window.setTimeout(() => setShowTapFallback(true), 8000);
      const frequencyData = new Uint8Array(analyser.frequencyBinCount);
      const timeData = new Uint8Array(analyser.fftSize);
      const binHz = context.sampleRate / analyser.fftSize;
      const firstBin = Math.max(1, Math.floor(80 / binHz));
      const lastBin = Math.min(frequencyData.length - 1, Math.ceil(2800 / binHz));
      const lowLastBin = Math.min(lastBin, Math.ceil(1000 / binHz));

      const monitor = (timestamp) => {
        if (!streamRef.current) return;
        analyser.getByteFrequencyData(frequencyData);
        analyser.getByteTimeDomainData(timeData);
        let rmsTotal = 0;
        let peakAmplitude = 0;
        for (let index = 0; index < timeData.length; index += 1) {
          const sample = (timeData[index] - 128) / 128;
          rmsTotal += sample * sample;
          peakAmplitude = Math.max(peakAmplitude, Math.abs(sample));
        }
        const rms = Math.sqrt(rmsTotal / timeData.length);
        const crestFactor = peakAmplitude / Math.max(0.001, rms);
        let totalMagnitude = 0;
        let lowMagnitude = 0;
        let logMagnitude = 0;
        let peakMagnitude = 0;
        let bins = 0;
        for (let index = firstBin; index <= lastBin; index += 1) {
          const magnitude = Math.pow(10, ((frequencyData[index] / 255) * 70 - 100) / 20);
          totalMagnitude += magnitude;
          if (index <= lowLastBin) lowMagnitude += magnitude;
          logMagnitude += Math.log(Math.max(0.000001, magnitude));
          peakMagnitude = Math.max(peakMagnitude, magnitude);
          bins += 1;
        }
        const meanMagnitude = totalMagnitude / Math.max(1, bins);
        const spectralFlatness =
          Math.exp(logMagnitude / Math.max(1, bins)) / Math.max(0.000001, meanMagnitude);
        const lowFrequencyRatio = lowMagnitude / Math.max(0.000001, totalMagnitude);
        const peakRatio = peakMagnitude / Math.max(0.000001, meanMagnitude);
        const isSteadyBroadbandBlow =
          rms > 0.028 &&
          rms < 0.38 &&
          lowFrequencyRatio > 0.34 &&
          spectralFlatness > 0.22 &&
          spectralFlatness < 0.92 &&
          peakRatio < 4.2 &&
          crestFactor < 4.6;

        if (isSteadyBroadbandBlow) {
          if (!blowStartedAtRef.current) blowStartedAtRef.current = timestamp;
          lastBlowFrameRef.current = timestamp;
        } else if (timestamp - lastBlowFrameRef.current > 90) {
          blowStartedAtRef.current = 0;
        }
        const strength = isSteadyBroadbandBlow
          ? Math.min(1, Math.max(0.3, (rms - 0.025) / 0.16))
          : 0;
        if (timestamp - lastWindUpdateRef.current > 40) {
          setWind(strength);
          lastWindUpdateRef.current = timestamp;
        }
        if (blowStartedAtRef.current && timestamp - blowStartedAtRef.current >= 720) {
          extinguishCandles();
          return;
        }
        animationFrameRef.current = window.requestAnimationFrame(monitor);
      };
      // Tuning knobs: lower BLOW_MIN_RMS or BLOW_RUMBLE_SHARE if your mic is quiet; lower MAX_TONAL_PEAKS to be stricter on speech.
      const BLOW_MIN_RMS = 0.02;
      const BLOW_RUMBLE_SHARE = 0.45;
      const MAX_TONAL_PEAKS = 2;
      const BLOW_TRIGGER_MS = 600;
      const binAt = (hz) => Math.max(8, Math.min(frequencyData.length - 9, Math.round(hz / binHz)));
      const rumbleLo = binAt(25);
      const rumbleHi = binAt(500);
      const bandHi = binAt(4000);
      const toneLo = binAt(70);
      const toneHi = binAt(1400);
      const power = new Float32Array(frequencyData.length);
      let score = 0;
      let lastTs = 0;
      let floor = 0.012;
      let lastUi = 0;
      let shown = 0;

      const runBlowDetector = (timestamp) => {
        if (!streamRef.current) return;
        const dt = lastTs ? Math.min(80, timestamp - lastTs) : 16;
        lastTs = timestamp;
        analyser.getByteFrequencyData(frequencyData);
        analyser.getByteTimeDomainData(timeData);

        let sumSq = 0;
        let peak = 0;
        for (let index = 0; index < timeData.length; index += 1) {
          const sample = (timeData[index] - 128) / 128;
          sumSq += sample * sample;
          peak = Math.max(peak, Math.abs(sample));
        }
        const rms = Math.sqrt(sumSq / timeData.length);
        const crest = peak / Math.max(0.001, rms);

        let rumble = 0;
        let total = 0;
        for (let index = Math.max(0, rumbleLo - 8); index <= bandHi + 8; index += 1) {
          const magnitude = Math.pow(10, ((frequencyData[index] / 255) * 70 - 100) / 20);
          power[index] = magnitude * magnitude;
        }
        for (let index = rumbleLo; index <= bandHi; index += 1) {
          total += power[index];
          if (index <= rumbleHi) rumble += power[index];
        }
        const rumbleShare = rumble / Math.max(1e-12, total);

        // Voiced speech/laughing shows several narrow harmonic peaks; airflow is noise-like.
        let tonalPeaks = 0;
        for (let index = toneLo; index <= toneHi; index += 1) {
          let neighbours = 0;
          for (let k = -6; k <= 6; k += 1) {
            if (Math.abs(k) > 1) neighbours += power[index + k];
          }
          const local = neighbours / 10;
          if (
            power[index] > 10 * local &&
            power[index] > power[index - 1] &&
            power[index] > power[index + 1]
          ) {
            tonalPeaks += 1;
          }
        }

        if (rms < floor * 2) floor = floor * 0.97 + rms * 0.03;
        const loud = rms > Math.max(BLOW_MIN_RMS, floor * 2.6);
        const blowLike =
          loud && rumbleShare > BLOW_RUMBLE_SHARE && tonalPeaks <= MAX_TONAL_PEAKS && crest < 6.5;
        score = blowLike ? Math.min(900, score + dt) : Math.max(0, score - dt * 1.2);

        if (score >= BLOW_TRIGGER_MS) {
          extinguishCandles();
          return;
        }

        if (timestamp - lastUi > 40) {
          lastUi = timestamp;
          const progress = Math.min(1, score / BLOW_TRIGGER_MS);
          const target = blowLike ? Math.min(1, 0.6 + progress * 0.4) : 0;
          shown = target > shown ? target : Math.max(0, shown - 0.12);
          setWind(shown < 0.02 ? 0 : shown);
          setBlowProgress(progress);
        }
        animationFrameRef.current = window.requestAnimationFrame(runBlowDetector);
      };
      animationFrameRef.current = window.requestAnimationFrame(runBlowDetector);
    } catch (error) {
      stream?.getTracks().forEach((track) => track.stop());
      if (audioContextRef.current) audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
      setMicError(
        error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError'
          ? birthdayText(locale, 'mic_denied')
          : error?.name === 'NotFoundError'
            ? birthdayText(locale, 'mic_unsupported')
            : birthdayText(locale, 'mic_error'),
      );
    }
  };

  const pointInCake = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height)),
    };
  };

  const startCut = (event) => {
    if (finale || actionBusy) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    cutPointerIdRef.current = event.pointerId;
    cutStartRef.current = pointInCake(event);
    setCutStart(cutStartRef.current);
    setCutPosition(cutStartRef.current);
  };

  const moveCut = (event) => {
    if (cutPointerIdRef.current !== event.pointerId || !cutStartRef.current) return;
    setCutPosition(pointInCake(event));
  };

  const finishCut = async (event) => {
    if (cutPointerIdRef.current !== event.pointerId || !cutStartRef.current) return;
    const end = pointInCake(event);
    const start = cutStartRef.current;
    cutPointerIdRef.current = null;
    cutStartRef.current = null;
    setCutPosition(null);
    setCutStart(null);
    if (end.x - start.x < 0.58 || Math.abs(end.y - start.y) > 0.34) return;
    const saved = await saveAction('cut_cake');
    if (!saved) return;
    setCutComplete(true);
    setConfettiKey((current) => current + 1);
    setCutWave((wave) => wave + 1);
    playFx('pop');
    setStage('finale');
  };

  const sendSlice = async () => {
    if (sliceSent || actionBusy) return;
    const saved = await saveAction('send_bite', biteNote.trim());
    if (saved) setSliceSent(true);
  };

  const copySliceLink = async () => {
    try {
      await navigator.clipboard.writeText(sliceLink);
      setSliceCopied(true);
      window.setTimeout(() => setSliceCopied(false), 2500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const displayPhoto = photoUrl;
  const senderLabel = senderName || birthdayText(locale, 'birthday_star');
  const photoCaption = text(locale, 'photo_caption', { recipient: cakeName, sender: senderName });
  const sliceNote = biteNote.trim() || interaction?.bite_note || '';
  const sliceLink =
    sliceShareUrl || `${window.location.origin}${window.location.pathname}?view=sender&slice=1`;
  const sliceWhatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    text(locale, 'slice_whatsapp', { name: senderLabel, link: sliceLink }),
  )}`;
  const ambient =
    stage === 'cake' || stage === 'finale' ? 0.3 : candlesBlown ? 0 : 0.18 * (litCount / CANDLE_FIELD.length);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={birthdayText(locale, 'invitation')}
      className="fixed inset-0 z-[100] overflow-y-auto bg-[#020204] text-[#FAF6EE]"
    >
      <div className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden px-4 pb-16 pt-36">
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#020204,#030305)]" />
        {(stage === 'cake' || stage === 'finale') && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[radial-gradient(ellipse_at_50%_100%,rgba(212,175,55,0.13),transparent_64%)]" />
        )}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-[1400ms]"
          style={{
            opacity: ambient,
            background: 'radial-gradient(ellipse at 50% 62%, rgba(246,160,60,0.22), transparent 62%)',
          }}
        />
        <CelebrationLayer blowWave={blowWave} cutWave={cutWave} />
        {stage === 'candles' && <CandleField litCount={litCount} blown={candlesBlown} wind={wind} />}

        <button
          type="button"
          onClick={() => {
            resetScene();
            onClose?.();
          }}
          aria-label={birthdayText(locale, 'close_theatre')}
          className="absolute right-4 top-4 z-[120] rounded-full border border-[#D4AF37]/35 bg-black/50 p-2.5 text-[#f6df9a] transition hover:bg-[#D4AF37]/15"
        >
          <X className="h-5 w-5" />
        </button>

        <main className="relative z-10 mx-auto w-full max-w-3xl text-center">
          {(stage === 'candles' || stage === 'blowing') && (
            <section className="bday-theatre-reveal mx-auto flex max-w-2xl flex-col">
              <p className="mb-6 text-[10px] uppercase tracking-[0.34em] text-[#D4AF37]/80">{birthdayText(locale, 'title')}</p>
              <h1
                className="mb-10 font-serif text-4xl leading-tight text-[#fff4cf] transition-all duration-[1400ms] sm:text-6xl"
                style={{
                  opacity: !headlineLit ? 0 : candlesBlown ? 0.8 : 1,
                  filter: headlineLit ? 'blur(0px)' : 'blur(12px)',
                  transform: headlineLit ? 'translateY(0)' : 'translateY(10px)',
                  textShadow: headlineLit && !candlesBlown ? '0 0 26px rgba(243,195,92,0.6)' : 'none',
                }}
              >
                {text(locale, 'birthday_wish', { name: cakeName })}
              </h1>
              <div aria-hidden="true" className="order-last h-[34vh] max-h-[330px] min-h-[180px]" />
              {promptVisible && !candlesBlown && (
                <div className="bday-theatre-prompt mx-auto max-w-md">
                  <p className="mb-4 text-sm leading-relaxed text-[#FAF6EE]/75 sm:text-base">
                    {birthdayText(locale, 'mic_prompt')}
                  </p>
                  <button
                    type="button"
                    onClick={startMicListening}
                    disabled={actionBusy}
                    className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                      micListening
                        ? 'border-[#FDE68A] bg-[#D4AF37]/25 text-[#fff1bd] shadow-[0_0_25px_rgba(212,175,55,0.3)]'
                        : 'border-[#D4AF37]/55 bg-[#D4AF37]/10 text-[#f6df9a] hover:bg-[#D4AF37]/20'
                    }`}
                  >
                    {micListening ? <Mic className="h-4 w-4 animate-pulse" /> : <MicOff className="h-4 w-4" />}
                    {micListening ? birthdayText(locale, 'mic_listening') : birthdayText(locale, 'mic_button')}
                  </button>
                  {micListening && (
                    <div
                      role="progressbar"
                      aria-label={birthdayText(locale, 'blow_meter')}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(blowProgress * 100)}
                      className="mx-auto mt-3 h-1.5 w-48 overflow-hidden rounded-full bg-white/10"
                    >
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#b8860b] via-[#f3d780] to-[#fff1bd] shadow-[0_0_10px_rgba(253,230,138,0.7)]"
                        style={{ width: `${Math.round(blowProgress * 100)}%`, transition: 'width 90ms linear' }}
                      />
                    </div>
                  )}
                  {micListening && showTapFallback && !micError && (
                    <button
                      type="button"
                      onClick={extinguishCandles}
                      disabled={actionBusy}
                      className="bday-theatre-prompt mt-3 text-xs text-[#FAF6EE]/55 underline underline-offset-4 hover:text-[#fff1bd]"
                    >
                      {birthdayText(locale, 'tap_to_blow')}
                    </button>
                  )}
                  {micError && (
                    <div className="mt-3">
                      <p role="status" className="mb-2 text-xs text-rose-200">{micError}</p>
                      <button
                        type="button"
                        onClick={extinguishCandles}
                        disabled={actionBusy}
                        className="rounded-full border border-white/20 px-4 py-2 text-xs text-[#FAF6EE]/80 hover:border-[#D4AF37]/55"
                      >
                        {birthdayText(locale, 'tap_to_blow')}
                      </button>
                    </div>
                  )}
                </div>
              )}
              {candlesBlown && (
                <p className="bday-theatre-prompt text-sm text-[#f6df9a]">{birthdayText(locale, 'candles_blown')}</p>
              )}
            </section>
          )}

          {(stage === 'cake' || stage === 'finale') && (
            <section className="bday-theatre-reveal mx-auto w-full max-w-2xl">
              <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-[#D4AF37]/80">{birthdayText(locale, 'cake')}</p>
              <h2 className="mb-5 font-serif text-2xl text-[#fff4cf] sm:text-3xl">{cakeName}</h2>
              <div
                className={`relative mx-auto aspect-[4/3] w-full max-w-xl overflow-hidden rounded-[1.8rem] border border-[#D4AF37]/45 bg-[#130f13] shadow-[0_0_55px_rgba(212,175,55,0.16)] ${
                  finale ? 'bday-theatre-cake-cut' : ''
                }`}
                onPointerDown={startCut}
                onPointerMove={moveCut}
                onPointerUp={finishCut}
                onPointerCancel={finishCut}
                style={{ touchAction: 'none' }}
              >
                <img
                  src={getCakePhotoUrl(settings.cake_style, 1400)}
                  alt={birthdayText(locale, settings.cake_style)}
                  draggable={false}
                  className="h-full w-full select-none object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(8,6,9,0.02),rgba(8,6,9,0.28))]" />
                {!finale && (
                  <>
                    <span className="bday-theatre-cut-guide pointer-events-none absolute inset-x-[18%] top-1/2 -translate-y-1/2" />
                    {cutStart && cutPosition && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute z-[9] h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#fff6d0] to-[#FDE68A] shadow-[0_0_12px_rgba(253,230,138,0.9)]"
                        style={{
                          left: `${Math.min(cutStart.x, cutPosition.x) * 100}%`,
                          width: `${Math.abs(cutPosition.x - cutStart.x) * 100}%`,
                          top: `${((cutStart.y + cutPosition.y) / 2) * 100}%`,
                        }}
                      />
                    )}
                    {cutPosition && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute z-10 flex h-3 w-28 -translate-x-1/2 -translate-y-1/2 items-center drop-shadow-[0_0_8px_rgba(255,255,255,0.7)]"
                        style={{ left: `${cutPosition.x * 100}%`, top: `${cutPosition.y * 100}%` }}
                      >
                        <span className="h-2 w-7 rounded-l-full bg-gradient-to-b from-[#725339] via-[#332319] to-[#120d0a]" />
                        <span className="h-1.5 flex-1 rounded-r-full bg-gradient-to-b from-white via-[#d3d7de] to-[#89909b]" />
                      </span>
                    )}
                    {!cutPosition && (
                      <span aria-hidden="true" className="pointer-events-none absolute right-[18%] top-[48%] flex h-3 w-24 rotate-[-18deg] items-center opacity-80">
                        <span className="h-2 w-6 rounded-l-full bg-gradient-to-b from-[#725339] via-[#332319] to-[#120d0a]" />
                        <span className="h-1.5 flex-1 rounded-r-full bg-gradient-to-b from-white via-[#d3d7de] to-[#89909b]" />
                      </span>
                    )}
                  </>
                )}
                {finale && (
                  <div className="pointer-events-none absolute bottom-[5%] right-[5%] h-[34%] w-[32%]">
                    <div className="absolute inset-x-0 bottom-0 h-[62%] rounded-[50%] border-[5px] border-[#e7c76d] bg-[radial-gradient(ellipse,#211a1e_40%,#d7b54f_42%,#8d6823_72%,transparent_74%)] shadow-[0_4px_16px_rgba(0,0,0,0.7)]" />
                    <img
                      src={getCakePhotoUrl(settings.cake_style, 400)}
                      alt=""
                      className="absolute left-1/2 top-0 h-[82%] w-[66%] -translate-x-1/2 -rotate-12 rounded-md border border-[#f3d780]/70 object-cover shadow-[0_4px_14px_rgba(0,0,0,0.6)]"
                    />
                  </div>
                )}
              </div>
              {!finale && (
                <p className="mt-5 text-sm tracking-wide text-[#FAF6EE]/65">{birthdayText(locale, 'cut_hint')}</p>
              )}
              {songError && <p role="status" className="mt-3 text-xs text-rose-200">{songError}</p>}
            </section>
          )}

          {finale && (
            <section className="bday-theatre-reveal mx-auto mt-6 w-full max-w-xl">
              <div key={confettiKey} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[110] overflow-hidden">
                {CONFETTI.map((piece, index) => (
                  <span
                    key={index}
                    className="bday-theatre-confetti absolute top-[45%] h-2 w-2 rounded-sm"
                    style={{
                      left: piece.left,
                      backgroundColor: piece.color,
                      '--bday-dx': piece.dx,
                      '--bday-dy': piece.dy,
                      '--bday-rot': piece.rotate,
                      animationDelay: piece.delay,
                    }}
                  />
                ))}
              </div>
              {displayPhoto && (
                <figure className="bday-theatre-photo-frame relative z-10 mt-6 rounded-2xl p-2">
                  <button
                    type="button"
                    onClick={() => setPhotoLightboxOpen(true)}
                    aria-label={birthdayText(locale, 'view_photo_fullscreen')}
                    className="group relative flex w-full cursor-zoom-in items-center justify-center overflow-hidden rounded-xl bg-[#050407] shadow-[0_12px_35px_rgba(0,0,0,0.55)]"
                  >
                    <img
                      src={displayPhoto}
                      alt={photoCaption}
                      className="max-h-[52dvh] w-full object-contain"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-[#fff1bd] opacity-80 transition group-hover:opacity-100"
                    >
                      <ZoomIn className="h-4 w-4" />
                    </span>
                  </button>
                  <figcaption className="mt-2 rounded-xl bg-[#120d08] px-2 py-4 font-serif text-sm text-[#fff1bd] sm:text-base">
                    {photoCaption}
                  </figcaption>
                </figure>
              )}
              {!sliceSent && (
                <div className="relative z-10 mx-auto mt-5 max-w-md rounded-2xl border border-[#D4AF37]/35 bg-[#120d08]/85 p-3 text-left">
                  <label className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#f6df9a]">
                    {text(locale, 'slice_note_prompt', { name: senderLabel })}
                    <textarea
                      rows={2}
                      maxLength={240}
                      value={biteNote}
                      onChange={(event) => setBiteNote(event.target.value)}
                      placeholder={birthdayText(locale, 'slice_note_placeholder')}
                      className="mt-2 w-full resize-none rounded-xl border border-white/10 bg-[#070609] px-3 py-2 text-sm font-normal normal-case tracking-normal text-[#FAF6EE] outline-none placeholder:text-[#FAF6EE]/30 focus:border-[#D4AF37]/60"
                    />
                  </label>
                  <p className="mt-1 text-right text-[10px] text-[#FAF6EE]/40">{biteNote.length}/240</p>
                </div>
              )}
              <button
                type="button"
                onClick={sendSlice}
                disabled={sliceSent || actionBusy}
                className="relative z-10 mt-5 inline-flex items-center gap-2 rounded-full border border-[#e5c56e]/70 bg-gradient-to-b from-[#fff0b5] to-[#c39b3b] px-6 py-3 text-sm font-semibold text-[#241606] shadow-[0_0_28px_rgba(212,175,55,0.28)] transition hover:brightness-110 disabled:cursor-default disabled:opacity-75"
              >
                <Sparkles className="h-4 w-4" />
                {sliceSent
                  ? birthdayText(locale, 'slice_sent')
                  : text(locale, 'send_slice', { name: senderName || birthdayText(locale, 'birthday_star') })}
              </button>
              {sliceSent && (
                <div className="relative z-10 mx-auto mt-5 max-w-md rounded-2xl border border-[#D4AF37]/45 bg-[#120d08]/90 p-4 text-center">
                  <p className="font-serif text-sm text-[#fff1bd]">
                    {text(locale, 'slice_confirm_title', { name: senderLabel })}
                  </p>
                  {sliceNote && (
                    <p className="mt-2 rounded-xl border border-[#D4AF37]/25 bg-black/30 px-3 py-2 text-xs italic text-[#FAF6EE]/80">
                      “{sliceNote}”
                    </p>
                  )}
                  <div className="mt-3 flex flex-wrap justify-center gap-2">
                    <a
                      href={sliceWhatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-emerald-300/50 bg-emerald-600/80 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500"
                    >
                      {birthdayText(locale, 'slice_share_whatsapp')}
                    </a>
                    <button
                      type="button"
                      onClick={copySliceLink}
                      className="rounded-full border border-[#D4AF37]/50 px-4 py-2 text-xs font-semibold text-[#f6df9a] transition hover:bg-[#D4AF37]/15"
                    >
                      {birthdayText(locale, sliceCopied ? 'slice_link_copied' : 'slice_copy_link')}
                    </button>
                    {previewMode && (
                      <button
                        type="button"
                        onClick={() => setShowSenderPreview(true)}
                        className="rounded-full border border-white/20 px-4 py-2 text-xs text-[#FAF6EE]/80 transition hover:border-[#D4AF37]/50"
                      >
                        {birthdayText(locale, 'slice_preview_sender')}
                      </button>
                    )}
                  </div>
                </div>
              )}
              {previewMode && (
                <button
                  type="button"
                  onClick={restartScene}
                  className="relative z-10 ml-2 mt-5 rounded-full border border-white/20 px-4 py-3 text-xs text-[#FAF6EE]/70 hover:border-[#D4AF37]/50"
                >
                  {birthdayText(locale, 'reset_preview')}
                </button>
              )}
              {actionError && <p role="alert" className="relative z-10 mt-3 text-xs text-rose-200">{actionError}</p>}
            </section>
          )}

          {actionError && !finale && <p role="alert" className="mt-5 text-xs text-rose-200">{actionError}</p>}
        </main>

        <OperaCurtains open={curtainsOpen} />
        {actionBusy && <div className="absolute bottom-5 left-1/2 z-[120] -translate-x-1/2 text-xs text-[#f6df9a]/70">…</div>}
        {photoLightboxOpen && displayPhoto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={photoCaption}
            onClick={() => setPhotoLightboxOpen(false)}
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/95 p-4"
          >
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                setPhotoLightboxOpen(false);
              }}
              aria-label={birthdayText(locale, 'close_photo')}
              className="absolute right-4 top-4 rounded-full border border-[#D4AF37]/50 bg-black/70 p-2.5 text-[#f6df9a] transition hover:bg-[#D4AF37]/20"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={displayPhoto}
              alt={photoCaption}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[92dvh] max-w-[96vw] object-contain"
            />
          </div>
        )}
        {showSenderPreview && (
          <div className="fixed inset-0 z-[140] overflow-y-auto bg-[#020204]">
            <BirthdaySliceCard
              recipientName={cakeName}
              cakeStyle={settings.cake_style}
              note={sliceNote}
              locale={locale}
              onContinue={() => setShowSenderPreview(false)}
              continueLabel={birthdayText(locale, 'slice_close_preview')}
            />
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
