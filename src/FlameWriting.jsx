import React, { useEffect, useRef } from 'react';

const WISH_BASE = {
  en: 'Happy Birthday',
  hi: 'जन्मदिन मुबारक',
  'hi-Latn': 'Happy Birthday',
  es: 'Feliz cumpleaños',
  fr: 'Joyeux anniversaire',
};

export function buildWishText(recipientName, locale = 'en') {
  const base = WISH_BASE[locale] || WISH_BASE.en;
  const name = (recipientName || '').trim();
  return name ? `${base}, ${name}` : base;
}

export default function FlameWriting({
  text,
  lit = true,
  fontFamily = 'cursive',
  width = 600,
  height = 180,
  duration = 4200,
}) {
  const canvasRef = useRef(null);
  const litRef = useRef(lit);
  litRef.current = lit;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !text) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Rasterize the text offscreen to find where the letters are.
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const octx = off.getContext('2d', { willReadFrequently: true });
    let fontSize = height * 0.6;
    octx.font = `${fontSize}px ${fontFamily}`;
    while (octx.measureText(text).width > width * 0.92 && fontSize > 14) {
      fontSize -= 2;
      octx.font = `${fontSize}px ${fontFamily}`;
    }
    octx.textAlign = 'center';
    octx.textBaseline = 'middle';
    octx.fillStyle = '#fff';
    octx.fillText(text, width / 2, height / 2);
    const pixels = octx.getImageData(0, 0, width, height).data;

    // 2. Collect letter pixels, sorted left to right = writing order.
    const step = 2;
    const points = [];
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        if (pixels[(y * width + x) * 4 + 3] > 128) points.push({ x, y });
      }
    }
    points.sort((a, b) => a.x - b.x);
    if (points.length === 0) return undefined;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let start = performance.now();
    let fade = litRef.current ? 1 : 0;
    let raf = 0;

    const draw = (now) => {
      const elapsed = now - start;
      // Loop: after the writing finishes, hold briefly, then write again.
      if (elapsed > duration + 1600) start = now;

      fade += ((litRef.current ? 1 : 0) - fade) * 0.08;
      const progress = reduceMotion ? 1 : Math.min(1, (now - start) / duration);
      const headX = progress * width;

      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      let head = points[0];
      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (p.x > headX) break;
        head = p;
        // Newest letters are brightest; older letters cool down to a warm trace.
        const age = (headX - p.x) / width;
        const alpha = (1 - Math.min(age, 1) * 0.55) * fade;
        ctx.fillStyle = `rgba(255, 196, 84, ${alpha.toFixed(3)})`;
        ctx.fillRect(p.x, p.y, 2, 2);
      }

      // 3. The flame rides on the writing head.
      if (fade > 0.02) {
        const flicker = 0.92 + Math.sin(now * 0.02) * 0.08;
        const fx = head.x;
        const fy = head.y;
        const g = ctx.createRadialGradient(fx, fy, 0, fx, fy, 14 * flicker);
        g.addColorStop(0, `rgba(255, 252, 220, ${fade})`);
        g.addColorStop(0.35, `rgba(255, 190, 70, ${0.85 * fade})`);
        g.addColorStop(1, 'rgba(255, 90, 20, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy - 4 * flicker, 14 * flicker, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
      if (!reduceMotion || fade > 0.01) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [text, fontFamily, width, height, duration]);

  return (
    <canvas
      ref={canvasRef}
      aria-label={text}
      role="img"
      style={{ width: '100%', maxWidth: width, height: 'auto', aspectRatio: `${width} / ${height}` }}
    />
  );
}