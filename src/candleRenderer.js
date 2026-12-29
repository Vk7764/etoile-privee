// Ported from the standalone spiral-candle studio. Pure functions, no React.

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const hash2 = (x, y, seed) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};

// Studio softbox environment used for metallic foil reflections.
function sampleStudioEnv(rx, ry, rz) {
  let lum = 0.24 + 0.14 * Math.max(0, ry);
  const key =
    Math.exp(-Math.pow((rx + 0.44) / 0.26, 2) - Math.pow((ry - 0.18) / 0.72, 2)) *
    (rz > -0.2 ? 1.0 : 0.2);
  lum += key * 1.18;
  const rightRim = Math.exp(-Math.pow((rx - 0.66) / 0.17, 2)) * (rz > -0.4 ? 1.0 : 0.3);
  lum += rightRim * 0.85;
  lum *= 1.0 - 0.56 * Math.exp(-Math.pow((rx - 0.16) / 0.19, 2));
  lum *= 1.0 - 0.48 * Math.exp(-Math.pow((rx + 0.82) / 0.18, 2));
  lum += Math.exp(-Math.pow((ry - 0.82) / 0.28, 2)) * 0.36;
  return clamp(lum, 0.05, 1.55);
}

function evalFoilMask(p, foilFrac) {
  const e = 0.024;
  const enter = smoothstep(-e, e, p);
  const exit = 1 - smoothstep(foilFrac - e, foilFrac + e, p);
  const wrapBack = smoothstep(1 - e, 1 + e, p);
  return clamp(enter * exit + wrapBack, 0, 1);
}

function evalHelixProfile(p, foilFrac) {
  if (p < foilFrac) {
    const s = p / foilFrac;
    return 0.02 + Math.pow(Math.sin(s * Math.PI), 0.66) * 0.086;
  }
  const s = (p - foilFrac) / (1 - foilFrac);
  return Math.pow(Math.sin(s * Math.PI), 0.5) * 0.155;
}

function evalCreaseAO(p, foilFrac) {
  const dMin = Math.min(Math.min(p, 1 - p), Math.abs(p - foilFrac));
  return lerp(0.5, 1.0, smoothstep(0.0, 0.068, dMin));
}

function getCandleSurfaceInfo(theta, y, geom, cfg) {
  const { yBot, yCollarTop, yNeck, yTip, r0 } = geom;
  const uFull = clamp((yBot - y) / (yBot - yTip), 0, 1);
  let baseR = r0 * (1 - 0.06 * uFull);

  if (y > yCollarTop) {
    const distBot = yBot - y;
    if (distBot < r0 * 0.22) {
      const b = clamp(distBot / (r0 * 0.22), 0, 1);
      baseR *= lerp(0.86, 1.0, Math.sqrt(b));
    }
    return { radius: baseR, foilMask: 0, ao: lerp(0.82, 1.0, clamp(distBot / (r0 * 0.45), 0, 1)) };
  }

  if (y < yNeck) {
    const v = clamp((yNeck - y) / (yNeck - yTip), 0, 1);
    const taper = Math.pow(1 - v, 0.86);
    baseR = lerp(r0 * 0.24, r0 * 0.94, taper);
    return { radius: baseR, foilMask: 0, ao: 1.0 };
  }

  const u = clamp((yCollarTop - y) / (yCollarTop - yNeck), 0, 1);
  const blend = smoothstep(0.0, 0.055, u) * smoothstep(1.0, 0.945, u);
  const raw = (theta + cfg.twistDir * cfg.turns * 2 * Math.PI * u + 0.35) / (2 * Math.PI);
  const p = raw - Math.floor(raw);

  const prof = evalHelixProfile(p, cfg.foilFrac);
  const rawFoil = evalFoilMask(p, cfg.foilFrac);
  const rawAO = evalCreaseAO(p, cfg.foilFrac);

  return {
    radius: baseR * (1 + (prof - 0.075) * blend),
    foilMask: rawFoil * smoothstep(0.04, 0.38, blend),
    ao: lerp(1.0, rawAO, blend),
  };
}

/**
 * Draw one candle body into `canvas` (180x600 at scale 1) and return the wick
 * tip position. Call once per candle and cache the result; it is not per-frame.
 */
