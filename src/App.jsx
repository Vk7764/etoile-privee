import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Crown,
  Sparkles,
  Diamond,
  Heart,
  ShieldCheck,
  Lock,
  Unlock,
  Send,
  Copy,
  Check,
  Download,
  Music,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Star,
  Gift,
  Wand2,
  Eye,
  EyeOff,
  CreditCard,
  Award,
  Flame,
  RefreshCw,
  ChevronRight,
  X,
  Share2,
  Feather,
  DollarSign
} from 'lucide-react';

// ============================================================================
// 1. CONSTANTS, ARCHETYPES & 4-TIER DEVOTION ESCALATION SYSTEM
// ============================================================================
const STORAGE_KEY = 'etoile_privee_atelier_draft_v1';

const ARCHETYPES = [
  { id: 'soulmate', label: 'Lover / Soulmate', shortLabel: 'Soulmate', icon: Heart },
  { id: 'crush', label: 'Crush (Bold Confession)', shortLabel: 'Bold Confession', icon: Flame },
  { id: 'family', label: 'Family / Parents', shortLabel: 'Family', icon: Crown },
  { id: 'bestfriend', label: 'Ride-or-Die Best Friend', shortLabel: 'Best Friend', icon: Star },
  { id: 'mentor', label: 'VIP / Mentor', shortLabel: 'VIP / Mentor', icon: Award }
];

const QUICK_AMOUNTS = [1000, 5000, 25000, 100000];

// Logarithmic Slider Helpers ($1,000 floor to $250,000 slider range; unlimited custom input)
const SLIDER_MIN_AMT = 1000;
const SLIDER_MAX_AMT = 250000;

function amountToSlider(amount) {
  const clamped = Math.max(SLIDER_MIN_AMT, Math.min(SLIDER_MAX_AMT, amount));
  const minLog = Math.log(SLIDER_MIN_AMT);
  const maxLog = Math.log(SLIDER_MAX_AMT);
  return Math.round(((Math.log(clamped) - minLog) / (maxLog - minLog)) * 1000);
}

function sliderToAmount(sliderVal) {
  const minLog = Math.log(SLIDER_MIN_AMT);
  const maxLog = Math.log(SLIDER_MAX_AMT);
  const raw = Math.exp(minLog + (sliderVal / 1000) * (maxLog - minLog));
  if (raw < 5000) return Math.round(raw / 100) * 100;
  if (raw < 25000) return Math.round(raw / 500) * 500;
  if (raw < 100000) return Math.round(raw / 1000) * 1000;
  return Math.round(raw / 5000) * 5000;
}

function formatUSD(amount) {
  const num = Math.max(1000, Math.floor(Number(amount) || 1000));
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(num);
}

function getDevotionTier(amount) {
  const val = Math.max(1000, Number(amount) || 1000);
  if (val >= 100000) {
    return {
      level: 4,
      roman: 'TIER IV',
      name: 'Eternity Bespoke',
      sealTitle: 'Eternity Patron',
      rangeLabel: '$100,000+ Unlimited',
      accentHex: '#F5E1A4',
      secondaryHex: '#38BDF8',
      badgeBg: 'rgba(212, 175, 55, 0.16)',
      badgeBorder: 'rgba(245, 225, 164, 0.55)',
      audioLabel: 'Spatial Choir, Grand Piano & Celesta Symphony',
      visualLabel: 'Custom Initials Star Constellation + Golden Meteor Shower + Fireworks',
      privileges: [
        'One-of-One "Eternity Patron" Holographic Vault Seal',
        'Custom Star Constellation of Both Initials in the Night Sky',
        'Continuous Golden Meteor Shower & Multi-Ring Diamond Fireworks',
        'Full 4-Voice Spatial Choir, Grand Piano & Celesta Symphony',
        'Archival 1080×1350 24K Collector’s Certificate (.PNG)'
      ]
    };
  }
  if (val >= 25000) {
    return {
      level: 3,
      roman: 'TIER III',
      name: 'Celestial Diamond',
      sealTitle: 'Diamond Sovereign',
      rangeLabel: '$25,000 – $99,999',
      accentHex: '#38BDF8',
      secondaryHex: '#F43F5E',
      badgeBg: 'rgba(56, 189, 248, 0.14)',
      badgeBorder: 'rgba(56, 189, 248, 0.48)',
      audioLabel: 'Grand Piano, Warm Strings & Harmonic Chimes',
      visualLabel: 'Prismatic Diamond Light Rays + Automated Golden Fireworks',
      privileges: [
        'Ruby & Platinum Crown Crest Seal',
        'Prismatic Diamond Cathedral Light Rays',
        'Automated & Interactive Golden Fireworks Spectacle',
        '3-Layer Grand Piano, Strings & Chimes Symphony',
        'Archival 1080×1350 24K Collector’s Certificate (.PNG)'
      ]
    };
  }
  if (val >= 5000) {
    return {
      level: 2,
      roman: 'TIER II',
      name: 'Imperial Aurora',
      sealTitle: 'Imperial Patron',
      rangeLabel: '$5,000 – $24,999',
      accentHex: '#10B981',
      secondaryHex: '#D4AF37',
      badgeBg: 'rgba(16, 185, 129, 0.14)',
      badgeBorder: 'rgba(16, 185, 129, 0.45)',
      audioLabel: 'Celesta & Warm Lush String Pad Symphony',
      visualLabel: 'Emerald & Champagne Northern Lights Aurora + 260 Stardust Particles',
      privileges: [
        'Emerald & 24K Gold Imperial Crest Seal',
        'Animated Emerald & Champagne Northern Lights Aurora Ribbons',
        '260 Luminous Stardust & Crystalline Snow Particles',
        'Dual-Layer Celesta & Warm String Pad Symphony',
        'Archival 1080×1350 24K Collector’s Certificate (.PNG)'
      ]
    };
  }
  return {
    level: 1,
    roman: 'TIER I',
    name: 'Sovereign Gold',
    sealTitle: 'Sovereign Patron',
    rangeLabel: '$1,000 – $4,999',
    accentHex: '#D4AF37',
    secondaryHex: '#FAF6EE',
    badgeBg: 'rgba(212, 175, 55, 0.14)',
    badgeBorder: 'rgba(212, 175, 55, 0.45)',
    audioLabel: 'Solo Celesta Music Box',
    visualLabel: '24K Gold Snowfall, Candlelight Bokeh & Engraved Gold Plaque',
    privileges: [
      '24K Gold & Obsidian Sovereign Crest Seal',
      'Warm 24K Gold Snowfall & Candlelight Bokeh Stage',
      'Engraved Bespoke Tribute Letter Plaque',
      'Solo Celesta Music Box Arrangement',
      'Archival 1080×1350 24K Collector’s Certificate (.PNG)'
    ]
  };
}

// ============================================================================
// 2. 15 POETIC LITERARY TRIBUTE COMPOSITIONS (3 PER ARCHETYPE)
// ============================================================================
const LITERARY_COMPOSITIONS = {
  soulmate: [
    (nick, mem) =>
      `To ${nick || 'the love of my life'} — in a world that rushes past the sacred, loving you remains my greatest certainty. From ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'our quietest midnight conversations'
      } to every winter yet to come, you are the architecture of my peace. This monument is a modest reflection of an immeasurable devotion.`,
    (nick, mem) =>
      `My dearest ${nick || 'heart'} — some people search a lifetime for a harbor; I found mine the moment our worlds collided. Whenever I return to ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'the light in your eyes'
      }, I am reminded that true luxury is measured solely in presence. Merry Christmas, my eternal home.`,
    (nick, mem) =>
      `For ${nick || 'my soulmate'} — if I could distill every winter star into a single promise, it would be to stand beside you through every season with unwavering grace. Thank you for ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'turning ordinary days into poetry'
      }. Tonight and always, my whole heart belongs to you.`
  ],
  crush: [
    (nick, mem) =>
      `For ${nick || 'someone unforgettable'} — subtle gestures were never built for the way you illuminate a room. Since ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'the very first moment we spoke'
      }, you have occupied every quiet thought. Consider this Christmas monument an unapologetic declaration: I am captivated by you.`,
    (nick, mem) =>
      `To ${nick || 'the one on my mind'} — life is far too brief for half-spoken admiration. Every detail of ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'our time together'
      } convinced me that you deserve something extraordinary. No hesitation, no disguise—just the truth of how deeply I adore you this Christmas.`,
    (nick, mem) =>
      `Dear ${nick || 'you'} — some sparks refuse to stay quiet, and knowing you has been the most exhilarating plot twist of my year. From ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'your effortless grace'
      } to your rare spirit, you are unforgettable. Let this be the boldest beginning.`
  ],
  family: [
    (nick, mem) =>
      `To ${nick || 'my beloved family'} — every triumph I have ever known stands upon the foundation of your quiet sacrifices and fierce love. Remembering ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'the warmth of our family table'
      } fills this winter night with boundless gratitude. May peace, health, and abundance crown your year ahead.`,
    (nick, mem) =>
      `For ${nick || 'the heart of our home'} — time only deepens the reverence I hold for your wisdom, patience, and enduring grace. From ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'every lesson you passed down'
      } to the laughter we share today, you are our family’s truest treasure. Merry Christmas with deepest love.`,
    (nick, mem) =>
      `Dearest ${nick || 'family'} — no distance or season can ever dim the bond that anchors us together. Looking back on ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'all we have weathered and celebrated'
      }, I am humbled to call you mine. Wishing you a Christmas steeped in serenity and joy.`
  ],
  bestfriend: [
    (nick, mem) =>
      `To ${nick || 'my ride-or-die'} — rare is the soul who knows every chapter of your story and chooses to stand in the front row anyway. From ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'surviving our wildest chapters together'
      } to every victory ahead, thank you for being family chosen by spirit. Here is to another legendary year.`,
    (nick, mem) =>
      `For ${nick || 'my confidant'} — when the noise of the world fades, loyalty like yours is the only currency that holds real value. I still smile thinking of ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'how effortlessly we understand each other'
      }. Merry Christmas to the friend who makes every season brighter.`,
    (nick, mem) =>
      `To ${nick || 'my day-one'} — greatness is never built alone, and having you in my corner has changed the trajectory of my life. Whether celebrating ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'our proudest milestones'
      } or navigating storms, you remain unmatched. Cheers to you this Christmas.`
  ],
  mentor: [
    (nick, mem) =>
      `To ${nick || 'an extraordinary leader'} — true mastery is measured not only by what one achieves, but by the brilliance one awakens in others. Your example during ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'pivotal moments of counsel'
      } set a standard I carry forward every day. Wishing you a distinguished and restorative Christmas.`,
    (nick, mem) =>
      `In honor of ${nick || 'a trusted mentor'} — clarity, integrity, and generosity of spirit are the hallmarks of genuine influence. Reflecting on ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'your invaluable guidance this year'
      }, I wanted to mark the season with a tribute worthy of your impact. Warmest Season’s Greetings.`,
    (nick, mem) =>
      `For ${nick || 'a visionary'} — few people alter how we see what is possible; you have done so with effortless poise. Thank you for ${
        mem ? mem.charAt(0).toLowerCase() + mem.slice(1) : 'opening doors and elevating every room you enter'
      }. May the coming year bring you continued triumph and fulfillment.`
  ]
};

