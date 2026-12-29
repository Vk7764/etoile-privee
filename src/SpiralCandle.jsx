import React, { useEffect, useMemo, useRef } from 'react';
import { renderCandleBody, SPIRAL_CANDLE_CONFIGS } from './candleRenderer.js';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

function drawFlame(ctx, w, h, wick, timeSec, seed, lit, wind, emberHeat) {
  ctx.clearRect(0, 0, w, h);
  const scale = wick.scale;
  const tipX = wick.tipX;
  const tipY = wick.tipY;

  if (!lit) {
    // Cooling ember right after blow-out.
    if (emberHeat > 0.01) {
      ctx.beginPath();
      ctx.arc(tipX, tipY + 0.3 * scale, (1.6 + emberHeat * 1.4) * scale, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 90, 20, ${(emberHeat * 0.92).toFixed(3)})`;
      ctx.shadowColor = 'rgba(255, 80, 0, 0.8)';
      ctx.shadowBlur = 7 * scale;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    return;
  }

  const fA = Math.sin(timeSec * 4.8 + seed * 0.7);
  const fB = Math.sin(timeSec * 8.9 + seed * 1.9);
  const fC = Math.sin(timeSec * 14.3 + seed * 0.3);
  const sway = fA * 0.55 + fB * 0.3 + fC * 0.15;
  const lean = clamp(wind * 22 + sway * 3.8, -32, 32) * scale;
  const stretch = 1 + (fA * 0.055 + fB * 0.032 - Math.abs(wind) * 0.08);
  const flameH = 54 * scale * stretch;
  const flameW = 14.2 * scale * (1 - fB * 0.035);

  // Warm aura.
  const auraR = 88 * scale * (0.94 + fA * 0.05);
  const aura = ctx.createRadialGradient(
    tipX + lean * 0.25, tipY - flameH * 0.36, 2 * scale,
    tipX + lean * 0.2, tipY - flameH * 0.3, auraR
  );
  aura.addColorStop(0, 'rgba(255, 224, 130, 0.34)');
  aura.addColorStop(0.32, 'rgba(255, 148, 32, 0.16)');
  aura.addColorStop(0.68, 'rgba(255, 92, 0, 0.04)');
  aura.addColorStop(1, 'rgba(255, 70, 0, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // Outer amber teardrop.
  const topX = tipX + lean;
  const topY = tipY - flameH;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  ctx.beginPath();
  ctx.moveTo(tipX, tipY + 4 * scale);
  ctx.bezierCurveTo(
    tipX - flameW * 1.12, tipY - flameH * 0.14,
    tipX - flameW * 0.92 + lean * 0.42, tipY - flameH * 0.62,
    topX, topY
  );
  ctx.bezierCurveTo(
    tipX + flameW * 0.92 + lean * 0.42, tipY - flameH * 0.62,
    tipX + flameW * 1.12, tipY - flameH * 0.14,
    tipX, tipY + 4 * scale
  );
  ctx.closePath();
  const outer = ctx.createLinearGradient(tipX, tipY + 4 * scale, topX, topY);
  outer.addColorStop(0, 'rgba(255, 110, 10, 0.35)');
  outer.addColorStop(0.24, 'rgba(255, 158, 22, 0.92)');
  outer.addColorStop(0.68, 'rgba(255, 214, 72, 0.95)');
  outer.addColorStop(1, 'rgba(255, 104, 18, 0.12)');
  ctx.fillStyle = outer;
  ctx.shadowColor = 'rgba(255, 138, 12, 0.82)';
  ctx.shadowBlur = 14 * scale;
  ctx.fill();
  ctx.restore();

  // Inner incandescent body.
  const innerH = flameH * 0.72;
  const innerW = flameW * 0.64;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tipX, tipY + 2 * scale);
  ctx.bezierCurveTo(
    tipX - innerW, tipY - innerH * 0.2,
    tipX - innerW * 0.72 + lean * 0.28, tipY - innerH * 0.64,
    tipX + lean * 0.56, tipY - innerH
  );
  ctx.bezierCurveTo(
    tipX + innerW * 0.72 + lean * 0.28, tipY - innerH * 0.64,
    tipX + innerW, tipY - innerH * 0.2,
    tipX, tipY + 2 * scale
  );
  const mid = ctx.createLinearGradient(tipX, tipY, tipX + lean * 0.4, tipY - innerH);
  mid.addColorStop(0, 'rgba(255, 250, 212, 0.98)');
  mid.addColorStop(0.55, 'rgba(255, 232, 136, 0.96)');
  mid.addColorStop(1, 'rgba(255, 186, 48, 0.08)');
  ctx.fillStyle = mid;
  ctx.fill();

  // White-hot core.
  ctx.beginPath();
  ctx.ellipse(tipX + lean * 0.12, tipY - 12 * scale, innerW * 0.52, 12 * scale, 0, 0, Math.PI * 2);
  const core = ctx.createRadialGradient(
    tipX + lean * 0.1, tipY - 10 * scale, 0.5 * scale,
    tipX + lean * 0.12, tipY - 12 * scale, 12 * scale
  );
  core.addColorStop(0, 'rgba(255, 255, 255, 1)');
  core.addColorStop(0.6, 'rgba(255, 252, 224, 0.85)');
  core.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = core;
  ctx.fill();

  // Blue combustion zone at the wick.
  ctx.beginPath();
  ctx.ellipse(tipX, tipY + 0.5 * scale, flameW * 0.56, 6.2 * scale, 0, 0, Math.PI * 2);
  const blue = ctx.createRadialGradient(tipX, tipY + 1.5 * scale, 1 * scale, tipX, tipY, flameW * 0.56);
  blue.addColorStop(0, 'rgba(56, 189, 248, 0.92)');
  blue.addColorStop(0.6, 'rgba(37, 99, 235, 0.52)');
  blue.addColorStop(1, 'rgba(30, 58, 138, 0)');
  ctx.fillStyle = blue;
  ctx.fill();
  ctx.restore();
}

function drawSmoke(ctx, puffs, wind, scale) {
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i];
    p.age += 0.016;
    if (p.age >= p.life) {
      puffs.splice(i, 1);
      continue;
    }
    const t = p.age / p.life;
    p.x += (wind * 0.55 + Math.sin(p.age * 3.8 + p.phase) * 0.42) * scale;
    p.y -= p.vy * scale;
    const r = (4 + t * 18) * scale;
    const a = Math.sin(t * Math.PI) * 0.44;
    const g = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, r);
    g.addColorStop(0, `rgba(226, 232, 240, ${a.toFixed(3)})`);
    g.addColorStop(1, 'rgba(148, 163, 184, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function SpiralCandle({
  config = SPIRAL_CANDLE_CONFIGS.gold,
  lit = true,
  wind = 0,
  height = 360,
  onBodyReady,
}) {
  const bodyRef = useRef(null);
  const flameRef = useRef(null);
  const smokeRef = useRef([]);
  const emberRef = useRef(0);
  const prevLitRef = useRef(lit);
  const windRef = useRef(wind);
  const litRef = useRef(lit);
  windRef.current = wind;
  litRef.current = lit;

  // Body is drawn once per config. Expensive, so it is cached.
  const wick = useMemo(() => {
    if (!bodyRef.current) return null;
    return renderCandleBody(bodyRef.current, config, 1);
  }, [config]);

  useEffect(() => {
    if (wick && onBodyReady) onBodyReady(wick);
  }, [wick, onBodyReady]);

  // Blow-out: spawn smoke and start the ember once, on the lit -> unlit edge.
  useEffect(() => {
    if (prevLitRef.current && !lit && wick) {
      emberRef.current = 1;
      for (let i = 0; i < 16; i++) {
        smokeRef.current.push({
          x: wick.tipX + (Math.random() - 0.5) * 2.5,
          y: wick.tipY - i * 1.4,
          vy: 0.72 + Math.random() * 0.45,
          age: -i * 0.085,
          life: 2.3 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }
    prevLitRef.current = lit;
  }, [lit, wick]);

  // Animation loop. Runs only for the flame canvas, and pauses when off-screen.
  useEffect(() => {
    if (!wick || !flameRef.current) return undefined;
    const canvas = flameRef.current;
    const ctx = canvas.getContext('2d');
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    const start = performance.now();

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(frame);
          })
        : null;
    observer?.observe(canvas);

    const frame = () => {
      raf = 0;
      if (!visible) return;
      const t = reduceMotion ? 0 : (performance.now() - start) * 0.001;
      drawFlame(
        ctx,
        canvas.width,
        canvas.height,
        wick,
        t,
        config.seed || 7,
        litRef.current,
        clamp(windRef.current, -1, 1),
        emberRef.current
      );
      if (emberRef.current > 0.01) emberRef.current = Math.max(0, emberRef.current - 0.009);

      // Smoke is drawn on top of the flame layer.
      if (smokeRef.current.length) {
        ctx.save();
        drawSmoke(ctx, smokeRef.current, clamp(windRef.current, -1, 1), wick.scale);
        ctx.restore();
      }

      const stillActive = litRef.current || emberRef.current > 0.01 || smokeRef.current.length > 0;
      if (stillActive || !reduceMotion) raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [wick, config.seed]);

  const width = Math.round(height * (180 / 600));

  return (
    <div
      className="relative"
      style={{ width, height, pointerEvents: 'none' }}
      aria-hidden="true"
    >
      <canvas
        ref={bodyRef}
        width={180}
        height={600}
        className="absolute inset-0 h-full w-full"
      />
      <canvas
        ref={flameRef}
        width={180}
        height={600}
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}