export function renderCandleBody(canvas, cfg, scale = 1) {
  const W = Math.round(180 * scale);
  const H = Math.round(600 * scale);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const geom = {
    cx: W * 0.5,
    r0: 21.5 * scale,
    yBot: 572 * scale,
    yCollarTop: 536 * scale,
    yNeck: 178 * scale,
    yTip: 148 * scale,
  };

  const imgData = ctx.createImageData(W, H);
  const data = imgData.data;

  const kx = -0.52, ky = -0.32, kz = 0.79;
  const kLen = Math.hypot(kx, ky, kz);
  const Lx = kx / kLen, Ly = ky / kLen, Lz = kz / kLen;
  const hLen = Math.hypot(Lx, Ly, Lz + 1);
  const Hx = Lx / hLen, Hy = Ly / hLen, Hz = (Lz + 1) / hLen;

  const xStart = Math.max(0, Math.floor(geom.cx - geom.r0 * 1.24));
  const xEnd = Math.min(W - 1, Math.ceil(geom.cx + geom.r0 * 1.24));
  const yStart = Math.max(0, Math.floor(geom.yTip - 2 * scale));
  const yEnd = Math.min(H - 1, Math.ceil(geom.yBot + 2 * scale));
  const epsN = 0.45 * scale;
  const zMax = geom.r0 * 1.22;

  const sdf = (x, y, z) => {
    const dx = x - geom.cx;
    const r = Math.hypot(dx, z);
    const theta = Math.atan2(dx, z);
    return r - getCandleSurfaceInfo(theta, y, geom, cfg).radius;
  };

  for (let y = yStart; y <= yEnd; y++) {
    for (let x = xStart; x <= xEnd; x++) {
      const dx = x - geom.cx;
      if (Math.abs(dx) > zMax) continue;

      let hitZ = -999;
      let zPrev = zMax;
      const steps = 18;
      const dz = zMax / steps;
      for (let s = 1; s <= steps; s++) {
        const z = zMax - s * dz;
        if (sdf(x, y, z) <= 0) {
          let za = zPrev, zb = z;
          for (let b = 0; b < 5; b++) {
            const zm = (za + zb) * 0.5;
            if (sdf(x, y, zm) <= 0) zb = zm;
            else za = zm;
          }
          hitZ = (za + zb) * 0.5;
          break;
        }
        zPrev = z;
      }
      if (hitZ < 0) continue;

      let alpha = 1.0;
      const edgeLeft = sdf(x - 0.55, y, 0.01);
      const edgeRight = sdf(x + 0.55, y, 0.01);
      if (edgeLeft > 0 || edgeRight > 0) {
        const dCenter = sdf(x, y, Math.max(0.01, hitZ));
        alpha = clamp(1 - dCenter * 0.55, 0.15, 0.96);
      }
      if (y < geom.yTip + 1.2 * scale) {
        alpha *= smoothstep(geom.yTip - 0.6 * scale, geom.yTip + 1.2 * scale, y);
      }
      if (y > geom.yBot - 1.2 * scale) {
        alpha *= smoothstep(geom.yBot + 0.6 * scale, geom.yBot - 1.2 * scale, y);
      }

      let nx = sdf(x + epsN, y, hitZ) - sdf(x - epsN, y, hitZ);
      let ny = sdf(x, y + epsN, hitZ) - sdf(x, y - epsN, hitZ);
      let nz = sdf(x, y, hitZ + epsN) - sdf(x, y, hitZ - epsN);
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen; ny /= nLen; nz /= nLen;

      const theta = Math.atan2(dx, hitZ);
      const surf = getCandleSurfaceInfo(theta, y, geom, cfg);
      const grain = (hash2(x / scale, y / scale, cfg.seed) - 0.5) * 0.032;

      const ndotv = clamp(nz, 0, 1);
      const rx = 2 * nz * nx;
      const ry = -2 * nz * ny;
      const rz = 2 * nz * nz - 1;

      const ndotlRaw = nx * Lx + ny * Ly + nz * Lz;
      const wrapDiff = clamp((ndotlRaw + 0.42) / 1.42, 0, 1);
      const ndoth = clamp(nx * Hx + ny * Hy + nz * Hz, 0, 1);
      const rim = Math.pow(1 - ndotv, 2.8) * 0.24;

      let waxR, waxG, waxB;
      if (cfg.foilMode === 'all-metal') {
        const envSatin = sampleStudioEnv(rx * 0.85, ry * 0.85, rz) * 0.86 + 0.14;
        const sheen = Math.pow(ndoth, 18) * 0.34;
        waxR = cfg.waxRGB[0] * envSatin + sheen * 255;
        waxG = cfg.waxRGB[1] * envSatin + sheen * 238;
        waxB = cfg.waxRGB[2] * envSatin + sheen * 182;
      } else {
        const sssBand = Math.exp(-Math.pow((ndotlRaw - 0.05) / 0.45, 2)) * 0.26;
        const waxSpec = Math.pow(ndoth, 28) * 0.22;
        const rightBounce = clamp(nx * 0.5 + 0.5, 0, 1) * 0.18;
        const baseLight = 0.28 + 0.72 * wrapDiff + rightBounce + grain;
        waxR = cfg.waxRGB[0] * baseLight + cfg.waxSSS[0] * sssBand + waxSpec * 255 + rim * 242;
        waxG = cfg.waxRGB[1] * baseLight + cfg.waxSSS[1] * sssBand + waxSpec * 248 + rim * 234;
        waxB = cfg.waxRGB[2] * baseLight + cfg.waxSSS[2] * sssBand + waxSpec * 240 + rim * 224;
      }

      const botOcc = smoothstep(0, 14 * scale, geom.yBot - y);
      const botFactor = lerp(0.86, 1.0, botOcc);
      waxR *= botFactor; waxG *= botFactor; waxB *= botFactor;

      const env = sampleStudioEnv(rx, ry, rz);
      let fBaseR = cfg.foilRGB[0], fBaseG = cfg.foilRGB[1], fBaseB = cfg.foilRGB[2];
      const fDeepR = cfg.foilDeep[0], fDeepG = cfg.foilDeep[1], fDeepB = cfg.foilDeep[2];

      if (cfg.foilMode === 'iridescent') {
        const shift = (ndotv * 1.4 + y / H) * Math.PI * 2;
        fBaseR = 212 + Math.sin(shift) * 38;
        fBaseG = 210 + Math.sin(shift + 2.09) * 36;
        fBaseB = 228 + Math.sin(shift + 4.18) * 28;
      }

      const tDark = smoothstep(0.05, 0.72, env);
      const foilGlint = smoothstep(0.95, 1.48, env) * 0.65 + Math.pow(ndoth, 42) * 0.45;
      const foilMicro = (hash2((x + y) / scale, (y - x) / scale, cfg.seed + 5) - 0.5) * 0.04;
      const shade = clamp(env * 1.02 + foilMicro, 0.4, 1.26);

      const foilR = lerp(fDeepR, fBaseR * shade, tDark) + foilGlint * 255;
      const foilG = lerp(fDeepG, fBaseG * shade, tDark) + foilGlint * 248;
      const foilB = lerp(fDeepB, fBaseB * shade, tDark) + foilGlint * 228;

      let r = lerp(waxR, foilR, surf.foilMask) * surf.ao;
      let g = lerp(waxG, foilG, surf.foilMask) * surf.ao;
      let b = lerp(waxB, foilB, surf.foilMask) * surf.ao;

      if (y < geom.yTip + 6 * scale) {
        const meltRing = lerp(0.76, 1.0, smoothstep(geom.yTip, geom.yTip + 6 * scale, y));
        r *= meltRing; g *= meltRing; b *= meltRing;
      }

      const idx = (y * W + x) * 4;
      data[idx] = clamp(Math.round(r), 0, 255);
      data[idx + 1] = clamp(Math.round(g), 0, 255);
      data[idx + 2] = clamp(Math.round(b), 0, 255);
      data[idx + 3] = Math.round(clamp(alpha, 0, 1) * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Flat wax cap where the wick emerges.
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(geom.cx, geom.yTip + 0.6 * scale, geom.r0 * 0.25, 2.2 * scale, 0, 0, Math.PI * 2);
  const capGrad = ctx.createRadialGradient(
    geom.cx, geom.yTip + 0.6 * scale, 0.5 * scale,
    geom.cx, geom.yTip + 0.6 * scale, geom.r0 * 0.25
  );
  capGrad.addColorStop(0, 'rgba(38,24,18,0.82)');
  capGrad.addColorStop(0.55, `rgba(${cfg.waxRGB[0]},${cfg.waxRGB[1]},${cfg.waxRGB[2]},0.92)`);
  capGrad.addColorStop(1, `rgba(${cfg.waxRGB[0]},${cfg.waxRGB[1]},${cfg.waxRGB[2]},0.45)`);
  ctx.fillStyle = capGrad;
  ctx.fill();
  ctx.restore();

  // Curved charred wick.
  const wickLen = 22 * scale;
  const bend = cfg.wickBend * 10 * scale;
  const tipX = geom.cx + bend;
  const tipY = geom.yTip - wickLen;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(geom.cx, geom.yTip + 0.5 * scale);
  ctx.quadraticCurveTo(geom.cx + bend * 0.15, geom.yTip - wickLen * 0.5, tipX, tipY);
  ctx.strokeStyle = '#3b2e26';
  ctx.lineWidth = 3.2 * scale;
  ctx.stroke();
  ctx.strokeStyle = '#17110e';
  ctx.lineWidth = 2.0 * scale;
  ctx.stroke();
  ctx.restore();

  return { tipX, tipY, yTip: geom.yTip, scale };
}

// Spiral candle configs (from the studio). Add or edit palettes here.
export const SPIRAL_CANDLE_CONFIGS = {
  gold: {
    waxRGB: [196, 150, 58], waxSSS: [234, 192, 92],
    foilRGB: [252, 224, 134], foilDeep: [104, 70, 16],
    foilMode: 'all-metal', turns: 10.8, foilFrac: 0.44,
    twistDir: 1, wickBend: -0.14, seed: 127,
  },
  blush: {
    waxRGB: [232, 174, 176], waxSSS: [248, 188, 165],
    foilRGB: [230, 182, 86], foilDeep: [104, 68, 22],
    foilMode: 'metallic', turns: 10.2, foilFrac: 0.4,
    twistDir: 1, wickBend: 0.28, seed: 11,
  },
};