// ============================================================================
// 3. CONSTELLATION VECTOR GLYPHS (FOR TIER IV $100,000+ INITIALS SKY MAPPING)
// ============================================================================
const CONSTELLATION_LETTERS = {
  A: { pts: [[0.5, 0.08], [0.16, 0.92], [0.84, 0.92], [0.31, 0.58], [0.69, 0.58]], edges: [[0, 1], [0, 2], [3, 4]] },
  B: { pts: [[0.22, 0.08], [0.22, 0.92], [0.66, 0.08], [0.76, 0.28], [0.58, 0.48], [0.80, 0.70], [0.64, 0.92]], edges: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 1]] },
  C: { pts: [[0.80, 0.22], [0.52, 0.08], [0.22, 0.30], [0.22, 0.70], [0.52, 0.92], [0.80, 0.78]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  D: { pts: [[0.22, 0.08], [0.22, 0.92], [0.62, 0.14], [0.82, 0.50], [0.62, 0.86]], edges: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 1]] },
  E: { pts: [[0.78, 0.08], [0.24, 0.08], [0.24, 0.50], [0.66, 0.50], [0.24, 0.92], [0.78, 0.92]], edges: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5]] },
  F: { pts: [[0.78, 0.08], [0.24, 0.08], [0.24, 0.50], [0.66, 0.50], [0.24, 0.92]], edges: [[0, 1], [1, 2], [2, 3], [2, 4]] },
  G: { pts: [[0.78, 0.22], [0.48, 0.08], [0.20, 0.32], [0.20, 0.70], [0.50, 0.92], [0.80, 0.74], [0.80, 0.52], [0.54, 0.52]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]] },
  H: { pts: [[0.22, 0.08], [0.22, 0.50], [0.22, 0.92], [0.78, 0.08], [0.78, 0.50], [0.78, 0.92]], edges: [[0, 1], [1, 2], [3, 4], [4, 5], [1, 4]] },
  I: { pts: [[0.30, 0.08], [0.50, 0.08], [0.70, 0.08], [0.50, 0.50], [0.30, 0.92], [0.50, 0.92], [0.70, 0.92]], edges: [[0, 1], [1, 2], [1, 3], [3, 5], [4, 5], [5, 6]] },
  J: { pts: [[0.34, 0.08], [0.72, 0.08], [0.72, 0.68], [0.52, 0.92], [0.26, 0.80], [0.22, 0.62]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },
  K: { pts: [[0.24, 0.08], [0.24, 0.50], [0.24, 0.92], [0.78, 0.08], [0.78, 0.92]], edges: [[0, 1], [1, 2], [3, 1], [1, 4]] },
  L: { pts: [[0.26, 0.08], [0.26, 0.52], [0.26, 0.92], [0.78, 0.92]], edges: [[0, 1], [1, 2], [2, 3]] },
  M: { pts: [[0.16, 0.92], [0.16, 0.10], [0.50, 0.54], [0.84, 0.10], [0.84, 0.92]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  N: { pts: [[0.20, 0.92], [0.20, 0.10], [0.80, 0.92], [0.80, 0.10]], edges: [[0, 1], [1, 2], [2, 3]] },
  O: { pts: [[0.50, 0.08], [0.20, 0.30], [0.20, 0.70], [0.50, 0.92], [0.80, 0.70], [0.80, 0.30]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
  P: { pts: [[0.24, 0.92], [0.24, 0.52], [0.24, 0.08], [0.68, 0.12], [0.78, 0.30], [0.66, 0.52]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1]] },
  Q: { pts: [[0.50, 0.08], [0.20, 0.30], [0.20, 0.70], [0.50, 0.92], [0.80, 0.70], [0.80, 0.30], [0.62, 0.72], [0.86, 0.94]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [6, 7]] },
  R: { pts: [[0.24, 0.92], [0.24, 0.50], [0.24, 0.08], [0.68, 0.12], [0.76, 0.30], [0.64, 0.50], [0.78, 0.92]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 1], [5, 6]] },
  S: { pts: [[0.76, 0.20], [0.48, 0.08], [0.24, 0.26], [0.50, 0.50], [0.78, 0.72], [0.50, 0.92], [0.22, 0.80]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
  T: { pts: [[0.18, 0.08], [0.50, 0.08], [0.82, 0.08], [0.50, 0.50], [0.50, 0.92]], edges: [[0, 1], [1, 2], [1, 3], [3, 4]] },
  U: { pts: [[0.22, 0.08], [0.22, 0.68], [0.50, 0.92], [0.78, 0.68], [0.78, 0.08]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  V: { pts: [[0.18, 0.08], [0.34, 0.52], [0.50, 0.92], [0.66, 0.52], [0.82, 0.08]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  W: { pts: [[0.14, 0.08], [0.30, 0.92], [0.50, 0.48], [0.70, 0.92], [0.86, 0.08]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  X: { pts: [[0.20, 0.08], [0.80, 0.92], [0.50, 0.50], [0.80, 0.08], [0.20, 0.92]], edges: [[0, 2], [2, 1], [3, 2], [2, 4]] },
  Y: { pts: [[0.20, 0.08], [0.50, 0.48], [0.80, 0.08], [0.50, 0.92]], edges: [[0, 1], [2, 1], [1, 3]] },
  Z: { pts: [[0.20, 0.08], [0.80, 0.08], [0.50, 0.50], [0.20, 0.92], [0.80, 0.92]], edges: [[0, 1], [1, 2], [2, 3], [3, 4]] }
};

function getInitialChar(name, fallback) {
  const cleaned = (name || '').trim().toUpperCase();
  for (let i = 0; i < cleaned.length; i++) {
    if (CONSTELLATION_LETTERS[cleaned[i]]) return cleaned[i];
  }
  return fallback;
}

// ============================================================================
// 4. WEB AUDIO API MULTI-LAYER HOLIDAY SYMPHONY ENGINE
// ============================================================================
const SYMPHONY_SEQUENCE = [
  // [celestaFreq, bassFreq, chordFreqs[], durationBeats]
  [659.25, 130.81, [261.63, 329.63, 392.00, 493.88], 1.5], // E5 over Cmaj7
  [587.33, 130.81, [261.63, 329.63, 392.00, 493.88], 0.5], // D5
  [523.25, 110.00, [220.00, 261.63, 329.63, 392.00], 2.0], // C5 over Am7
  [587.33, 174.61, [261.63, 349.23, 440.00, 523.25], 1.5], // D5 over Fmaj7
  [659.25, 174.61, [261.63, 349.23, 440.00, 523.25], 0.5], // E5
  [783.99, 196.00, [246.94, 293.66, 392.00, 493.88], 2.0], // G5 over G6
  [880.00, 130.81, [261.63, 329.63, 392.00, 493.88], 1.5], // A5 over Cmaj7
  [783.99, 130.81, [261.63, 329.63, 392.00, 493.88], 0.5], // G5
  [659.25, 164.81, [246.94, 329.63, 392.00, 493.88], 2.0], // E5 over Em7
  [587.33, 146.83, [261.63, 293.66, 349.23, 440.00], 1.5], // D5 over Dm7
  [523.25, 196.00, [246.94, 293.66, 392.00, 493.88], 0.5], // C5 over G
  [523.25, 130.81, [261.63, 329.63, 392.00, 523.25], 2.5]  // C5 over C
];

// ============================================================================
// 5. EMBOSSED 24K GOLD & DIAMOND CREST SVG COMPONENT
// ============================================================================
function LuxuryCrestSVG({ tierLevel = 1, size = 44 }) {
  const strokePrimary = tierLevel >= 3 ? '#38BDF8' : tierLevel === 2 ? '#10B981' : '#F5E1A4';
  const accentGem = tierLevel === 4 ? '#FAF6EE' : tierLevel === 3 ? '#F43F5E' : tierLevel === 2 ? '#10B981' : '#D4AF37';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
      {/* Outer Guilloché Ring */}
      <circle cx="32" cy="32" r="29" stroke="#D4AF37" strokeWidth="1.5" strokeDasharray="3 2" />
      <circle cx="32" cy="32" r="24" stroke={strokePrimary} strokeWidth="1.3" />
      {/* 8-Point North Star / Diamond Emblem */}
      <polygon
        points="32,10 36,26 52,32 36,38 32,54 28,38 12,32 28,26"
        fill="#D4AF37"
        fillOpacity="0.22"
        stroke="#F5E1A4"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Diagonal Sparkle Rays */}
      <line x1="20" y1="20" x2="44" y2="44" stroke={strokePrimary} strokeWidth="1.1" strokeLinecap="round" />
      <line x1="44" y1="20" x2="20" y2="44" stroke={strokePrimary} strokeWidth="1.1" strokeLinecap="round" />
      {/* Center Faceted Diamond Core */}
      <polygon points="32,26 38,32 32,38 26,32" fill={accentGem} />
    </svg>
  );
}

// ============================================================================
// 6. HIGH-DPI 60FPS CELESTIAL MONUMENT RENDERER (LIVE CANVAS & 1080x1350 PNG)
// ============================================================================
function drawCelestialMonument(ctx, width, height, state) {
  const {
    tier,
    recipientName,
    senderName,
    nickname,
    amount,
    showAmount,
    serialNumber,
    time,
    snowParticles,
    bokehOrbs,
    meteors,
    fireworks
  } = state;

  const tierLevel = tier.level;

  // 1. Deep Obsidian Velvet Night Sky Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, '#030305');
  skyGrad.addColorStop(0.55, '#08090F');
  skyGrad.addColorStop(1, '#0F1018');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle Radial Champagne & Tier Ambient Glow
  const zenithGlow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.34,
    12,
    width * 0.5,
    height * 0.34,
    Math.max(width, height) * 0.65
  );
  if (tierLevel === 4) {
    zenithGlow.addColorStop(0, 'rgba(212, 175, 55, 0.22)');
    zenithGlow.addColorStop(0.45, 'rgba(56, 189, 248, 0.10)');
    zenithGlow.addColorStop(1, 'rgba(5, 5, 7, 0)');
  } else if (tierLevel === 3) {
    zenithGlow.addColorStop(0, 'rgba(56, 189, 248, 0.18)');
    zenithGlow.addColorStop(0.5, 'rgba(212, 175, 55, 0.10)');
    zenithGlow.addColorStop(1, 'rgba(5, 5, 7, 0)');
  } else if (tierLevel === 2) {
    zenithGlow.addColorStop(0, 'rgba(16, 185, 129, 0.18)');
    zenithGlow.addColorStop(0.55, 'rgba(212, 175, 55, 0.08)');
    zenithGlow.addColorStop(1, 'rgba(5, 5, 7, 0)');
  } else {
    zenithGlow.addColorStop(0, 'rgba(212, 175, 55, 0.16)');
    zenithGlow.addColorStop(1, 'rgba(5, 5, 7, 0)');
  }
  ctx.fillStyle = zenithGlow;
  ctx.fillRect(0, 0, width, height);

  // 2. Crisp Twinkling Celestial Starfield
  const starCount = 55 + tierLevel * 18;
  for (let i = 0; i < starCount; i++) {
    const sx = ((i * 97.3) % 100) * 0.01 * width;
    const sy = ((i * 53.7) % 76) * 0.01 * height;
    const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time * 2.2 + i * 1.7));
    ctx.fillStyle = i % 4 === 0 ? '#F5E1A4' : '#FAF6EE';
    ctx.globalAlpha = twinkle * 0.85;
    ctx.beginPath();
    ctx.arc(sx, sy, i % 5 === 0 ? 1.6 : 1.0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 3. TIER III & IV: Prismatic Diamond Cathedral Light Rays from Zenith
  if (tierLevel >= 3) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const rayOriginX = width * 0.5;
    const rayOriginY = -height * 0.06;
    const rayCount = tierLevel === 4 ? 9 : 6;
    for (let r = 0; r < rayCount; r++) {
      const spread = (r - (rayCount - 1) / 2) * 0.19 + Math.sin(time * 0.45 + r) * 0.04;
      const rayLen = height * 0.85;
      const halfAngle = 0.048;
      const rayGrad = ctx.createLinearGradient(rayOriginX, rayOriginY, rayOriginX, rayLen);
      if (r % 2 === 0) {
        rayGrad.addColorStop(0, 'rgba(245, 225, 164, 0.16)');
        rayGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.05)');
        rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      } else {
        rayGrad.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
        rayGrad.addColorStop(0.6, 'rgba(244, 63, 94, 0.04)');
        rayGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      }
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rayOriginX, rayOriginY);
      ctx.lineTo(
        rayOriginX + Math.sin(spread - halfAngle) * rayLen,
        rayOriginY + Math.cos(spread - halfAngle) * rayLen
      );
      ctx.lineTo(
        rayOriginX + Math.sin(spread + halfAngle) * rayLen,
        rayOriginY + Math.cos(spread + halfAngle) * rayLen
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 4. TIER II, III & IV: Undulating Emerald & Champagne Northern Lights Aurora
  if (tierLevel >= 2) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const ribbons = tierLevel >= 3 ? 3 : 2;
    for (let rb = 0; rb < ribbons; rb++) {
      const baseY = height * (0.20 + rb * 0.09);
      const bandH = height * 0.14;
      const aGrad = ctx.createLinearGradient(0, baseY - bandH * 0.5, width, baseY + bandH * 0.5);
      if (rb === 0) {
        aGrad.addColorStop(0, 'rgba(16, 185, 129, 0)');
        aGrad.addColorStop(0.3, 'rgba(16, 185, 129, 0.28)');
        aGrad.addColorStop(0.65, 'rgba(212, 175, 55, 0.24)');
        aGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
      } else if (rb === 1) {
        aGrad.addColorStop(0, 'rgba(212, 175, 55, 0)');
        aGrad.addColorStop(0.4, 'rgba(52, 211, 153, 0.22)');
        aGrad.addColorStop(0.75, 'rgba(56, 189, 248, 0.20)');
        aGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
      } else {
        aGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        aGrad.addColorStop(0.5, 'rgba(245, 225, 164, 0.20)');
        aGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      }

      ctx.fillStyle = aGrad;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= width; x += 18) {
        const wave =
          Math.sin(x * 0.011 + time * 1.15 + rb * 1.9) * (height * 0.032) +
          Math.cos(x * 0.006 - time * 0.7) * (height * 0.018);
        ctx.lineTo(x, baseY + wave);
      }
      ctx.lineTo(width, baseY - bandH);
      ctx.lineTo(0, baseY - bandH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. TIER IV ($100,000+): Golden Meteor Shower
  if (tierLevel === 4 && meteors) {
    meteors.forEach((m) => {
      const mx = m.x * width;
      const my = m.y * height;
      const tailX = mx - m.vx * width * 0.14;
      const tailY = my - m.vy * height * 0.14;
      const mGrad = ctx.createLinearGradient(mx, my, tailX, tailY);
      mGrad.addColorStop(0, 'rgba(255, 250, 230, 0.95)');
      mGrad.addColorStop(0.35, 'rgba(212, 175, 55, 0.55)');
      mGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');

      ctx.strokeStyle = mGrad;
      ctx.lineWidth = m.size;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(mx, my, m.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 6. TIER IV ($100,000+): Glowing Star Constellation of Recipient & Sender Initials (e.g. "E ✦ J")
  if (tierLevel === 4) {
    const initA = getInitialChar(recipientName, 'E');
    const initB = getInitialChar(senderName, 'J');
    const glyphA = CONSTELLATION_LETTERS[initA] || CONSTELLATION_LETTERS.E;
    const glyphB = CONSTELLATION_LETTERS[initB] || CONSTELLATION_LETTERS.J;

    const boxW = Math.min(width * 0.19, 105);
    const boxH = boxW * 1.24;
    const centerY = height * 0.31;
    const leftX = width * 0.5 - boxW * 1.42;
    const rightX = width * 0.5 + boxW * 0.42;

    const renderGlyph = (glyph, ox, oy) => {
      // Constellation connecting starlight lines
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 225, 164, 0.42)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 4]);
      glyph.edges.forEach(([i1, i2]) => {
        const p1 = glyph.pts[i1];
        const p2 = glyph.pts[i2];
        ctx.beginPath();
        ctx.moveTo(ox + p1[0] * boxW, oy + p1[1] * boxH);
        ctx.lineTo(ox + p2[0] * boxW, oy + p2[1] * boxH);
        ctx.stroke();
      });
      ctx.restore();

      // Bright Constellation Star Nodes
      glyph.pts.forEach(([px, py], idx) => {
        const sx = ox + px * boxW;
        const sy = oy + py * boxH;
        const pulse = 0.78 + 0.22 * Math.sin(time * 3.4 + idx * 1.1);
        ctx.save();
        ctx.fillStyle = '#FFFBEB';
        ctx.shadowColor = '#D4AF37';
        ctx.shadowBlur = 14 * pulse;
        ctx.beginPath();
        ctx.arc(sx, sy, 2.8 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Subtle 4-point diffraction cross
        ctx.strokeStyle = 'rgba(245, 225, 164, 0.75)';
        ctx.lineWidth = 0.9;
        const arm = 6.5 * pulse;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
        ctx.restore();
      });
    };

    renderGlyph(glyphA, leftX, centerY - boxH * 0.5);
    renderGlyph(glyphB, rightX, centerY - boxH * 0.5);

    // Central Linking North Star ("✦") between Initials
    const midX = width * 0.5;
    const midY = centerY;
    const starPulse = 0.8 + 0.2 * Math.sin(time * 4);
    ctx.save();
    ctx.fillStyle = '#F5E1A4';
    ctx.shadowColor = '#D4AF37';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const rad = k % 2 === 0 ? 11 * starPulse : 3.2 * starPulse;
      const ang = (k * Math.PI) / 4;
      const px = midX + Math.cos(ang) * rad;
      const py = midY + Math.sin(ang) * rad;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Caption below constellation
    ctx.font = '600 10px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(245, 225, 164, 0.72)';
    ctx.textAlign = 'center';
    ctx.fillText(`ETERNITY CONSTELLATION • ${initA} ✦ ${initB}`, midX, centerY + boxH * 0.64);
    ctx.restore();
  }

  // 7. Candlelight Warm Bokeh Orbs
  if (bokehOrbs) {
    bokehOrbs.forEach((orb) => {
      const bx = orb.x * width;
      const by = orb.y * height;
      const pulse = 0.75 + 0.25 * Math.sin(time * 1.4 + orb.phase);
      const rad = orb.r * pulse;
      const bGrad = ctx.createRadialGradient(bx, by, 0, bx, by, rad);
      bGrad.addColorStop(0, `rgba(212, 175, 55, ${orb.alpha * 0.45})`);
      bGrad.addColorStop(0.6, `rgba(245, 225, 164, ${orb.alpha * 0.16})`);
      bGrad.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bx, by, rad, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 8. Architectural Winter Château & Alpine Evergreen Horizon
  const horizonY = height * 0.76;

  // Distant Mountain Ridge
  ctx.fillStyle = '#0A0C14';
  ctx.beginPath();
  ctx.moveTo(0, horizonY + 24);
  ctx.lineTo(width * 0.18, horizonY - height * 0.08);
  ctx.lineTo(width * 0.38, horizonY - height * 0.02);
  ctx.lineTo(width * 0.64, horizonY - height * 0.10);
  ctx.lineTo(width * 0.85, horizonY - height * 0.03);
  ctx.lineTo(width, horizonY - height * 0.07);
  ctx.lineTo(width, horizonY + 24);
  ctx.closePath();
  ctx.fill();

  // Grand Winter Château / Conservatory Silhouette at Center Horizon
  const palW = Math.min(width * 0.34, 210);
  const palH = palW * 0.38;
  const palX = width * 0.5 - palW * 0.5;
  const palY = horizonY - palH * 0.62;

  ctx.fillStyle = '#07080D';
  // Left & Right Wings
  ctx.fillRect(palX, palY + palH * 0.28, palW, palH * 0.72);
  // Central Grand Pavilion & Spire
  ctx.fillRect(palX + palW * 0.32, palY, palW * 0.36, palH);
  ctx.beginPath();
  ctx.moveTo(width * 0.5, palY - palH * 0.48);
  ctx.lineTo(palX + palW * 0.30, palY + 2);
  ctx.lineTo(palX + palW * 0.70, palY + 2);
  ctx.closePath();
  ctx.fill();

  // Warm 24K Gold-Lit Arched Windows
  ctx.save();
  ctx.fillStyle = '#F5E1A4';
  ctx.shadowColor = '#D4AF37';
  ctx.shadowBlur = 10;
  const winCols = 7;
  for (let w = 0; w < winCols; w++) {
    const wx = palX + palW * (0.1 + w * 0.128);
    const wy = palY + palH * 0.44;
    ctx.fillRect(wx, wy, palW * 0.045, palH * 0.34);
  }
  ctx.restore();

  // Foreground Snow-Dusted Horizon Terrace with Gold Rim Light
  const groundGrad = ctx.createLinearGradient(0, horizonY - 6, 0, height);
  groundGrad.addColorStop(0, '#141622');
  groundGrad.addColorStop(0.25, '#090A10');
  groundGrad.addColorStop(1, '#050507');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, horizonY + height * 0.24, width * 0.75, height * 0.26, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(width * 0.5, horizonY + height * 0.24, width * 0.75, height * 0.26, 0, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  // 9. Multi-Ring Golden & Diamond Fireworks Particles
  if (fireworks && fireworks.length > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    fireworks.forEach((fw) => {
      fw.sparks.forEach((sp) => {
        if (sp.alpha <= 0.02) return;
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = sp.alpha;
        ctx.shadowColor = sp.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(sp.x * width, sp.y * height, sp.size, 0, Math.PI * 2);
        ctx.fill();
      });
    });
    ctx.restore();
  }

  // 10. 24K Gold & Crystalline Snowfall Particles (Count scales with Tier)
  if (snowParticles) {
    const activeCount =
      tierLevel === 4 ? snowParticles.length :
      tierLevel === 3 ? Math.min(snowParticles.length, 280) :
      tierLevel === 2 ? Math.min(snowParticles.length, 240) :
      Math.min(snowParticles.length, 145);

    for (let i = 0; i < activeCount; i++) {
      const p = snowParticles[i];
      const px = p.x * width;
      const py = p.y * height;
      ctx.save();
      ctx.globalAlpha = p.opacity;
      if (p.isGold) {
        ctx.fillStyle = '#F5E1A4';
        ctx.shadowColor = '#D4AF37';
        ctx.shadowBlur = 7;
        ctx.beginPath();
        ctx.arc(px, py, p.r * 1.15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#FAF6EE';
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // 11. Engraved Lower Monument Plaque (Inside Canvas Stage)
  const plaqueW = Math.min(width - 36, 520);
  const plaqueH = 66;
  const plaqueX = (width - plaqueW) * 0.5;
  const plaqueY = height - plaqueH - 16;

  ctx.fillStyle = 'rgba(10, 11, 16, 0.86)';
  ctx.beginPath();
  ctx.roundRect(plaqueX, plaqueY, plaqueW, plaqueH, 14);
  ctx.fill();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(plaqueX, plaqueY, plaqueW, plaqueH, 14);
  ctx.stroke();

  // Top Tier & Amount/Privacy Badge Line
  const statusLine = showAmount
    ? `${tier.roman} • ${tier.name.toUpperCase()} • VERIFIED ${formatUSD(amount)} TRIBUTE`
    : `${tier.roman} • ${tier.name.toUpperCase()} • PRIVATE BESPOKE COMMISSION`;

  ctx.fillStyle = tier.accentHex;
  ctx.font = '700 10px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(statusLine, width * 0.5, plaqueY + 23, plaqueW - 24);

  // Main Dedication Line
  const cleanRecipient = (recipientName || 'Elena').trim();
  const cleanNick = (nickname || '').trim();
  const mainDedication = cleanNick
    ? `Monument Devoted to ${cleanRecipient} — “${cleanNick}”`
    : `Monument Devoted Exclusively to ${cleanRecipient}`;

  ctx.fillStyle = '#FAF6EE';
  ctx.font = '600 14px Georgia, "Times New Roman", serif';
  ctx.fillText(mainDedication, width * 0.5, plaqueY + 46, plaqueW - 28);

  // Top Corner Serial Stamp
  ctx.fillStyle = 'rgba(245, 225, 164, 0.6)';
  ctx.font = '600 10px monospace';
  ctx.textAlign = 'left';
  ctx.fillText(serialNumber || '#EP-2026-8842', 18, 24);

  ctx.textAlign = 'right';
  ctx.fillText('ÉTOILE PRIVÉE • GENÈVE • PARIS', width - 18, 24);
}

// ============================================================================
// 7. HIGH-RES 1080x1350 24K COLLECTOR'S KEEPSAKE PNG COMPOSITOR
// ============================================================================
function renderCollectorKeepsakePNG({
  tier,
  recipientName,
  senderName,
  nickname,
  amount,
  showAmount,
  message,
  serialNumber,
  snowParticles,
  bokehOrbs,
  meteors
}) {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Pitch Obsidian Background
  ctx.fillStyle = '#050507';
  ctx.fillRect(0, 0, W, H);

  // 2. Double 24K Gold Foil Border
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, W - 68, H - 68);

  ctx.strokeStyle = 'rgba(245, 225, 164, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  // 3. Header Maison Title
  ctx.fillStyle = '#D4AF37';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ÉTOILE PRIVÉE  •  HAUTE JOAILLERIE DE DÉVOTION', W * 0.5, 96);

  ctx.fillStyle = 'rgba(250, 246, 238, 0.65)';
  ctx.font = '600 15px monospace';
  ctx.fillText(`CERTIFICATE OF BESPOKE TRIBUTE   |   ${serialNumber || '#EP-2026-8842'}`, W * 0.5, 126);

  // 4. Composite Celestial Monument Scene on Upper Half
  const sceneCanvas = document.createElement('canvas');
  const sW = 940;
  const sH = 610;
  sceneCanvas.width = sW;
  sceneCanvas.height = sH;
  const sCtx = sceneCanvas.getContext('2d');

  drawCelestialMonument(sCtx, sW, sH, {
    tier,
    recipientName,
    senderName,
    nickname,
    amount,
    showAmount,
    serialNumber,
    time: 2.4,
    snowParticles,
    bokehOrbs,
    meteors,
    fireworks: []
  });

  ctx.drawImage(sceneCanvas, (W - sW) * 0.5, 152);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect((W - sW) * 0.5, 152, sW, sH);

  // 5. Engraved Tribute Letter Plaque on Lower Half
  const cardX = 70;
  const cardY = 792;
  const cardW = W - 140;
  const cardH = 475;

  ctx.fillStyle = '#0C0D12';
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 20);
  ctx.fill();

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 20);
  ctx.stroke();

  // Tier & Verification Pill
  const badgeText = showAmount
    ? `${tier.roman}  •  ${tier.name.toUpperCase()}  •  VERIFIED ${formatUSD(amount)} TRIBUTE`
    : `${tier.roman}  •  ${tier.name.toUpperCase()}  •  PRIVATE BESPOKE COMMISSION`;

  ctx.fillStyle = tier.accentHex;
  ctx.font = '700 17px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, W * 0.5, cardY + 48);

  // Recipient Title
  ctx.fillStyle = '#FAF6EE';
  ctx.font = '700 36px Georgia, "Times New Roman", serif';
  ctx.fillText(`For ${(recipientName || 'Elena').trim()}`, W * 0.5, cardY + 98);

  // Divider
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - 110, cardY + 120);
  ctx.lineTo(W * 0.5 + 110, cardY + 120);
  ctx.stroke();

  // Wrapped Tribute Message
  ctx.fillStyle = 'rgba(250, 246, 238, 0.94)';
  ctx.font = '400 24px Georgia, "Times New Roman", serif';
  const words = (message || '').trim().split(/\s+/);
  const lines = [];
  let cur = '';
  const maxLineW = cardW - 110;

  words.forEach((w) => {
    const test = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(test).width > maxLineW) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  });
  if (cur) lines.push(cur);

  lines.slice(0, 6).forEach((line, idx) => {
    ctx.fillText(line, W * 0.5, cardY + 168 + idx * 35);
  });

  // Footer Signature & Patron Seal
  const footY = cardY + cardH - 48;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#F5E1A4';
  ctx.font = 'italic 26px Georgia, "Times New Roman", serif';
  ctx.fillText(`Devotedly, ${(senderName || 'Julian').trim()}`, cardX + 46, footY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#D4AF37';
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText(`✦ ${tier.sealTitle.toUpperCase()}`, cardX + cardW - 46, footY);

  return canvas.toDataURL('image/png');
}

// ============================================================================
// 8. PARTICLE & FIREWORK GENERATORS
// ============================================================================
function createInitialSnow(count = 320) {
  return Array.from({ length: count }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.015,
    vy: 0.025 + Math.random() * 0.045,
    r: 1.0 + Math.random() * 2.1,
    opacity: 0.35 + Math.random() * 0.65,
    phase: Math.random() * Math.PI * 2,
    isGold: Math.random() < 0.45
  }));
}

function createBokehOrbs(count = 16) {
  return Array.from({ length: count }, () => ({
    x: Math.random(),
    y: 0.15 + Math.random() * 0.72,
    r: 22 + Math.random() * 48,
    alpha: 0.25 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2
  }));
}

function createMeteors(count = 5) {
  return Array.from({ length: count }, (_, i) => ({
    x: 0.15 + Math.random() * 0.85,
    y: -0.1 - i * 0.22,
    vx: -0.38 - Math.random() * 0.2,
    vy: 0.32 + Math.random() * 0.16,
    size: 1.8 + Math.random() * 1.4
  }));
}

function createFireworkBurst(nx = 0.5, ny = 0.32, tierLevel = 3) {
  const palettes = [
    ['#D4AF37', '#F5E1A4', '#FAF6EE'],
    ['#38BDF8', '#F5E1A4', '#FAF6EE'],
    ['#10B981', '#D4AF37', '#FAF6EE'],
    ['#F43F5E', '#F5E1A4', '#38BDF8']
  ];
  const palette = palettes[Math.floor(Math.random() * palettes.length)];
  const sparkCount = tierLevel >= 4 ? 64 : 46;
  const sparks = [];

  for (let i = 0; i < sparkCount; i++) {
    const angle = (i / sparkCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
    const ringMult = i % 2 === 0 ? 1.0 : 0.58;
    const speed = (0.14 + Math.random() * 0.16) * ringMult;
    sparks.push({
      x: nx,
      y: ny,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      decay: 0.55 + Math.random() * 0.35,
      size: i % 3 === 0 ? 2.6 : 1.7,
      color: palette[i % palette.length]
    });
  }
  return { sparks };
}

function generateSerialNumber() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `#EP-2026-${num}`;
}

// ============================================================================
// 9. MAIN APPLICATION: ÉTOILE PRIVÉE — BESPOKE CHRISTMAS MONUMENTS
// ============================================================================
const DEFAULT_TRIBUTE = {
  to: 'Elena',
  nick: 'My Safe Harbor',
  from: 'Julian',
  rel: 'soulmate',
  amt: 5000,
  showAmt: true,
  memory: 'Watching midnight snow fall over Lake Como while talking until dawn',
  msg: LITERARY_COMPOSITIONS.soulmate[0](
    'My Safe Harbor',
    'Watching midnight snow fall over Lake Como while talking until dawn'
  ),
  serial: '#EP-2026-8842'
};

export default function App() {
  // Parse URL parameters once on initial load
  const bootRef = useRef(null);
  if (!bootRef.current) {
    let hasSharedUrl = false;
    let initialTribute = { ...DEFAULT_TRIBUTE };

    try {
      const params = new URLSearchParams(window.location.search);
      const qTo = params.get('to');
      const qFrom = params.get('from');
      const qRel = params.get('rel');
      const qNick = params.get('nick');
      const qAmt = params.get('amt');
      const qShowAmt = params.get('showAmt');
      const qMsg = params.get('msg');
      const qSerial = params.get('serial');

      if (qTo || qFrom || qAmt || qMsg || qNick || qSerial) {
        hasSharedUrl = true;
        const parsedAmt = Math.max(1000, Number(qAmt) || 5000);
        initialTribute = {
          to: qTo || 'Elena',
          nick: qNick || '',
          from: qFrom || 'Julian',
          rel: ARCHETYPES.some((a) => a.id === qRel) ? qRel : 'soulmate',
          amt: parsedAmt,
          showAmt: qShowAmt === null ? true : qShowAmt === '1' || qShowAmt === 'true',
          memory: '',
          msg: qMsg || DEFAULT_TRIBUTE.msg,
          serial: qSerial || generateSerialNumber()
        };
      } else {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          initialTribute = {
            ...DEFAULT_TRIBUTE,
            ...parsed,
            amt: Math.max(1000, Number(parsed.amt) || 5000),
            rel: ARCHETYPES.some((a) => a.id === parsed.rel) ? parsed.rel : 'soulmate'
          };
        }
      }
    } catch {
      // Fallback cleanly
    }

    bootRef.current = {
      hasSharedUrl,
      tribute: initialTribute
    };
  }

  // View Modes: 'vault' (Stage 1 Velvet Vault Lock) | 'unboxed' (Stage 2 Gala Reveal) | 'atelier' (Creator Studio)
  const [viewMode, setViewMode] = useState(
    bootRef.current.hasSharedUrl ? 'vault' : 'atelier'
  );
  const [isSharedRecipient, setIsSharedRecipient] = useState(
    bootRef.current.hasSharedUrl
  );
  const [isUnveiling, setIsUnveiling] = useState(false);

  // Tribute State
  const [tribute, setTribute] = useState(bootRef.current.tribute);
  const [amountInputText, setAmountInputText] = useState(
    String(bootRef.current.tribute.amt)
  );
  const [compositionIdxMap, setCompositionIdxMap] = useState({
    soulmate: 0,
    crush: 0,
    family: 0,
    bestfriend: 0,
    mentor: 0
  });

  // Checkout Modal & Minting State
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [isMinted, setIsMinted] = useState(false);

  // Audio & Toast State
  const [isSymphonyPlaying, setIsSymphonyPlaying] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  // Canvas & Particle Refs
  const stageCanvasRef = useRef(null);
  const stageContainerRef = useRef(null);
  const snowRef = useRef(createInitialSnow(320));
  const bokehRef = useRef(createBokehOrbs(16));
  const meteorsRef = useRef(createMeteors(6));
  const fireworksRef = useRef([]);
  const autoFireworkTimerRef = useRef(0);
  const latestTributeRef = useRef(tribute);
  latestTributeRef.current = tribute;

  // Web Audio API Refs
  const audioCtxRef = useRef(null);
  const symphonyTimeoutRef = useRef(null);
  const symphonyStepRef = useRef(0);

  const currentTier = getDevotionTier(tribute.amt);

  // Persist draft tribute settings in localStorage when in Atelier mode
  useEffect(() => {
    if (viewMode === 'atelier' && !isSharedRecipient) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tribute));
      } catch {
        // Ignore storage errors
      }
    }
  }, [tribute, viewMode, isSharedRecipient]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toastMsg) return;
    const timer = setTimeout(() => setToastMsg(''), 3500);
    return () => clearTimeout(timer);
  }, [toastMsg]);

  // ==========================================================================
  // MULTI-LAYER WEB AUDIO SYMPHONY SYNTHESIZER (SCALES WITH TIER I - IV)
  // ==========================================================================
  const getAudioCtx = useCallback(() => {
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const triggerSymphonyStep = useCallback(
    (stepData, tierLevel) => {
      const ctx = getAudioCtx();
      if (!ctx) return;

      const [celestaFreq, bassFreq, chordFreqs, beats] = stepData;
      const dur = beats * 0.52;
      const now = ctx.currentTime;

      // LAYER 1 (All Tiers I-IV): Solo Celesta Bell Melody
      const celOsc = ctx.createOscillator();
      const celOver = ctx.createOscillator();
      const celGain = ctx.createGain();
      celOsc.type = 'sine';
      celOsc.frequency.setValueAtTime(celestaFreq, now);
      celOver.type = 'triangle';
      celOver.frequency.setValueAtTime(celestaFreq * 2, now);

      celGain.gain.setValueAtTime(0.0001, now);
      celGain.gain.exponentialRampToValueAtTime(0.11, now + 0.015);
      celGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.4);

      celOsc.connect(celGain);
      celOver.connect(celGain);
      celGain.connect(ctx.destination);
      celOsc.start(now);
      celOver.start(now);
      celOsc.stop(now + dur * 1.45);
      celOver.stop(now + dur * 1.45);

      // LAYER 2 (Tier II+): Warm Lush String Pad Chords
      if (tierLevel >= 2 && chordFreqs) {
        chordFreqs.forEach((cFreq) => {
          const padOsc = ctx.createOscillator();
          const padFilter = ctx.createBiquadFilter();
          const padGain = ctx.createGain();

          padOsc.type = 'triangle';
          padOsc.frequency.setValueAtTime(cFreq, now);

          padFilter.type = 'lowpass';
          padFilter.frequency.setValueAtTime(680, now);

          padGain.gain.setValueAtTime(0.0001, now);
          padGain.gain.linearRampToValueAtTime(0.026, now + 0.18);
          padGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.35);

          padOsc.connect(padFilter);
          padFilter.connect(padGain);
          padGain.connect(ctx.destination);

          padOsc.start(now);
          padOsc.stop(now + dur * 1.4);
        });
      }

      // LAYER 3 (Tier III+): Grand Piano Bass Resonance & Crystalline Chime
      if (tierLevel >= 3) {
        const bassOsc = ctx.createOscillator();
        const bassGain = ctx.createGain();
        bassOsc.type = 'sine';
        bassOsc.frequency.setValueAtTime(bassFreq, now);

        bassGain.gain.setValueAtTime(0.0001, now);
        bassGain.gain.exponentialRampToValueAtTime(0.09, now + 0.03);
        bassGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.5);

        bassOsc.connect(bassGain);
        bassGain.connect(ctx.destination);
        bassOsc.start(now);
        bassOsc.stop(now + dur * 1.55);
      }

      // LAYER 4 (Tier IV $100k+): Spatial Choir Celestial Shimmer Pad
      if (tierLevel >= 4) {
        [celestaFreq * 0.5, celestaFreq * 1.5].forEach((vFreq) => {
          const choirOsc = ctx.createOscillator();
          const choirFilter = ctx.createBiquadFilter();
          const choirGain = ctx.createGain();

          choirOsc.type = 'sine';
          choirOsc.frequency.setValueAtTime(vFreq, now);

          choirFilter.type = 'bandpass';
          choirFilter.frequency.setValueAtTime(820, now);
          choirFilter.Q.setValueAtTime(2.5, now);

          choirGain.gain.setValueAtTime(0.0001, now);
          choirGain.gain.linearRampToValueAtTime(0.032, now + 0.25);
          choirGain.gain.exponentialRampToValueAtTime(0.0001, now + dur * 1.5);

          choirOsc.connect(choirFilter);
          choirFilter.connect(choirGain);
          choirGain.connect(ctx.destination);

          choirOsc.start(now);
          choirOsc.stop(now + dur * 1.55);
        });
      }
    },
    [getAudioCtx]
  );

  // Theatrical Gala Seal Unveiling Fanfare Chord
  const playVaultUnveilFanfare = useCallback(() => {
    const notes = [261.63, 392.00, 493.88, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      setTimeout(() => {
        triggerSymphonyStep([freq, 130.81, [261.63, 392.00], 2.2], 4);
      }, idx * 85);
    });
  }, [triggerSymphonyStep]);

  // Symphony Playback Loop
  useEffect(() => {
    if (!isSymphonyPlaying) {
      if (symphonyTimeoutRef.current) {
        clearTimeout(symphonyTimeoutRef.current);
        symphonyTimeoutRef.current = null;
      }
      return;
    }

    let stopped = false;
    const playNext = () => {
      if (stopped) return;
      const step = SYMPHONY_SEQUENCE[symphonyStepRef.current % SYMPHONY_SEQUENCE.length];
      const tierLevel = getDevotionTier(latestTributeRef.current.amt).level;
      triggerSymphonyStep(step, tierLevel);
      symphonyStepRef.current += 1;
      symphonyTimeoutRef.current = setTimeout(playNext, step[3] * 480);
    };

    playNext();

    return () => {
      stopped = true;
      if (symphonyTimeoutRef.current) {
        clearTimeout(symphonyTimeoutRef.current);
        symphonyTimeoutRef.current = null;
      }
    };
  }, [isSymphonyPlaying, triggerSymphonyStep]);

  useEffect(() => {
    return () => {
      if (symphonyTimeoutRef.current) clearTimeout(symphonyTimeoutRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  // ==========================================================================
  // FIREWORKS LAUNCHER & 60FPS HIGH-DPI CANVAS ANIMATION LOOP
  // ==========================================================================
  const launchGrandFireworks = useCallback((nx, ny) => {
    const tierLevel = getDevotionTier(latestTributeRef.current.amt).level;
    if (typeof nx === 'number' && typeof ny === 'number') {
      fireworksRef.current.push(createFireworkBurst(nx, ny, tierLevel));
    } else {
      // Launch a synchronized 3-burst royal salute
      const positions = [
        [0.28, 0.28],
        [0.50, 0.22],
        [0.72, 0.30]
      ];
      positions.forEach(([px, py], idx) => {
        setTimeout(() => {
          fireworksRef.current.push(createFireworkBurst(px, py, tierLevel));
        }, idx * 180);
      });
    }
  }, []);

  useEffect(() => {
    if (viewMode === 'vault') return;

    let rafId = null;
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsed = now / 1000;

      const canvas = stageCanvasRef.current;
      const container = stageContainerRef.current;

      if (canvas && container) {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(280, Math.floor(rect.width));
        const h = Math.max(260, Math.floor(rect.height));

        if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
        }

        const cur = latestTributeRef.current;
        const activeTier = getDevotionTier(cur.amt);

        // Update Snow Particles
        snowRef.current.forEach((p) => {
          p.x += p.vx * dt + Math.sin(elapsed * 1.1 + p.phase) * 0.0006;
          p.y += p.vy * dt;
          if (p.y > 0.88) {
            p.y = -0.02;
            p.x = Math.random();
          }
          if (p.x < 0) p.x += 1;
          if (p.x > 1) p.x -= 1;
        });

        // Update Meteors (Tier IV)
        if (activeTier.level === 4) {
          meteorsRef.current.forEach((m) => {
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            if (m.y > 0.78 || m.x < -0.1) {
              m.x = 0.35 + Math.random() * 0.75;
              m.y = -0.05 - Math.random() * 0.2;
            }
          });
        }

        // Automated Periodic Fireworks for Tier III & IV
        if (activeTier.level >= 3) {
          autoFireworkTimerRef.current += dt;
          const interval = activeTier.level === 4 ? 2.1 : 3.2;
          if (autoFireworkTimerRef.current >= interval) {
            autoFireworkTimerRef.current = 0;
            fireworksRef.current.push(
              createFireworkBurst(
                0.22 + Math.random() * 0.56,
                0.18 + Math.random() * 0.24,
                activeTier.level
              )
            );
          }
        }

        // Update Fireworks Physics
        fireworksRef.current.forEach((fw) => {
          fw.sparks.forEach((sp) => {
            sp.x += sp.vx * dt;
            sp.y += sp.vy * dt;
            sp.vy += 0.14 * dt; // Gravity arc
            sp.vx *= 0.97;
            sp.vy *= 0.97;
            sp.alpha = Math.max(0, sp.alpha - sp.decay * dt);
          });
        });
        fireworksRef.current = fireworksRef.current.filter((fw) =>
          fw.sparks.some((sp) => sp.alpha > 0.02)
        );

        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.scale(dpr, dpr);

        drawCelestialMonument(ctx, w, h, {
          tier: activeTier,
          recipientName: cur.to,
          senderName: cur.from,
          nickname: cur.nick,
          amount: cur.amt,
          showAmount: cur.showAmt,
          serialNumber: cur.serial,
          time: elapsed,
          snowParticles: snowRef.current,
          bokehOrbs: bokehRef.current,
          meteors: meteorsRef.current,
          fireworks: fireworksRef.current
        });

        ctx.restore();
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [viewMode]);

  const handleStageClick = (e) => {
    if (!stageContainerRef.current) return;
    const rect = stageContainerRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    launchGrandFireworks(
      Math.max(0.1, Math.min(0.9, nx)),
      Math.max(0.1, Math.min(0.65, ny))
    );
  };

  // ==========================================================================
  // HANDLERS: AMOUNT MULTIPLIER, LITERARY COMPOSER, UNBOXING & SHARING
  // ==========================================================================
  const setValidatedAmount = (newAmount) => {
    const clean = Math.max(1000, Math.floor(Number(newAmount) || 1000));
    setTribute((prev) => ({ ...prev, amt: clean }));
    setAmountInputText(String(clean));
    setIsMinted(false);
  };

  const handleCustomAmountChange = (rawVal) => {
    const digitsOnly = rawVal.replace(/[^0-9]/g, '');
    setAmountInputText(digitsOnly);
    const parsed = parseInt(digitsOnly, 10);
    if (!Number.isNaN(parsed) && parsed >= 1000) {
      setTribute((prev) => ({ ...prev, amt: parsed }));
      setIsMinted(false);
    }
  };

  const handleCustomAmountBlur = () => {
    const parsed = parseInt(amountInputText, 10);
    const enforced = Number.isNaN(parsed) || parsed < 1000 ? 1000 : parsed;
    setValidatedAmount(enforced);
  };

  const handleArchetypeSelect = (relId) => {
    const list = LITERARY_COMPOSITIONS[relId] || LITERARY_COMPOSITIONS.soulmate;
    const idx = compositionIdxMap[relId] || 0;
    const composed = list[idx % list.length](tribute.nick, tribute.memory);
    setTribute((prev) => ({
      ...prev,
      rel: relId,
      msg: composed
    }));
  };

  const handleComposeLiteraryTribute = () => {
    const relId = tribute.rel || 'soulmate';
    const list = LITERARY_COMPOSITIONS[relId] || LITERARY_COMPOSITIONS.soulmate;
    const nextIdx = ((compositionIdxMap[relId] || 0) + 1) % list.length;
    setCompositionIdxMap((prev) => ({ ...prev, [relId]: nextIdx }));
    const composed = list[nextIdx](tribute.nick, tribute.memory);
    setTribute((prev) => ({
      ...prev,
      msg: composed
    }));
  };

  const handleUnveilSeal = () => {
    if (isUnveiling) return;
    setIsUnveiling(true);
    playVaultUnveilFanfare();

    setTimeout(() => {
      setViewMode('unboxed');
      setIsUnveiling(false);
      setIsSymphonyPlaying(true);
      launchGrandFireworks();
    }, 680);
  };

  const buildVipShareUrl = useCallback(() => {
    const params = new URLSearchParams();
    params.set('to', (tribute.to || 'Elena').trim());
    params.set('from', (tribute.from || 'Julian').trim());
    params.set('rel', tribute.rel);
    if (tribute.nick.trim()) params.set('nick', tribute.nick.trim());
    params.set('amt', String(Math.max(1000, tribute.amt)));
    params.set('showAmt', tribute.showAmt ? '1' : '0');
    params.set('msg', (tribute.msg || '').trim());
    params.set('serial', tribute.serial || '#EP-2026-8842');
    return `${window.location.origin}${window.location.pathname}?${params.toString()}`;
  }, [tribute]);

  const handleCopyVipLink = async () => {
    const url = buildVipShareUrl();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        throw new Error('Clipboard unavailable');
      }
      setToastMsg('VIP Tribute Link Copied — Ready to Present');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setToastMsg('VIP Tribute Link Copied — Ready to Present');
    }
  };

  const handleSendWhatsApp = () => {
    const url = buildVipShareUrl();
    const tierLabel = tribute.showAmt
      ? `${currentTier.name} (${formatUSD(tribute.amt)})`
      : currentTier.name;
    const text = `✦ ÉTOILE PRIVÉE ✦\n${tribute.to || 'My Dearest'}, I have commissioned a bespoke ${tierLabel} Christmas Monument devoted exclusively to you.\n\nTap the 24K Gold Seal to unveil your tribute:\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadKeepsake = () => {
    const dataUrl = renderCollectorKeepsakePNG({
      tier: currentTier,
      recipientName: tribute.to,
      senderName: tribute.from,
      nickname: tribute.nick,
      amount: tribute.amt,
      showAmount: tribute.showAmt,
      message: tribute.msg,
      serialNumber: tribute.serial,
      snowParticles: snowRef.current,
      bokehOrbs: bokehRef.current,
      meteors: meteorsRef.current
    });
    const link = document.createElement('a');
    const safeRecipient = (tribute.to || 'Recipient').replace(/[^a-z0-9]/gi, '-');
    link.download = `Etoile-Privee-24K-Monument-${safeRecipient}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setToastMsg('24K Collector’s Keepsake (.PNG) Downloaded');
  };

  const handleSimulateMint = () => {
    if (isMinting) return;
    setIsMinting(true);
    setTimeout(() => {
      setIsMinting(false);
      setIsMinted(true);
      setTribute((prev) => ({
        ...prev,
        serial: prev.serial || generateSerialNumber()
      }));
      playVaultUnveilFanfare();
      setToastMsg('Luxury Commission Verified & VIP Vault Link Minted');
    }, 850);
  };

  // ==========================================================================
  // STAGE 1: THE VELVET VAULT LOCK (VIP GALA UNBOXING SCREEN)
  // ==========================================================================
  if (viewMode === 'vault') {
    return (
      <div className="min-h-screen w-full bg-[#050507] text-[#FAF6EE] relative overflow-hidden flex flex-col items-center justify-center px-4 py-8 select-none">
        {/* Vertical Haute-Couture Velvet Curtain Pleats Backdrop */}
        <div
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, rgba(212,175,55,0.04) 0px, rgba(0,0,0,0.85) 38px, rgba(212,175,55,0.03) 76px)'
          }}
        />

        {/* Ambient 24K Gold Spotlight */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(212, 175, 55, 0.16) 0%, rgba(5, 5, 7, 0.94) 68%)'
          }}
        />

        {/* Top Maison Emblem & Return Button */}
        <div className="relative z-10 mb-6 flex items-center gap-3">
          <div className="px-4 py-1.5 rounded-full border border-[#D4AF37]/35 bg-[#0C0D12]/90 text-[11px] font-semibold tracking-[0.26em] uppercase text-[#F5E1A4] flex items-center gap-2">
            <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Étoile Privée • Private Vault</span>
          </div>
          {!isSharedRecipient && (
            <button
              onClick={() => setViewMode('atelier')}
              className="px-3.5 py-1.5 rounded-full text-xs text-[#FAF6EE]/80 hover:text-white bg-white/5 hover:bg-white/10 border border-white/15 transition cursor-pointer"
            >
              Return to Atelier
            </button>
          )}
        </div>

        {/* Engraved Obsidian & Gold Vault Plaque */}
        <div
          className={`relative z-10 w-full max-w-xl rounded-3xl p-7 sm:p-11 bg-[#0C0D12] border border-[#D4AF37]/35 shadow-2xl transition-all duration-700 ${
            isUnveiling ? 'scale-105 opacity-0 -translate-y-4' : 'scale-100 opacity-100'
          }`}
          style={{
            boxShadow:
              '0 35px 100px -15px rgba(0, 0, 0, 0.95), 0 0 60px -15px rgba(212, 175, 55, 0.22)'
          }}
        >
          {/* Inner Hairline Gold Frame */}
          <div className="pointer-events-none absolute inset-3 rounded-2xl border border-[#D4AF37]/20" />

          {/* Top Serial & Verified Tier Badge */}
          <div className="relative flex flex-wrap items-center justify-between gap-2 mb-7">
            <span className="text-[11px] font-mono tracking-widest text-[#D4AF37]/80">
              {tribute.serial}
            </span>
            <span
              className="px-3 py-1 rounded-full text-[10px] font-bold tracking-[0.18em] uppercase border flex items-center gap-1.5"
              style={{
                backgroundColor: currentTier.badgeBg,
                borderColor: currentTier.badgeBorder,
                color: currentTier.accentHex
              }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {tribute.showAmt
                  ? `Verified ${formatUSD(tribute.amt)} Tribute`
                  : 'Private Bespoke Commission'}
              </span>
            </span>
          </div>

          {/* Monument Dedication Headline */}
          <div className="text-center my-4 sm:my-6">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#D4AF37] mb-3">
              {currentTier.roman} • {currentTier.name}
            </p>
            <h1
              className="text-2xl sm:text-4xl font-bold leading-tight text-[#FAF6EE]"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              A Bespoke Christmas Monument Devoted Exclusively to{' '}
              <span className="text-[#F5E1A4]">{tribute.to || 'Elena'}</span>
            </h1>

            {tribute.nick && (
              <div className="mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4AF37]/35 bg-[#D4AF37]/10 text-xs italic text-[#F5E1A4]">
                <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                <span>“{tribute.nick}”</span>
              </div>
            )}

            <p className="text-xs text-[#FAF6EE]/60 mt-4">
              Commissioned by <span className="text-[#FAF6EE] font-medium">{tribute.from || 'Julian'}</span>
            </p>
          </div>

          {/* Pulsing 3D-Style Embossed Diamond & 24K Gold Wax Seal */}
          <div className="mt-8 mb-2 flex flex-col items-center">
            <button
              onClick={handleUnveilSeal}
              className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
            >
              {/* Outer Radiant Pulse */}
              <span className="absolute -inset-3 rounded-full bg-[#D4AF37]/25 animate-ping pointer-events-none" />

              {/* Embossed 24K Gold & Obsidian Seal Disc */}
              <div
                className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105 group-active:scale-95"
                style={{
                  background:
                    'radial-gradient(circle at 32% 28%, #F5E1A4 0%, #D4AF37 45%, #8A6914 82%, #4A3608 100%)',
                  boxShadow:
                    'inset 0 3px 8px rgba(255,255,255,0.55), inset 0 -6px 14px rgba(0,0,0,0.65), 0 16px 35px rgba(0,0,0,0.85)'
                }}
              >
                <div className="w-19 h-19 sm:w-21 sm:h-21 rounded-full bg-[#090A0F] border-2 border-[#F5E1A4] flex items-center justify-center shadow-inner">
                  <LuxuryCrestSVG tierLevel={currentTier.level} size={46} />
                </div>
              </div>

              <span
                className="mt-6 px-6 py-3 rounded-full text-xs sm:text-sm font-bold tracking-wide text-[#050507] shadow-xl flex items-center gap-2 transition-transform group-hover:translate-y-0.5"
                style={{
                  background: 'linear-gradient(135deg, #B88A1E 0%, #D4AF37 50%, #F5E1A4 100%)'
                }}
              >
                <Unlock className="w-4 h-4" />
                <span>Tap Seal to Unveil Your Tribute</span>
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================================
  // STAGE 2: RECIPIENT FULL GALA REVEAL ('unboxed')
  // ==========================================================================
  if (viewMode === 'unboxed') {
    return (
      <div className="min-h-screen w-full bg-[#050507] text-[#FAF6EE] relative overflow-x-hidden flex flex-col justify-between">
        {/* Toast Banner */}
        {toastMsg && (
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#0C0D12]/95 text-[#F5E1A4] border border-[#D4AF37]/50 shadow-2xl text-xs sm:text-sm font-medium flex items-center gap-2 backdrop-blur-md">
            <Check className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Top Gala Bar */}
        <header className="relative z-20 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl border border-[#D4AF37]/35 bg-[#0C0D12] flex items-center justify-center">
              <Crown className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-wider uppercase text-[#FAF6EE]">
                Étoile Privée
              </span>
              <span className="hidden sm:inline text-xs text-[#D4AF37]/80 ml-2">
                • {tribute.serial}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsSymphonyPlaying((p) => !p)}
              className="px-3.5 py-2 rounded-full text-xs font-medium border border-[#D4AF37]/35 bg-[#0C0D12] text-[#F5E1A4] hover:bg-white/5 flex items-center gap-2 transition cursor-pointer"
            >
              {isSymphonyPlaying ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>Symphony On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#FAF6EE]/50" />
                  <span>Unmute Symphony</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadKeepsake}
              className="px-3.5 py-2 rounded-full text-xs font-semibold border border-[#D4AF37]/45 bg-[#D4AF37]/15 text-[#F5E1A4] hover:bg-[#D4AF37]/25 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download 24K Collector’s Keepsake (.PNG)</span>
            </button>
          </div>
        </header>

        {/* Main Celestial Stage & Engraved Tribute Letter */}
        <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex-1 flex flex-col justify-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Interactive Celestial Monument Canvas */}
            <div className="lg:col-span-6 flex flex-col gap-3">
              <div
                ref={stageContainerRef}
                onClick={handleStageClick}
                title="Click anywhere in the night sky to launch golden fireworks"
                className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden border border-[#D4AF37]/35 shadow-2xl cursor-crosshair"
              >
                <canvas ref={stageCanvasRef} className="w-full h-full block" />
              </div>

              <div className="flex items-center justify-between gap-2 px-1">
                <span className="text-[11px] text-[#FAF6EE]/55">
                  Tap anywhere on the night sky for fireworks
                </span>
                <button
                  onClick={() => launchGrandFireworks()}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#D4AF37]/40 bg-[#0C0D12] text-[#F5E1A4] hover:bg-[#D4AF37]/15 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Launch Grand Fireworks</span>
                </button>
              </div>
            </div>

            {/* Engraved Tribute Letter Card */}
            <div className="lg:col-span-6">
              <div
                className="rounded-3xl p-6 sm:p-9 bg-[#0C0D12] border border-[#D4AF37]/35 shadow-2xl relative"
                style={{
                  boxShadow:
                    '0 30px 80px -15px rgba(0, 0, 0, 0.9), 0 0 45px -15px rgba(212, 175, 55, 0.18)'
                }}
              >
                {/* Top Tier & Verification Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-[#D4AF37]/20">
                  <span
                    className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] border"
                    style={{
                      backgroundColor: currentTier.badgeBg,
                      borderColor: currentTier.badgeBorder,
                      color: currentTier.accentHex
                    }}
                  >
                    {currentTier.roman} • {currentTier.name}
                  </span>

                  <span className="text-xs font-semibold text-[#F5E1A4]">
                    {tribute.showAmt
                      ? `Verified ${formatUSD(tribute.amt)} Tribute`
                      : 'Private Bespoke Commission'}
                  </span>
                </div>

                {/* Recipient Name & Nickname */}
                <h2
                  className="text-2xl sm:text-3xl font-bold text-[#FAF6EE]"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  For {tribute.to || 'Elena'}
                </h2>
                {tribute.nick && (
                  <p className="text-sm italic text-[#D4AF37] mt-1">“{tribute.nick}”</p>
                )}

                {/* Literary Tribute Body */}
                <p
                  className="mt-5 text-sm sm:text-base leading-relaxed text-[#FAF6EE]/92 whitespace-pre-line"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {tribute.msg}
                </p>

                {/* Signature & Patron Crest */}
                <div className="mt-7 pt-5 border-t border-[#D4AF37]/20 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.22em] text-[#FAF6EE]/50">
                      With Eternal Devotion,
                    </p>
                    <p
                      className="text-xl italic font-semibold text-[#F5E1A4] mt-0.5"
                      style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                    >
                      {tribute.from || 'Julian'}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right hidden sm:block">
                      <p className="text-[10px] uppercase tracking-wider text-[#D4AF37]">
                        {currentTier.sealTitle}
                      </p>
                      <p className="text-[10px] font-mono text-[#FAF6EE]/50">{tribute.serial}</p>
                    </div>
                    <LuxuryCrestSVG tierLevel={currentTier.level} size={46} />
                  </div>
                </div>
              </div>

              {/* Viral Loop CTA */}
              <div className="mt-4">
                <button
                  onClick={() => {
                    setIsSharedRecipient(false);
                    setViewMode('atelier');
                  }}
                  className="w-full py-3.5 px-6 rounded-2xl font-bold text-sm text-[#050507] shadow-xl flex items-center justify-center gap-2 transition hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                  style={{
                    background: 'linear-gradient(135deg, #B88A1E 0%, #D4AF37 50%, #F5E1A4 100%)'
                  }}
                >
                  <Crown className="w-4 h-4" />
                  <span>Commission Your Own Tribute</span>
                </button>
              </div>
            </div>
          </div>
        </main>

        <footer className="relative z-10 text-center py-3 text-[11px] text-[#FAF6EE]/40">
          Étoile Privée • Bespoke $1,000+ Christmas Monuments of Devotion
        </footer>
      </div>
    );
  }

  // ==========================================================================
  // ATELIER WORKSPACE ('atelier' - CLEAN TWO-COLUMN BESPOKE STUDIO)
  // ==========================================================================
  return (
    <div className="min-h-screen w-full bg-[#050507] text-[#FAF6EE] relative overflow-x-hidden">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-full bg-[#0C0D12]/95 text-[#F5E1A4] border border-[#D4AF37]/50 shadow-2xl text-xs sm:text-sm font-medium flex items-center gap-2 backdrop-blur-md">
          <Check className="w-4 h-4 text-[#10B981] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ====================================================================
          COMPACT TOP ATELIER HEADER
         ==================================================================== */}
      <header className="sticky top-0 z-30 w-full bg-[#050507]/88 border-b border-[#D4AF37]/25 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          {/* Brand Maison Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl border border-[#D4AF37]/40 bg-[#0C0D12] flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div className="truncate flex items-center gap-2.5">
              <span className="font-bold text-sm sm:text-base tracking-wider uppercase text-[#FAF6EE]">
                Étoile Privée
              </span>
              <span className="hidden md:inline-block text-[10px] font-semibold uppercase tracking-[0.22em] px-2.5 py-0.5 rounded-full border border-[#D4AF37]/30 bg-[#0C0D12] text-[#F5E1A4]">
                Bespoke Monuments of Devotion
              </span>
            </div>
          </div>

          {/* Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setIsSymphonyPlaying((p) => !p)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border flex items-center gap-1.5 transition cursor-pointer ${
                isSymphonyPlaying
                  ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#10B981]'
                  : 'border-[#D4AF37]/30 bg-[#0C0D12] text-[#F5E1A4] hover:bg-white/5'
              }`}
            >
              {isSymphonyPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">
                {isSymphonyPlaying ? 'Pause Symphony' : 'Play Symphony'}
              </span>
            </button>

            <button
              onClick={() => {
                setIsSymphonyPlaying(false);
                setViewMode('vault');
              }}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#D4AF37]/50 bg-[#D4AF37]/15 text-[#F5E1A4] hover:bg-[#D4AF37]/25 flex items-center gap-1.5 transition cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Preview Recipient Gala Unboxing</span>
            </button>
          </div>
        </div>
      </header>

      {/* ====================================================================
          TWO-COLUMN ATELIER LAYOUT (LEFT: LIVE STAGE | RIGHT: 3-ACT CONSOLE)
         ==================================================================== */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-5 lg:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ================================================================
              LEFT / CENTER: TIER-SCALED CELESTIAL STAGE & TRIBUTE PLAQUE
             ================================================================ */}
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div
              className="rounded-3xl p-4 sm:p-6 bg-[#0C0D12] border border-[#D4AF37]/30 shadow-2xl"
              style={{
                boxShadow:
                  '0 30px 80px -20px rgba(0,0,0,0.9), 0 0 50px -18px rgba(212,175,55,0.16)'
              }}
            >
              {/* Stage Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <span
                    className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] border"
                    style={{
                      backgroundColor: currentTier.badgeBg,
                      borderColor: currentTier.badgeBorder,
                      color: currentTier.accentHex
                    }}
                  >
                    {currentTier.roman} • {currentTier.name}
                  </span>
                  <span className="text-xs font-semibold text-[#F5E1A4]">
                    {formatUSD(tribute.amt)}
                  </span>
                </div>

                <button
                  onClick={() => launchGrandFireworks()}
                  className="px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#D4AF37]/40 bg-white/5 hover:bg-[#D4AF37]/15 text-[#F5E1A4] flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Launch Grand Fireworks</span>
                </button>
              </div>

              {/* High-DPI 60fps Interactive Stage Canvas */}
              <div
                ref={stageContainerRef}
                onClick={handleStageClick}
                title="Click anywhere on the night sky to launch multi-ring golden fireworks"
                className="relative w-full aspect-[16/11] rounded-2xl overflow-hidden border border-[#D4AF37]/30 cursor-crosshair select-none"
              >
                <canvas ref={stageCanvasRef} className="w-full h-full block" />
              </div>

              {/* Active Tier Spectacle & Symphony Summary Strip */}
              <div className="mt-3 px-3.5 py-2.5 rounded-xl bg-black/45 border border-[#D4AF37]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px]">
                <span className="text-[#F5E1A4] flex items-center gap-1.5">
                  <Diamond className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <span>{currentTier.visualLabel}</span>
                </span>
                <span className="text-[#FAF6EE]/60 flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                  <span>{currentTier.audioLabel}</span>
                </span>
              </div>

              {/* Live Engraved Tribute Plaque Preview */}
              <div className="mt-4 rounded-2xl p-5 sm:p-6 bg-[#07080B] border border-[#D4AF37]/25">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D4AF37]">
                    Engraved Monument Plaque • {tribute.serial}
                  </span>
                  <span className="text-[11px] font-medium text-[#F5E1A4]">
                    {tribute.showAmt
                      ? `Verified ${formatUSD(tribute.amt)} Tribute`
                      : 'Private Bespoke Commission'}
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-3 flex-wrap mb-2.5">
                  <h2
                    className="text-xl sm:text-2xl font-bold text-[#FAF6EE]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    For {tribute.to || 'Elena'}
                  </h2>
                  {tribute.nick && (
                    <span className="text-xs italic text-[#D4AF37]">“{tribute.nick}”</span>
                  )}
                </div>

                <p
                  className="text-sm leading-relaxed text-[#FAF6EE]/90 whitespace-pre-line mb-4"
                  style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                >
                  {tribute.msg}
                </p>

                <div className="pt-3.5 border-t border-[#D4AF37]/20 flex items-center justify-between gap-3">
                  <p
                    className="text-base italic font-semibold text-[#F5E1A4]"
                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                  >
                    Devotedly, {tribute.from || 'Julian'}
                  </p>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-widest text-[#D4AF37]">
                      {currentTier.sealTitle}
                    </span>
                    <LuxuryCrestSVG tierLevel={currentTier.level} size={34} />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ================================================================
              RIGHT CONSOLE: ACT 1 INTAKE, ACT 2 $1,000+ MULTIPLIER, ACT 3 MINT
             ================================================================ */}
          <aside className="lg:col-span-5 flex flex-col gap-4">
            {/* ACT 1: DEEP RELATIONSHIP & LITERARY TRIBUTE COMPOSER */}
            <div className="rounded-3xl p-5 bg-[#0C0D12] border border-[#D4AF37]/28">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5E1A4] flex items-center gap-2">
                  <Feather className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Act I • Devotion &amp; Story Intake</span>
                </h3>
              </div>

              {/* 5 Recipient Archetypes */}
              <div className="flex flex-wrap gap-1.5 mb-3.5">
                {ARCHETYPES.map((arch) => {
                  const IconComp = arch.icon;
                  const active = tribute.rel === arch.id;
                  return (
                    <button
                      key={arch.id}
                      type="button"
                      onClick={() => handleArchetypeSelect(arch.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium flex items-center gap-1.5 border transition cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F5E1A4]'
                          : 'border-white/10 bg-black/40 text-[#FAF6EE]/65 hover:text-[#FAF6EE]'
                      }`}
                    >
                      <IconComp className={`w-3 h-3 ${active ? 'text-[#D4AF37]' : ''}`} />
                      <span>{arch.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Names & Nickname */}
              <div className="grid grid-cols-2 gap-2.5 mb-2.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#FAF6EE]/55 mb-1">
                    Recipient Full Name
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={tribute.to}
                    onChange={(e) => setTribute((p) => ({ ...p, to: e.target.value }))}
                    placeholder="e.g. Elena"
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#FAF6EE]/55 mb-1">
                    Private Nickname
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={tribute.nick}
                    onChange={(e) => setTribute((p) => ({ ...p, nick: e.target.value }))}
                    placeholder="e.g. My Safe Harbor"
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#FAF6EE]/55 mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={tribute.from}
                    onChange={(e) => setTribute((p) => ({ ...p, from: e.target.value }))}
                    placeholder="e.g. Julian"
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-[#FAF6EE]/55 mb-1">
                    Unforgettable Memory
                  </label>
                  <input
                    type="text"
                    maxLength={85}
                    value={tribute.memory}
                    onChange={(e) => setTribute((p) => ({ ...p, memory: e.target.value }))}
                    placeholder="e.g. Midnight snow in Lake Como"
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              {/* Bespoke Tribute Letter + Compose Button */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-[#FAF6EE]/55">
                    Bespoke Tribute Letter
                  </label>
                  <button
                    type="button"
                    onClick={handleComposeLiteraryTribute}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[#D4AF37]/45 bg-[#D4AF37]/12 hover:bg-[#D4AF37]/22 text-[#F5E1A4] flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3 text-[#D4AF37]" />
                    <span>Compose Literary Tribute</span>
                  </button>
                </div>
                <textarea
                  rows={3}
                  maxLength={340}
                  value={tribute.msg}
                  onChange={(e) => setTribute((p) => ({ ...p, msg: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs sm:text-sm text-[#FAF6EE] leading-relaxed resize-none focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
            </div>

            {/* ACT 2: UNLIMITED "$1,000+" DEVOTION MULTIPLIER */}
            <div className="rounded-3xl p-5 bg-[#0C0D12] border border-[#D4AF37]/28">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5E1A4] flex items-center gap-2">
                  <Diamond className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Act II • $1,000+ Devotion Scale</span>
                </h3>
                <span
                  className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border"
                  style={{
                    backgroundColor: currentTier.badgeBg,
                    borderColor: currentTier.badgeBorder,
                    color: currentTier.accentHex
                  }}
                >
                  {currentTier.roman} • {currentTier.name}
                </span>
              </div>

              {/* Unlimited Custom Dollar Input + Quick Luxury Chips */}
              <div className="flex items-center gap-2.5 mb-3">
                <div className="relative flex-1">
                  <DollarSign className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={amountInputText}
                    onChange={(e) => handleCustomAmountChange(e.target.value)}
                    onBlur={handleCustomAmountBlur}
                    aria-label="Custom tribute dollar amount ($1,000 minimum)"
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-black/60 border border-[#D4AF37]/45 text-base font-bold text-[#F5E1A4] focus:outline-none focus:border-[#F5E1A4]"
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  {QUICK_AMOUNTS.map((qAmt) => {
                    const isSel = tribute.amt === qAmt;
                    return (
                      <button
                        key={qAmt}
                        type="button"
                        onClick={() => setValidatedAmount(qAmt)}
                        className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                          isSel
                            ? 'border-[#D4AF37] bg-[#D4AF37] text-[#050507]'
                            : 'border-white/12 bg-black/40 text-[#FAF6EE]/80 hover:border-[#D4AF37]/50'
                        }`}
                      >
                        ${qAmt >= 1000 ? `${qAmt / 1000}k` : qAmt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Precision Logarithmic Range Slider ($1,000 to $250,000) */}
              <div className="mb-3">
                <input
                  type="range"
                  min={0}
                  max={1000}
                  value={amountToSlider(tribute.amt)}
                  onChange={(e) => setValidatedAmount(sliderToAmount(Number(e.target.value)))}
                  className="w-full accent-[#D4AF37] cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-[#FAF6EE]/50 mt-1">
                  <span>$1,000 Min</span>
                  <span>$5k Imperial</span>
                  <span>$25k Diamond</span>
                  <span>$100k+ Eternity</span>
                </div>
              </div>

              {/* 4-Tier Visual Escalation Strip */}
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { lvl: 1, label: 'I • Gold', min: 1000 },
                  { lvl: 2, label: 'II • Aurora', min: 5000 },
                  { lvl: 3, label: 'III • Diamond', min: 25000 },
                  { lvl: 4, label: 'IV • Eternity', min: 100000 }
                ].map((t) => {
                  const active = currentTier.level === t.lvl;
                  return (
                    <button
                      key={t.lvl}
                      type="button"
                      onClick={() => setValidatedAmount(t.min)}
                      className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold border text-center transition cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F5E1A4]'
                          : 'border-white/10 bg-black/35 text-[#FAF6EE]/45 hover:text-[#FAF6EE]/75'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ACT 3: PRIVACY TOGGLE & PRIVATE CHECKOUT / MINTING CONSOLE */}
            <div className="rounded-3xl p-5 bg-[#0C0D12] border border-[#D4AF37]/28 flex flex-col gap-3">
              {/* Amount Privacy Toggle */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-black/45 border border-white/10">
                <div className="flex items-center gap-2 min-w-0">
                  {tribute.showAmt ? (
                    <Eye className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-[#FAF6EE]/60 shrink-0" />
                  )}
                  <div className="truncate">
                    <p className="text-xs font-semibold text-[#FAF6EE]">
                      {tribute.showAmt
                        ? `Proudly Display Verified Amount`
                        : `Discreet Private Edition`}
                    </p>
                    <p className="text-[10px] text-[#FAF6EE]/50 truncate">
                      {tribute.showAmt
                        ? `Shows "Verified ${formatUSD(tribute.amt)} Tribute"`
                        : `Shows "Private Bespoke Commission"`}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setTribute((p) => ({ ...p, showAmt: !p.showAmt }))}
                  className="px-3 py-1.5 rounded-xl text-[11px] font-semibold border border-[#D4AF37]/40 bg-[#D4AF37]/12 text-[#F5E1A4] hover:bg-[#D4AF37]/22 shrink-0 transition cursor-pointer"
                >
                  {tribute.showAmt ? 'Make Discreet' : 'Display Amount'}
                </button>
              </div>

              {/* Primary CTA: Proceed to Private Checkout */}
              <button
                type="button"
                onClick={() => setIsCheckoutOpen(true)}
                className="w-full py-3.5 px-5 rounded-2xl font-bold text-sm text-[#050507] shadow-xl flex items-center justify-center gap-2 transition hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #B88A1E 0%, #D4AF37 50%, #F5E1A4 100%)'
                }}
              >
                <CreditCard className="w-4 h-4" />
                <span>Proceed to Private Checkout ({formatUSD(tribute.amt)})</span>
                <ChevronRight className="w-4 h-4" />
              </button>

              {/* Quick Direct Share & Keepsake Row */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleCopyVipLink}
                  className="py-2.5 px-3 rounded-xl text-xs font-semibold border border-[#D4AF37]/35 bg-white/5 hover:bg-white/10 text-[#F5E1A4] flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Copy VIP Link</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadKeepsake}
                  className="py-2.5 px-3 rounded-xl text-xs font-semibold border border-white/15 bg-white/5 hover:bg-white/10 text-[#FAF6EE] flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>24K Keepsake (.PNG)</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      {/* ====================================================================
          ACT 3 MODAL: PRIVATE CHECKOUT SIMULATOR & VIP LINK MINTING VAULT
         ==================================================================== */}
      {isCheckoutOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#0C0D12] border border-[#D4AF37]/45 p-6 sm:p-7 shadow-2xl my-auto">
            {/* Close Modal Button */}
            <button
              onClick={() => setIsCheckoutOpen(false)}
              aria-label="Close Private Checkout"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 border border-white/15 flex items-center justify-center text-[#FAF6EE]/70 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.22em] text-[#D4AF37] mb-1">
              <Lock className="w-3.5 h-3.5" />
              <span>Étoile Privée • Private Concierge Settlement</span>
            </div>
            <h3
              className="text-xl sm:text-2xl font-bold text-[#FAF6EE] mb-4"
              style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
            >
              {isMinted ? 'VIP Monument Minted & Sealed' : 'Confirm Bespoke Commission'}
            </h3>

            {/* Embossed Obsidian & 24K Gold Private Card */}
            <div
              className="rounded-2xl p-5 border border-[#D4AF37]/55 mb-4 relative overflow-hidden"
              style={{
                background:
                  'linear-gradient(135deg, #07080B 0%, #141620 50%, #090A0F 100%)',
                boxShadow: '0 20px 45px -12px rgba(0,0,0,0.85)'
              }}
            >
              <div className="flex items-center justify-between mb-5">
                <span className="text-xs font-bold tracking-[0.25em] uppercase text-[#F5E1A4]">
                  ÉTOILE PRIVÉE
                </span>
                <LuxuryCrestSVG tierLevel={currentTier.level} size={34} />
              </div>

              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-mono tracking-widest text-[#D4AF37]/80">
                    {tribute.serial}
                  </p>
                  <p className="text-sm font-semibold text-[#FAF6EE] mt-1">
                    {(tribute.from || 'JULIAN').toUpperCase()} → {(tribute.to || 'ELENA').toUpperCase()}
                  </p>
                  <p className="text-[11px] text-[#FAF6EE]/60 mt-0.5">
                    {currentTier.roman} • {currentTier.name}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] uppercase tracking-wider text-[#FAF6EE]/50">
                    Tribute Value
                  </p>
                  <p className="text-xl font-bold text-[#F5E1A4]">{formatUSD(tribute.amt)}</p>
                </div>
              </div>
            </div>

            {/* Itemized Tier Privileges */}
            <div className="rounded-2xl p-4 bg-black/45 border border-white/10 mb-5">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#D4AF37] mb-2">
                Included {currentTier.name} Privileges
              </p>
              <ul className="space-y-1.5">
                {currentTier.privileges.map((priv, idx) => (
                  <li key={idx} className="text-xs text-[#FAF6EE]/85 flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0 mt-0.5" />
                    <span>{priv}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Action Area: Simulate Payment OR Minted Share Controls */}
            {!isMinted ? (
              <button
                type="button"
                onClick={handleSimulateMint}
                disabled={isMinting}
                className="w-full py-3.5 px-5 rounded-2xl font-bold text-sm text-[#050507] shadow-xl flex items-center justify-center gap-2 transition hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #B88A1E 0%, #D4AF37 50%, #F5E1A4 100%)'
                }}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isMinting
                    ? 'Sealing 24K Gold Vault & Minting Link...'
                    : 'Simulate Instant Luxury Payment & Mint VIP Link'}
                </span>
              </button>
            ) : (
              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleCopyVipLink}
                  className="w-full py-3.5 px-5 rounded-2xl font-bold text-sm text-[#050507] shadow-xl flex items-center justify-center gap-2 transition hover:scale-[1.01] cursor-pointer"
                  style={{
                    background: 'linear-gradient(135deg, #B88A1E 0%, #D4AF37 50%, #F5E1A4 100%)'
                  }}
                >
                  <Copy className="w-4 h-4" />
                  <span>Copy VIP Link</span>
                </button>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleSendWhatsApp}
                    className="py-2.5 px-2.5 rounded-xl text-xs font-semibold bg-[#10B981]/15 hover:bg-[#10B981]/25 border border-[#10B981]/40 text-[#10B981] flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsCheckoutOpen(false);
                      setIsSymphonyPlaying(false);
                      setViewMode('vault');
                    }}
                    className="py-2.5 px-2.5 rounded-xl text-xs font-semibold bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-[#F5E1A4] flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Unboxing</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadKeepsake}
                    className="py-2.5 px-2.5 rounded-xl text-xs font-semibold bg-white/8 hover:bg-white/14 border border-white/15 text-[#FAF6EE] flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>24K PNG</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}