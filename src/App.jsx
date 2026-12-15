import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Crown,
  Sparkles,
  Gem,
  ShieldCheck,
  Lock,
  Unlock,
  Copy,
  Check,
  Download,
  Volume2,
  VolumeX,
  Play,
  Pause,
  Gift,
  Wand2,
  Eye,
  EyeOff,
  CreditCard,
  Flame,
  X,
  Share2,
  Feather,
  DollarSign,
  AlertTriangle,
  Loader2,
  FileText,
  Star,
  Compass,
  Award,
  Calendar,
  Mail,
} from 'lucide-react';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const MIN_USD = 1000;
const MAX_USD = 5500;

const ARCHETYPES = [
  { id: 'Lover / Soulmate', label: 'Lover / Soulmate', subtitle: 'Eternal romantic devotion' },
  { id: 'Crush (Bold Confession)', label: 'Crush (Bold Confession)', subtitle: 'High-stakes revelation' },
  { id: 'Family / Parents', label: 'Family / Parents', subtitle: 'Gratitude & family honor' },
  { id: 'Ride-or-Die Best Friend', label: 'Ride-or-Die Best Friend', subtitle: 'Unbreakable loyalty' },
  { id: 'VIP / Mentor', label: 'VIP / Mentor', subtitle: 'Milestone tribute' },
];

const STAR_DEDICATIONS = [
  'Lyra • Vega Zenith',
  'Orion • Alnilam Crown',
  'Cygnus • Northern Cross',
  'Cassiopeia • Royal Arch',
  'Ursa Minor • Polaris North',
];

const POETIC_TRIBUTES = {
  'Lover / Soulmate': [
    'In a world crowded with fleeting promises and passing seasons, I wanted this Christmas to hold an unbreakable monument to what you mean to me. Loving you has transformed quiet winter evenings into the finest chapters of my life—you are my sanctuary, my compass, and the single greatest fortune I will ever know.',
    'Every December light across the night sky is a quiet reminder of the warmth, grace, and certainty you bring into my world without ever asking for anything in return. Consider this bespoke celestial monument a permanent vow: wherever time and distance take us, my heart belongs wholly and fiercely to you.',
    'Some people spend an entire lifetime searching for a place that feels like home; I found mine the very second you walked into my life. Merry Christmas to the soul who turns ordinary days into gold and makes every tomorrow worth waiting for.',
  ],
  'Crush (Bold Confession)': [
    'I am done keeping quiet about how extraordinary you are. This Christmas, instead of an ordinary message that disappears in seconds, I commissioned a permanent monument to leave zero doubt: you have captivated my mind, elevated my days, and become my favorite thought.',
    'A casual holiday wish felt far too small for the way the room changes the moment you walk in. Consider this encrypted Christmas tribute my boldest confession—you stand apart from everyone else I have ever known, and I wanted you to have proof of how deeply I admire you.',
    'If courage has a season, let it be this winter. While others send ordinary greetings, I wanted to carve your name into something unmistakable and lasting—so you know, without hesitation, just how rare and unforgettable you truly are to me.',
  ],
  'Family / Parents': [
    'Everything I have built and everything I aspire to become stands on the quiet sacrifices, strength, and unconditional devotion you have given me year after year. Merry Christmas—may this permanent monument honor the dignity and grace with which you hold our family together.',
    'No ordinary gift could ever repay the shelter, patience, and unwavering belief you have poured into my journey. This Christmas, I wanted to mint an enduring token of gratitude for the people who gave me both my roots and the courage to reach the stars.',
    'Through every season and every storm, your love has remained my unshakable anchor. Wishing you a radiant Christmas filled with the same peace, pride, and warmth you have selflessly given to all of us every single day.',
  ],
  'Ride-or-Die Best Friend': [
    'Through chaos, late-night breakthroughs, and victories nobody else saw coming, you have stood beside me without flinching once. Merry Christmas to the one friend whose loyalty is rarer and worth infinitely more than gold.',
    'True loyalty is rare enough to deserve its own monument. Thank you for showing up when it mattered, speaking the truth when it was hard, and turning the toughest chapters into legendary memories—here is to conquering many more years together.',
    'Some bonds are chosen family in the truest sense of the word. This bespoke Christmas tribute is dedicated to the person who backed my dreams from day one—may your year ahead be as extraordinary as your loyalty.',
  ],
  'VIP / Mentor': [
    'Rarely do we cross paths with someone whose vision, integrity, and generosity permanently elevate everyone fortunate enough to learn from them. Merry Christmas—this bespoke monument honors the lasting impact of your guidance and leadership.',
    'True excellence leaves a signature long after the season passes. Thank you for setting a standard that inspires courage, clarity, and resilience—wishing you a distinguished Christmas and a year of remarkable milestones ahead.',
    'In recognition of wisdom shared without hesitation and leadership that builds others up, please accept this cryptographically minted Christmas monument with deepest respect and enduring gratitude.',
  ],
};

function EtoileBrandLogo({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Étoile Privée Brand Crest"
    >
      <defs>
        <radialGradient id="epBgGlow" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#241C0C" />
          <stop offset="68%" stopColor="#0A0B10" />
          <stop offset="100%" stopColor="#050507" />
        </radialGradient>
        <linearGradient id="epGoldLeaf" x1="15%" y1="10%" x2="88%" y2="90%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="32%" stopColor="#FDE68A" />
          <stop offset="68%" stop-color="#D4AF37" />
          <stop offset="100%" stopColor="#926F14" />
        </linearGradient>
      </defs>
      <rect x="8" y="8" width="240" height="240" rx="58" fill="url(#epBgGlow)" stroke="url(#epGoldLeaf)" strokeWidth="5" />
      <circle cx="128" cy="134" r="84" stroke="url(#epGoldLeaf)" strokeWidth="2.2" strokeOpacity="0.45" />
      <circle cx="128" cy="134" r="66" stroke="url(#epGoldLeaf)" strokeWidth="1.5" strokeDasharray="6 6" strokeOpacity="0.6" />
      <path d="M100 66 L110 46 L128 58 L146 46 L156 66 Z" fill="url(#epGoldLeaf)" />
      <circle cx="110" cy="40" r="3.5" fill="#FFFBEB" />
      <circle cx="128" cy="35" r="4.5" fill="#FFFBEB" />
      <circle cx="146" cy="40" r="3.5" fill="#FFFBEB" />
      <path d="M128 72 L137 125 L190 134 L137 143 L128 196 L119 143 L66 134 L119 125 Z" fill="url(#epGoldLeaf)" />
      <path
        d="M128 102 L141 121 L160 134 L141 147 L128 166 L115 147 L96 134 L115 121 Z"
        fill="#090A0F"
        stroke="url(#epGoldLeaf)"
        strokeWidth="3"
      />
      <circle cx="128" cy="134" r="6" fill="#FFFBEB" />
    </svg>
  );
}

function clampUsd(val) {
  const num = Math.floor(Number(val) || MIN_USD);
  return Math.min(MAX_USD, Math.max(MIN_USD, num));
}

function getTierConfig(amountUsd) {
  const amt = Math.max(MIN_USD, Number(amountUsd) || MIN_USD);
  if (amt >= 5000) {
    return {
      tier: 4,
      code: 'TIER IV • ETERNITY BESPOKE',
      name: 'Eternity Bespoke',
      accent: '#FDE68A',
      badgeBg: 'rgba(253, 230, 138, 0.14)',
      borderColor: 'rgba(253, 230, 138, 0.55)',
      sealLabel: 'One-of-One Eternity Patron Seal',
      visualDesc: 'Initials Star Constellation + Golden Meteor Shower + Full Spatial Symphony',
    };
  }
  if (amt >= 3500) {
    return {
      tier: 3,
      code: 'TIER III • CELESTIAL DIAMOND',
      name: 'Celestial Diamond',
      accent: '#38BDF8',
      badgeBg: 'rgba(56, 189, 248, 0.14)',
      borderColor: 'rgba(56, 189, 248, 0.5)',
      sealLabel: 'Platinum & Diamond Crown Crest',
      visualDesc: 'Prismatic Diamond Rays + Golden Fireworks + Grand Piano & Strings',
    };
  }
  if (amt >= 2000) {
    return {
      tier: 2,
      code: 'TIER II • IMPERIAL AURORA',
      name: 'Imperial Aurora',
      accent: '#10B981',
      badgeBg: 'rgba(16, 185, 129, 0.14)',
      borderColor: 'rgba(16, 185, 129, 0.45)',
      sealLabel: 'Emerald & Champagne Crest',
      visualDesc: 'Northern Lights Ribbons + 260 Stardust Particles + Celesta & String Pad',
    };
  }
  return {
    tier: 1,
    code: 'TIER I • SOVEREIGN GOLD',
    name: 'Sovereign Gold',
    accent: '#D4AF37',
    badgeBg: 'rgba(212, 175, 55, 0.14)',
    borderColor: 'rgba(212, 175, 55, 0.45)',
    sealLabel: 'Embossed 24K Gold Wax Seal',
    visualDesc: '24K Gold Snowfall + Candlelight Bokeh + Solo Celesta Chimes',
  };
}

function formatUsd(val) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.max(MIN_USD, Number(val) || MIN_USD));
}

function getInitials(recipient, sender) {
  const r = (recipient || 'E').trim().charAt(0).toUpperCase() || 'E';
  const s = (sender || 'J').trim().charAt(0).toUpperCase() || 'J';
  return `${r} ✦ ${s}`;
}

function CelestialStageCanvas({ tier, recipientName, senderName, burstTrigger, onCanvasTap }) {
  const canvasRef = useRef(null);
  const fireworksRef = useRef([]);
  const particlesRef = useRef([]);
  const meteorsRef = useRef([]);

  const spawnFirework = useCallback(
    (x, y, width, height) => {
      const cx = x ?? width * (0.25 + Math.random() * 0.5);
      const cy = y ?? height * (0.18 + Math.random() * 0.35);
      const palette =
        tier >= 4
          ? ['#FDE68A', '#D4AF37', '#38BDF8', '#FFFBEB']
          : tier === 3
          ? ['#38BDF8', '#D4AF37', '#F43F5E', '#FAF6EE']
          : ['#D4AF37', '#FDE68A', '#10B981'];
      const count = tier >= 4 ? 54 : 38;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
        const speed = 1.4 + Math.random() * 3.4;
        fireworksRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.014 + Math.random() * 0.012,
          color: palette[i % palette.length],
          size: 1.8 + Math.random() * 1.8,
        });
      }
    },
    [tier]
  );

  useEffect(() => {
    if (burstTrigger > 0 && canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      spawnFirework(rect.width * 0.35, rect.height * 0.3, rect.width, rect.height);
      setTimeout(() => {
        spawnFirework(rect.width * 0.65, rect.height * 0.28, rect.width, rect.height);
      }, 180);
    }
  }, [burstTrigger, spawnFirework]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let frame = 0;

    const particleCount = tier === 1 ? 95 : tier === 2 ? 175 : tier === 3 ? 240 : 310;
    particlesRef.current = Array.from({ length: particleCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.2,
      vy: 0.0005 + Math.random() * 0.0014,
      vx: (Math.random() - 0.5) * 0.0006,
      phase: Math.random() * Math.PI * 2,
      gold: Math.random() > 0.25,
    }));

    const render = () => {
      frame++;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      const w = rect.width;
      const h = rect.height;

      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.25, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
      if (tier >= 4) {
        bgGrad.addColorStop(0, '#18140C');
        bgGrad.addColorStop(0.55, '#090A10');
        bgGrad.addColorStop(1, '#040406');
      } else if (tier === 3) {
        bgGrad.addColorStop(0, '#0C1926');
        bgGrad.addColorStop(0.6, '#07090F');
        bgGrad.addColorStop(1, '#040406');
      } else if (tier === 2) {
        bgGrad.addColorStop(0, '#091E18');
        bgGrad.addColorStop(0.6, '#07090E');
        bgGrad.addColorStop(1, '#040406');
      } else {
        bgGrad.addColorStop(0, '#171209');
        bgGrad.addColorStop(0.6, '#08080C');
        bgGrad.addColorStop(1, '#040406');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      if (tier >= 2) {
        for (let band = 0; band < 3; band++) {
          ctx.beginPath();
          const baseY = h * (0.2 + band * 0.08);
          ctx.moveTo(0, baseY);
          for (let x = 0; x <= w; x += 24) {
            const wave =
              Math.sin(x * 0.008 + frame * 0.015 + band) * 24 +
              Math.cos(x * 0.015 - frame * 0.01) * 12;
            ctx.lineTo(x, baseY + wave);
          }
          ctx.lineTo(w, baseY + 75);
          ctx.lineTo(0, baseY + 75);
          ctx.closePath();
          const auroraGrad = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 75);
          if (tier >= 4) {
            auroraGrad.addColorStop(0, 'rgba(253, 230, 138, 0.14)');
            auroraGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
            auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          } else if (tier === 3) {
            auroraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
            auroraGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.08)');
            auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          } else {
            auroraGrad.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
            auroraGrad.addColorStop(0.5, 'rgba(212, 175, 55, 0.07)');
            auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          }
          ctx.fillStyle = auroraGrad;
          ctx.fill();
        }
      }

      if (tier >= 3) {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.24);
        const rayCount = tier >= 4 ? 12 : 8;
        for (let i = 0; i < rayCount; i++) {
          const angle = (Math.PI * 2 * i) / rayCount + frame * 0.0025;
          ctx.save();
          ctx.rotate(angle);
          const rayGrad = ctx.createLinearGradient(0, 0, 0, h * 0.55);
          rayGrad.addColorStop(0, tier >= 4 ? 'rgba(253,230,138,0.12)' : 'rgba(56,189,248,0.11)');
          rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(-8, 0);
          ctx.lineTo(8, 0);
          ctx.lineTo(36, h * 0.55);
          ctx.lineTo(-36, h * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      if (tier >= 4) {
        const emblem = getInitials(recipientName, senderName);
        ctx.save();
        const pulse = 0.78 + Math.sin(frame * 0.04) * 0.22;
        ctx.font = '600 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(253, 230, 138, 0.85)';
        ctx.shadowBlur = 22 * pulse;
        ctx.fillStyle = `rgba(254, 243, 199, ${0.85 * pulse})`;
        ctx.fillText(emblem, w * 0.5, h * 0.22);

        ctx.font = '500 10px system-ui, sans-serif';
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(212, 175, 55, 0.75)';
        ctx.fillText('ETERNITY CONSTELLATION MONOGRAM', w * 0.5, h * 0.22 + 20);
        ctx.restore();

        if (Math.random() < 0.045) {
          meteorsRef.current.push({
            x: Math.random() * w * 0.8,
            y: Math.random() * h * 0.25,
            vx: 5.5 + Math.random() * 3,
            vy: 2.8 + Math.random() * 1.8,
            life: 1,
          });
        }
      }

      if (tier >= 3 && frame % (tier >= 4 ? 95 : 140) === 0) {
        spawnFirework(undefined, undefined, w, h);
      }

      meteorsRef.current = meteorsRef.current.filter((m) => m.life > 0.02);
      meteorsRef.current.forEach((m) => {
        m.x += m.vx;
        m.y += m.vy;
        m.life *= 0.94;
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 10, m.y - m.vy * 10);
        grad.addColorStop(0, `rgba(253, 230, 138, ${m.life})`);
        grad.addColorStop(1, 'rgba(253, 230, 138, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * 10, m.y - m.vy * 10);
        ctx.stroke();
      });

      particlesRef.current.forEach((p) => {
        p.y += p.vy;
        p.x += p.vx + Math.sin(frame * 0.015 + p.phase) * 0.0003;
        if (p.y > 1) {
          p.y = -0.02;
          p.x = Math.random();
        }
        if (p.x > 1) p.x = 0;
        if (p.x < 0) p.x = 1;

        const px = p.x * w;
        const py = p.y * h;
        const twinkle = 0.45 + Math.sin(frame * 0.05 + p.phase) * 0.45;
        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.gold
          ? `rgba(212, 175, 55, ${twinkle})`
          : `rgba(250, 246, 238, ${twinkle * 0.85})`;
        ctx.fill();
      });

      fireworksRef.current = fireworksRef.current.filter((fw) => fw.alpha > 0.02);
      fireworksRef.current.forEach((fw) => {
        fw.x += fw.vx;
        fw.y += fw.vy;
        fw.vy += 0.035;
        fw.vx *= 0.985;
        fw.alpha -= fw.decay;
        ctx.save();
        ctx.globalAlpha = Math.max(0, fw.alpha);
        ctx.fillStyle = fw.color;
        ctx.shadowColor = fw.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(fw.x, fw.y, fw.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [tier, recipientName, senderName, spawnFirework]);

  const handleClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    spawnFirework(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
    if (onCanvasTap) onCanvasTap();
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      title="Click anywhere on the night sky to launch golden fireworks"
      className="absolute inset-0 w-full h-full cursor-pointer"
    />
  );
}

export default function App() {
  const tributeToken = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tribute')?.trim() || '';
  }, []);

  const [verifying, setVerifying] = useState(Boolean(tributeToken));
  const [verifiedTribute, setVerifiedTribute] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [vaultOpened, setVaultOpened] = useState(false);

  const [relationship, setRelationship] = useState('Lover / Soulmate');
  const [recipientName, setRecipientName] = useState('Elena');
  const [nickname, setNickname] = useState('My Safe Harbor');
  const [senderName, setSenderName] = useState('Julian');
  const [dedicationDate, setDedicationDate] = useState('December 25, 2026');
  const [starAlignment, setStarAlignment] = useState(STAR_DEDICATIONS[0]);
  const [memoryNote, setMemoryNote] = useState('Walking under the December lights when time stood still');
  const [message, setMessage] = useState(POETIC_TRIBUTES['Lover / Soulmate'][0]);
  const [tributeIdx, setTributeIdx] = useState(0);
  const [amountUsd, setAmountUsd] = useState(2000);
  const [testOneRupee, setTestOneRupee] = useState(false);
  const [showAmount, setShowAmount] = useState(true);

  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [previewUnboxingOpen, setPreviewUnboxingOpen] = useState(false);
  const [previewSealBroken, setPreviewSealBroken] = useState(false);

  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [settledData, setSettledData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [activePolicyModal, setActivePolicyModal] = useState(null);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioCtxRef = useRef(null);
  const audioTimerRef = useRef(null);

  const activeData = verifiedTribute || {
    recipient_name: recipientName,
    sender_name: senderName,
    relationship,
    nickname,
    memory_note: memoryNote,
    message,
    amount_usd: amountUsd,
    show_amount: showAmount,
    serial_id: 'LOCKED-UNPAID',
  };

  const tierInfo = useMemo(() => getTierConfig(activeData.amount_usd), [activeData.amount_usd]);

  useEffect(() => {
    if (!tributeToken) return;
    let cancelled = false;
    setVerifying(true);
    setVerifyError('');

    fetch(`${API_URL}/api/tributes/${encodeURIComponent(tributeToken)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.verified) {
          throw new Error(data.detail || 'This tribute has not been verified or settled via Razorpay.');
        }
        if (!cancelled) {
          setVerifiedTribute(data);
          setVerifying(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setVerifyError(err.message || 'Unverified or unpaid tribute.');
          setVerifying(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [tributeToken]);

  useEffect(() => {
    return () => {
      if (audioTimerRef.current) clearInterval(audioTimerRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  const startSymphony = useCallback((tierLevel = 1) => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      if (audioTimerRef.current) clearInterval(audioTimerRef.current);

      const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25, 587.33, 493.88];
      let step = 0;

      const playStep = () => {
        if (!audioCtxRef.current) return;
        const now = ctx.currentTime;
        const freq = notes[step % notes.length];

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.07, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.45);

        if (tierLevel >= 2 && step % 2 === 0) {
          const pad = ctx.createOscillator();
          const padGain = ctx.createGain();
          pad.type = 'triangle';
          pad.frequency.setValueAtTime(freq * 0.5, now);
          padGain.gain.setValueAtTime(0.001, now);
          padGain.gain.exponentialRampToValueAtTime(0.035, now + 0.25);
          padGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);
          pad.connect(padGain);
          padGain.connect(ctx.destination);
          pad.start(now);
          pad.stop(now + 2.25);
        }

        if (tierLevel >= 3 && step % 3 === 0) {
          const chime = ctx.createOscillator();
          const chimeGain = ctx.createGain();
          chime.type = 'sine';
          chime.frequency.setValueAtTime(freq * 2, now + 0.12);
          chimeGain.gain.setValueAtTime(0.001, now + 0.12);
          chimeGain.gain.exponentialRampToValueAtTime(0.025, now + 0.16);
          chimeGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.1);
          chime.connect(chimeGain);
          chimeGain.connect(ctx.destination);
          chime.start(now + 0.12);
          chime.stop(now + 1.15);
        }

        step++;
      };

      playStep();
      audioTimerRef.current = setInterval(playStep, 780);
      setIsPlayingAudio(true);
    } catch {
      // Audio blocked or unsupported
    }
  }, []);

  const stopSymphony = useCallback(() => {
    if (audioTimerRef.current) {
      clearInterval(audioTimerRef.current);
      audioTimerRef.current = null;
    }
    setIsPlayingAudio(false);
  }, []);

  const toggleSymphony = () => {
    if (isPlayingAudio) {
      stopSymphony();
    } else {
      startSymphony(tierInfo.tier);
    }
  };

  const handleComposePoetic = () => {
    const list = POETIC_TRIBUTES[relationship] || POETIC_TRIBUTES['Lover / Soulmate'];
    const nextIdx = (tributeIdx + 1) % list.length;
    setTributeIdx(nextIdx);
    const baseText = list[nextIdx];
    const cleanNick = nickname.trim();
    const cleanMem = memoryNote.trim();
    const prefix = cleanNick ? `${cleanNick} — ` : '';
    const suffix = cleanMem
      ? ` Forever etched in my memory is ${cleanMem.charAt(0).toLowerCase() + cleanMem.slice(1)}.`
      : '';
    setMessage(`${prefix}${baseText}${suffix}`);
  };

  const handleCardMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rx: (0.5 - y) * 8,
      ry: (x - 0.5) * 8,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
    });
  };

  const handleCardMouseLeave = () => {
    setCardTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const handleRazorpayCheckout = async () => {
    setPaymentError('');
    const enforcedUsd = clampUsd(amountUsd);
    setAmountUsd(enforcedUsd);

    if (!recipientName.trim() || !senderName.trim() || message.trim().length < 5) {
      setPaymentError('Please enter Recipient Name, Your Name, and a Tribute Message before settling.');
      return;
    }

    if (!window.Razorpay) {
      setPaymentError('Razorpay Checkout SDK failed to load. Please check your internet connection and refresh.');
      return;
    }

    const enrichedMemory = [
      memoryNote.trim(),
      dedicationDate.trim() ? `Date: ${dedicationDate.trim()}` : '',
      starAlignment.trim() ? `Star: ${starAlignment.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' • ');

    setProcessingPayment(true);
    try {
      const orderRes = await fetch(`${API_URL}/api/tributes/create-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_name: recipientName.trim(),
          sender_name: senderName.trim(),
          relationship,
          nickname: nickname.trim(),
          memory_note: enrichedMemory,
          message: message.trim(),
          amount_usd: enforcedUsd,
          show_amount: showAmount,
          test_one_rupee: testOneRupee,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.detail || 'Could not initialize Razorpay order.');
      }

      const options = {
        key: orderData.key_id,
        amount: orderData.amount_subunits,
        currency: orderData.currency,
        name: 'Étoile Privée',
        description: `Bespoke Celestial Monument (${formatUsd(enforcedUsd)})`,
        order_id: orderData.order_id,
        theme: { color: '#D4AF37' },
        prefill: {
          name: senderName.trim(),
        },
        modal: {
          ondismiss: () => {
            setProcessingPayment(false);
          },
        },
        handler: async (rzpResponse) => {
          try {
            const verifyRes = await fetch(`${API_URL}/api/tributes/verify-payment`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                token: orderData.token,
                razorpay_order_id: rzpResponse.razorpay_order_id,
                razorpay_payment_id: rzpResponse.razorpay_payment_id,
                razorpay_signature: rzpResponse.razorpay_signature,
              }),
            });
            const verifyData = await verifyRes.json();
            if (!verifyRes.ok || !verifyData.verified) {
              throw new Error(verifyData.detail || 'Cryptographic payment verification failed.');
            }

            const finalShareUrl = `${window.location.origin}${window.location.pathname}?tribute=${verifyData.token}`;
            setSettledData({
              token: verifyData.token,
              serial_id: verifyData.serial_id,
              share_url: finalShareUrl,
              recipient_name: recipientName.trim(),
              sender_name: senderName.trim(),
              nickname: nickname.trim(),
              dedication_date: dedicationDate.trim(),
              star_alignment: starAlignment.trim(),
              message: message.trim(),
              amount_usd: enforcedUsd,
              show_amount: showAmount,
            });
            setBurstTrigger((n) => n + 1);
          } catch (verifyErr) {
            setPaymentError(verifyErr.message || 'Payment verification failed.');
          } finally {
            setProcessingPayment(false);
          }
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (resp) => {
        setPaymentError(resp?.error?.description || 'Payment failed or declined.');
        setProcessingPayment(false);
      });
      rzp.open();
    } catch (err) {
      setPaymentError(err.message || 'Unable to connect to payment vault server.');
      setProcessingPayment(false);
    }
  };

  const handleDownloadKeepsake = (dataObj) => {
    if (!dataObj || (!dataObj.verified && !dataObj.token)) return;
    const tInfo = getTierConfig(dataObj.amount_usd);

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(540, 360, 60, 540, 675, 950);
    grad.addColorStop(0, '#1B150A');
    grad.addColorStop(0.6, '#08080C');
    grad.addColorStop(1, '#040406');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 992, 1262);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(62, 62, 956, 1226);

    // Draw Bespoke 8-Point Star Crest at Top
    ctx.save();
    ctx.translate(540, 118);
    ctx.fillStyle = '#D4AF37';
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.lineTo(6, -6);
    ctx.lineTo(28, 0);
    ctx.lineTo(6, 6);
    ctx.lineTo(0, 28);
    ctx.lineTo(-6, 6);
    ctx.lineTo(-28, 0);
    ctx.lineTo(-6, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#D4AF37';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ÉTOILE PRIVÉE  •  VERIFIED MONUMENT OF DEVOTION', 540, 178);

    ctx.fillStyle = tInfo.accent;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(`${tInfo.code}  •  SERIAL #${dataObj.serial_id}`, 540, 214);

    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'italic 50px Georgia, serif';
    ctx.fillText(getInitials(dataObj.recipient_name, dataObj.sender_name), 540, 290);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.beginPath();
    ctx.moveTo(260, 326);
    ctx.lineTo(820, 326);
    ctx.stroke();

    ctx.fillStyle = 'rgba(250, 246, 238, 0.65)';
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('COMMISSIONED EXCLUSIVELY FOR', 540, 382);

    ctx.fillStyle = '#FAF6EE';
    ctx.font = '700 60px Georgia, serif';
    ctx.fillText(dataObj.recipient_name, 540, 454);

    if (dataObj.nickname) {
      ctx.fillStyle = '#D4AF37';
      ctx.font = 'italic 25px Georgia, serif';
      ctx.fillText(`“${dataObj.nickname}”`, 540, 502);
    }

    ctx.fillStyle = '#F5EFE2';
    ctx.font = 'italic 28px Georgia, serif';
    const words = (dataObj.message || '').split(' ');
    const lines = [];
    let currentLine = '';
    for (const word of words) {
      const test = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(test).width > 820) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = test;
      }
    }
    if (currentLine) lines.push(currentLine);

    let y = 578;
    lines.slice(0, 10).forEach((line) => {
      ctx.fillText(line, 540, y);
      y += 44;
    });

    if (dataObj.show_amount) {
      ctx.fillStyle = 'rgba(212, 175, 55, 0.14)';
      ctx.fillRect(285, 1065, 510, 56);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(285, 1065, 510, 56);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 21px system-ui, sans-serif';
      ctx.fillText(`VERIFIED ${formatUsd(dataObj.amount_usd)} CHRISTMAS TRIBUTE`, 540, 1100);
    }

    ctx.fillStyle = '#FAF6EE';
    ctx.font = 'italic 32px Georgia, serif';
    ctx.fillText(`Devotedly yours, ${dataObj.sender_name}`, 540, 1185);

    ctx.fillStyle = 'rgba(212, 175, 55, 0.72)';
    ctx.font = '500 15px system-ui, sans-serif';
    ctx.fillText('CRYPTOGRAPHICALLY VERIFIED & MINTED BY ÉTOILE PRIVÉE ATELIER', 540, 1245);

    const link = document.createElement('a');
    link.download = `Etoile-Privee-${dataObj.serial_id || 'Keepsake'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleCopyShareUrl = (url) => {
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  if (tributeToken) {
    if (verifying) {
      return (
        <div className="min-h-screen bg-[#050507] text-[#FAF6EE] flex flex-col items-center justify-center p-6 text-center">
          <EtoileBrandLogo size={64} className="mb-5 animate-pulse" />
          <p className="text-xs tracking-[0.28em] text-[#D4AF37] uppercase mb-2">Étoile Privée Vault</p>
          <h1 className="text-2xl font-serif text-[#FAF6EE]">Verifying Cryptographic Settlement...</h1>
          <p className="text-sm text-[#FAF6EE]/60 mt-2 max-w-md">
            Confirming Razorpay payment signature and serial authenticity before unlocking this monument.
          </p>
        </div>
      );
    }

    if (verifyError || !verifiedTribute) {
      return (
        <div className="min-h-screen bg-[#050507] text-[#FAF6EE] flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full rounded-2xl border border-rose-500/40 bg-[#0C0D12] p-8 shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-rose-400" />
            </div>
            <p className="text-xs tracking-[0.25em] text-rose-400 uppercase mb-1">Access Denied • Unpaid Link</p>
            <h1 className="text-2xl font-serif text-[#FAF6EE] mb-3">Unverified Tribute Locked</h1>
            <p className="text-sm text-[#FAF6EE]/70 leading-relaxed mb-6">
              {verifyError || 'This tribute link has not been settled via Razorpay and cannot be opened or downloaded.'}
            </p>
            <a
              href={window.location.pathname}
              className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl bg-[#D4AF37] text-[#050507] font-semibold text-sm hover:bg-[#E5C158] transition"
            >
              <Crown className="w-4 h-4" />
              Commission a Verified Tribute ($1,000+)
            </a>
          </div>
        </div>
      );
    }

    if (!vaultOpened) {
      return (
        <div className="min-h-screen bg-[#050507] text-[#FAF6EE] relative overflow-hidden flex items-center justify-center p-6">
          <CelestialStageCanvas
            tier={tierInfo.tier}
            recipientName={verifiedTribute.recipient_name}
            senderName={verifiedTribute.sender_name}
            burstTrigger={0}
          />
          <div className="relative z-10 max-w-lg w-full rounded-3xl border border-[#D4AF37]/40 bg-[#0A0B0F]/90 backdrop-blur-xl p-8 md:p-10 text-center shadow-[0_0_80px_rgba(212,175,55,0.18)]">
            <EtoileBrandLogo size={54} className="mx-auto mb-4" />
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#FDE68A] text-[11px] tracking-[0.22em] uppercase mb-5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#D4AF37]" />
              Verified Vault • Serial #{verifiedTribute.serial_id}
            </div>

            <p className="text-xs tracking-[0.25em] text-[#FAF6EE]/60 uppercase mb-2">
              A Bespoke Christmas Monument Devoted Exclusively To
            </p>
            <h1 className="text-4xl md:text-5xl font-serif text-[#FAF6EE] mb-2">
              {verifiedTribute.recipient_name}
            </h1>
            {verifiedTribute.nickname && (
              <p className="text-base italic font-serif text-[#D4AF37] mb-5">
                “{verifiedTribute.nickname}”
              </p>
            )}

            <button
              onClick={() => {
                setVaultOpened(true);
                setBurstTrigger((n) => n + 1);
                startSymphony(tierInfo.tier);
              }}
              className="group relative mx-auto my-5 w-36 h-36 rounded-full bg-gradient-to-br from-[#FDE68A] via-[#D4AF37] to-[#926F14] p-1 shadow-[0_0_50px_rgba(212,175,55,0.45)] hover:scale-105 transition-transform cursor-pointer"
            >
              <div className="w-full h-full rounded-full bg-[#120E07] border-2 border-[#FDE68A]/70 flex flex-col items-center justify-center px-3">
                <Gem className="w-8 h-8 text-[#FDE68A] mb-1.5 group-hover:rotate-12 transition-transform" />
                <span className="text-[10px] font-bold tracking-[0.18em] text-[#FDE68A] uppercase leading-tight">
                  Tap Seal to Unveil
                </span>
              </div>
            </button>

            <p className="text-xs text-[#FAF6EE]/60">
              Commissioned by <span className="text-[#FAF6EE] font-medium">{verifiedTribute.sender_name}</span> •{' '}
              {tierInfo.name}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#050507] text-[#FAF6EE] relative overflow-hidden flex flex-col justify-between p-4 md:p-8">
        <CelestialStageCanvas
          tier={tierInfo.tier}
          recipientName={verifiedTribute.recipient_name}
          senderName={verifiedTribute.sender_name}
          burstTrigger={burstTrigger}
        />

        <div className="relative z-10 max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#0C0D12]/85 border border-[#D4AF37]/40 text-xs text-[#FDE68A]">
            <EtoileBrandLogo size={22} />
            <span>Verified Serial #{verifiedTribute.serial_id}</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setBurstTrigger((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0C0D12]/85 border border-[#D4AF37]/35 text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              Launch Fireworks
            </button>
            <button
              onClick={toggleSymphony}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0C0D12]/85 border border-[#D4AF37]/35 text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer"
            >
              {isPlayingAudio ? (
                <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#FAF6EE]/60" />
              )}
              {isPlayingAudio ? 'Symphony On' : 'Play Symphony'}
            </button>
          </div>
        </div>

        <div className="relative z-10 max-w-2xl w-full mx-auto my-8 rounded-3xl border border-[#D4AF37]/45 bg-[#090A0F]/88 backdrop-blur-xl p-7 md:p-11 text-center shadow-[0_0_90px_rgba(212,175,55,0.2)]">
          <EtoileBrandLogo size={48} className="mx-auto mb-3" />
          <p className="text-[11px] tracking-[0.28em] text-[#D4AF37] uppercase mb-2">{tierInfo.code}</p>
          <h1 className="text-3xl md:text-5xl font-serif text-[#FAF6EE] mb-2">
            Merry Christmas, {verifiedTribute.recipient_name}
          </h1>
          {verifiedTribute.nickname && (
            <p className="text-base italic font-serif text-[#FDE68A] mb-4">“{verifiedTribute.nickname}”</p>
          )}
          {verifiedTribute.memory_note && (
            <p className="text-[11px] tracking-wider uppercase text-[#D4AF37]/80 mb-5">
              {verifiedTribute.memory_note}
            </p>
          )}

          <div className="h-px w-36 bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent mx-auto my-5" />

          <p className="text-lg md:text-xl font-serif italic leading-relaxed text-[#FAF6EE]/95 mb-8">
            “{verifiedTribute.message}”
          </p>

          {verifiedTribute.show_amount && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/12 text-[#FDE68A] text-xs font-semibold tracking-wider uppercase mb-6">
              <Crown className="w-4 h-4 text-[#D4AF37]" />
              Verified {formatUsd(verifiedTribute.amount_usd)} Christmas Tribute
            </div>
          )}

          <p className="text-lg font-serif text-[#FAF6EE]">
            Devotedly yours, <span className="text-[#D4AF37]">{verifiedTribute.sender_name}</span>
          </p>

          <div className="mt-8 pt-6 border-t border-[#D4AF37]/20 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => handleDownloadKeepsake({ ...verifiedTribute, verified: true })}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] text-[#050507] font-semibold text-sm hover:bg-[#E5C158] transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download 24K Collector&apos;s Keepsake (.PNG)
            </button>
            <a
              href={window.location.pathname}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#D4AF37]/40 bg-[#0C0D12] text-[#FAF6EE] text-sm hover:border-[#D4AF37] transition"
            >
              <Gift className="w-4 h-4 text-[#D4AF37]" />
              Commission Your Own Tribute
            </a>
          </div>
        </div>

        <div className="relative z-10 text-center text-[11px] text-[#FAF6EE]/50">
          Étoile Privée • Cryptographically Verified Monument of Devotion
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050507] text-[#FAF6EE] flex flex-col">
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/25 bg-[#050507]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <EtoileBrandLogo size={40} />
            <div>
              <span className="font-serif text-lg tracking-wide text-[#FAF6EE] block leading-none">
                Étoile Privée
              </span>
              <span className="text-[10px] tracking-[0.22em] text-[#D4AF37] uppercase">
                Haute-Couture Digital Monuments
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setPreviewSealBroken(false);
                setPreviewUnboxingOpen(true);
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#FDE68A] text-xs hover:bg-[#D4AF37]/20 transition cursor-pointer"
            >
              <Gem className="w-3.5 h-3.5 text-[#D4AF37]" />
              Preview Recipient Unboxing
            </button>
            <button
              onClick={toggleSymphony}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D4AF37]/35 bg-[#0C0D12] text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer"
            >
              {isPlayingAudio ? (
                <Pause className="w-3.5 h-3.5 text-[#D4AF37]" />
              ) : (
                <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
              )}
              <span className="hidden sm:inline">{isPlayingAudio ? 'Pause Symphony' : 'Preview Symphony'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6">
        <div className="mb-6 rounded-2xl border border-[#D4AF37]/25 bg-gradient-to-r from-[#0C0D12] via-[#13100A] to-[#0C0D12] px-5 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div>
            <p className="text-[10px] tracking-[0.26em] text-[#D4AF37] uppercase font-semibold">
              By Private Commission Only • Cryptographically Minted
            </p>
            <h1 className="text-lg md:text-xl font-serif text-[#FAF6EE] mt-0.5">
              Turn Your Devotion Into an Eternal Celestial Monument Worthy of Remembering Forever
            </h1>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 text-amber-200 text-xs">
            <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
            Share Link &amp; 24K PNG Locked Until Settlement
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div className="relative rounded-3xl border border-[#D4AF37]/35 bg-[#090A0F] overflow-hidden min-h-[580px] md:min-h-[630px] flex flex-col justify-between p-6 md:p-8 shadow-[0_0_70px_rgba(212,175,55,0.12)]">
              <CelestialStageCanvas
                tier={tierInfo.tier}
                recipientName={recipientName}
                senderName={senderName}
                burstTrigger={burstTrigger}
              />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold tracking-wider uppercase border"
                  style={{
                    color: tierInfo.accent,
                    backgroundColor: tierInfo.badgeBg,
                    borderColor: tierInfo.borderColor,
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {tierInfo.code}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewSealBroken(false);
                      setPreviewUnboxingOpen(true);
                    }}
                    className="md:hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0C0D12]/85 border border-[#D4AF37]/40 text-xs text-[#FDE68A] cursor-pointer"
                  >
                    <Gem className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Preview Unboxing
                  </button>
                  <button
                    onClick={() => setBurstTrigger((n) => n + 1)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0C0D12]/80 border border-[#D4AF37]/35 text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer"
                  >
                    <Flame className="w-3.5 h-3.5 text-[#D4AF37]" />
                    Test Fireworks
                  </button>
                </div>
              </div>

              <div
                className="relative z-10 my-auto py-6"
                style={{ perspective: '1000px' }}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
              >
                <div
                  style={{
                    transform: `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
                    backgroundImage: `radial-gradient(circle at ${cardTilt.gx}% ${cardTilt.gy}%, rgba(253, 230, 138, 0.14), transparent 55%)`,
                  }}
                  className="max-w-lg mx-auto rounded-2xl border border-[#D4AF37]/45 bg-[#07080C]/88 backdrop-blur-md p-6 md:p-8 text-center transition-transform duration-150 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
                >
                  <EtoileBrandLogo size={38} className="mx-auto mb-2.5" />
                  <p className="text-[10px] tracking-[0.26em] text-[#D4AF37] uppercase mb-1">
                    {dedicationDate || 'December 25, 2026'} • {starAlignment}
                  </p>
                  <h2 className="text-2xl md:text-4xl font-serif text-[#FAF6EE] mb-1">
                    Merry Christmas, {recipientName || 'Recipient'}
                  </h2>
                  {nickname && (
                    <p className="text-sm italic font-serif text-[#FDE68A] mb-3">“{nickname}”</p>
                  )}

                  <p className="text-sm md:text-base font-serif italic text-[#FAF6EE]/90 leading-relaxed my-4">
                    “{message}”
                  </p>

                  {showAmount ? (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#D4AF37]/45 bg-[#D4AF37]/12 text-[#FDE68A] text-xs font-semibold uppercase tracking-wider mb-4">
                      <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                      {formatUsd(amountUsd)} Christmas Monument
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#FAF6EE]/20 bg-white/5 text-[#FAF6EE]/75 text-xs uppercase tracking-wider mb-4">
                      Private Bespoke Commission
                    </div>
                  )}

                  <p className="text-sm font-serif text-[#FAF6EE]/85">
                    With eternal devotion, <span className="text-[#D4AF37]">{senderName || 'Sender'}</span>
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#D4AF37]/20 text-xs">
                <span className="text-[#FAF6EE]/75">{tierInfo.visualDesc}</span>
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                  <Lock className="w-3.5 h-3.5" />
                  Unlocks After Razorpay Capture
                </span>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 flex flex-col gap-5">
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0D12] p-5 md:p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                  Act I • Devotion &amp; Celestial Provenance
                </span>
                <Feather className="w-4 h-4 text-[#D4AF37]" />
              </div>

              <label className="block text-xs text-[#FAF6EE]/70 mb-2">Who is this tribute for?</label>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {ARCHETYPES.map((arch) => (
                  <button
                    key={arch.id}
                    type="button"
                    onClick={() => setRelationship(arch.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                      relationship === arch.id
                        ? 'bg-[#D4AF37] text-[#050507] border-[#D4AF37] font-semibold'
                        : 'bg-[#07080B] text-[#FAF6EE]/80 border-[#D4AF37]/25 hover:border-[#D4AF37]/60'
                    }`}
                  >
                    {arch.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">Recipient Full Name *</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Elena"
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">Private Nickname</label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="e.g. My Safe Harbor"
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">Your Name *</label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Julian"
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#D4AF37]" />
                    Monument Date
                  </label>
                  <input
                    type="text"
                    value={dedicationDate}
                    onChange={(e) => setDedicationDate(e.target.value)}
                    placeholder="December 25, 2026"
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1 flex items-center gap-1">
                    <Compass className="w-3 h-3 text-[#D4AF37]" />
                    Star Dedication
                  </label>
                  <select
                    value={starAlignment}
                    onChange={(e) => setStarAlignment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  >
                    {STAR_DEDICATIONS.map((s) => (
                      <option key={s} value={s} className="bg-[#07080B]">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">Cherished Memory</label>
                  <input
                    type="text"
                    value={memoryNote}
                    onChange={(e) => setMemoryNote(e.target.value)}
                    placeholder="Why they mean everything..."
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] text-[#FAF6EE]/65">Bespoke Tribute Letter *</label>
                <button
                  type="button"
                  onClick={handleComposePoetic}
                  className="inline-flex items-center gap-1 text-[11px] text-[#D4AF37] hover:text-[#FDE68A] cursor-pointer font-medium"
                >
                  <Wand2 className="w-3 h-3" />
                  Compose Haute-Couture Letter
                </button>
              </div>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37] leading-relaxed"
              />
            </div>

            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0D12] p-5 md:p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                  Act II • Devotion Tier ($1,000 – $5,500)
                </span>
                <span className="text-xs font-semibold text-[#FDE68A]">{tierInfo.name}</span>
              </div>

              <div className="flex items-center gap-3 mb-3">
                <div className="relative flex-1">
                  <DollarSign className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={MIN_USD}
                    max={MAX_USD}
                    step={100}
                    value={amountUsd}
                    onChange={(e) => setAmountUsd(e.target.value)}
                    onBlur={() => setAmountUsd(clampUsd(amountUsd))}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#07080B] border border-[#D4AF37]/45 text-lg font-serif font-bold text-[#FDE68A] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <span className="text-[11px] text-[#FAF6EE]/60 max-w-[135px] leading-tight">
                  Higher tiers unlock richer stage &amp; audio effects.
                </span>
              </div>

              <input
                type="range"
                min={MIN_USD}
                max={MAX_USD}
                step={100}
                value={clampUsd(amountUsd)}
                onChange={(e) => setAmountUsd(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer mb-3"
              />

              <div className="grid grid-cols-5 gap-2">
                {[
                  { val: 1000, label: '$1K' },
                  { val: 2000, label: '$2K' },
                  { val: 3500, label: '$3.5K' },
                  { val: 5000, label: '$5K' },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => {
                      setTestOneRupee(false);
                      setAmountUsd(preset.val);
                    }}
                    className={`py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                      !testOneRupee && Number(amountUsd) === preset.val
                        ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FDE68A] font-semibold'
                        : 'bg-[#07080B] border-[#D4AF37]/20 text-[#FAF6EE]/75 hover:border-[#D4AF37]/50'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setTestOneRupee((v) => !v)}
                  className={`py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                    testOneRupee
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 font-semibold'
                      : 'bg-[#07080B] border-emerald-500/30 text-emerald-300/80 hover:border-emerald-400'
                  }`}
                >
                  Test ₹1
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#0C0D12] p-5 md:p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                  Act III • Cryptographic Settlement
                </span>
                <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              </div>

              <button
                type="button"
                onClick={() => setShowAmount((v) => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-xs text-[#FAF6EE]/85 mb-4 cursor-pointer hover:border-[#D4AF37]/50"
              >
                <span className="flex items-center gap-2">
                  {showAmount ? <Eye className="w-4 h-4 text-[#D4AF37]" /> : <EyeOff className="w-4 h-4 text-[#FAF6EE]/60" />}
                  {showAmount
                    ? `Display Verified Amount ("${formatUsd(clampUsd(amountUsd))} Tribute")`
                    : 'Discreet Private Edition (Hide Dollar Amount)'}
                </span>
                <span className="text-[#D4AF37] font-medium">Switch</span>
              </button>

              {paymentError && (
                <div className="mb-4 p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{paymentError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={processingPayment}
                onClick={handleRazorpayCheckout}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#D4AF37] to-[#B8860B] text-[#050507] font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(212,175,55,0.3)] hover:brightness-105 transition cursor-pointer disabled:opacity-60"
              >
                {processingPayment ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting to Razorpay Vault...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    Settle {testOneRupee ? '₹1 (Live Test)' : formatUsd(clampUsd(amountUsd))} via Razorpay &amp; Unlock Link
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-[#FAF6EE]/55 mt-2.5">
                Shareable recipient link &amp; 24K Keepsake PNG unlock strictly after verified Razorpay capture.
              </p>
            </div>
          </section>
        </div>

        {/* Atelier Deliverables & Tier Provenance Showcase */}
        <section className="mt-12 pt-10 border-t border-[#D4AF37]/20">
          <div className="text-center max-w-2xl mx-auto mb-8">
            <p className="text-[11px] tracking-[0.26em] text-[#D4AF37] uppercase mb-2">
              Why Patrons Commission Étoile Privée
            </p>
            <h2 className="text-2xl md:text-3xl font-serif text-[#FAF6EE]">
              Every Monument Includes Four Bespoke Collector Deliverables
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {[
              {
                icon: ShieldCheck,
                num: '01',
                title: 'Cryptographic Serial Deed',
                desc: 'Minted only upon verified Razorpay signature with a permanent #EP-XXXX serial number and private vault URL.',
              },
              {
                icon: Sparkles,
                num: '02',
                title: 'Interactive Celestial Stage',
                desc: 'Real-time particle night sky, aurora ribbons, interactive fireworks, and monogram constellations tailored to your tier.',
              },
              {
                icon: Volume2,
                num: '03',
                title: 'Spatial Celesta Symphony',
                desc: 'Custom harmonic celesta and warm string score synthesized live the moment your recipient breaks the wax seal.',
              },
              {
                icon: Award,
                num: '04',
                title: '24K Archival PNG Keepsake',
                desc: 'High-resolution 1080×1350 collector certificate embossed with our sovereign crest and verified tribute seal.',
              },
            ].map((item) => {
              const IconComp = item.icon;
              return (
                <div
                  key={item.num}
                  className="rounded-2xl border border-[#D4AF37]/25 bg-[#0A0B10] p-5 hover:border-[#D4AF37]/50 transition"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/12 border border-[#D4AF37]/35 flex items-center justify-center">
                      <IconComp className="w-4 h-4 text-[#D4AF37]" />
                    </div>
                    <span className="text-xs font-serif text-[#D4AF37]/75">{item.num}</span>
                  </div>
                  <h3 className="text-base font-serif text-[#FAF6EE] mb-1.5">{item.title}</h3>
                  <p className="text-xs text-[#FAF6EE]/65 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                price: '$1,000',
                val: 1000,
                title: 'Sovereign Gold',
                color: '#D4AF37',
                perks: ['24K Gold Snowfall Stage', 'Embossed Gold Wax Seal', 'Solo Celesta Chimes', '24K Collector PNG'],
              },
              {
                price: '$2,000',
                val: 2000,
                title: 'Imperial Aurora',
                color: '#10B981',
                perks: ['Northern Lights Ribbons', '260 Stardust Particles', 'Celesta + Warm String Pad', 'Emerald Crest Deed'],
              },
              {
                price: '$3,500',
                val: 3500,
                title: 'Celestial Diamond',
                color: '#38BDF8',
                perks: ['Prismatic Diamond Rays', 'Auto + Tap Gold Fireworks', 'Full Harmonic Chime Trio', 'Platinum Crown Crest'],
              },
              {
                price: '$5,000+',
                val: 5000,
                title: 'Eternity Bespoke',
                color: '#FDE68A',
                perks: ['Initials Star Constellation', 'Golden Meteor Showers', 'Full Spatial Symphony', 'One-of-One Patron Seal'],
              },
            ].map((t) => (
              <button
                key={t.title}
                type="button"
                onClick={() => setAmountUsd(t.val)}
                className={`text-left rounded-2xl border p-5 transition cursor-pointer ${
                  tierInfo.name === t.title
                    ? 'border-[#D4AF37] bg-[#12100A] shadow-[0_0_30px_rgba(212,175,55,0.15)]'
                    : 'border-[#D4AF37]/20 bg-[#090A0F] hover:border-[#D4AF37]/45'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: t.color }}>
                    {t.title}
                  </span>
                  <Star className="w-3.5 h-3.5" style={{ color: t.color }} />
                </div>
                <p className="text-2xl font-serif font-bold text-[#FAF6EE] mb-3">{t.price}</p>
                <ul className="space-y-1.5 text-xs text-[#FAF6EE]/70">
                  {t.perks.map((p) => (
                    <li key={p} className="flex items-center gap-1.5">
                      <span className="w-1 h-1 rounded-full bg-[#D4AF37]" />
                      {p}
                    </li>
                  ))}
                </ul>
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* Interactive Unpaid Unboxing Preview Modal */}
      {previewUnboxingOpen && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-lg flex items-center justify-center p-4">
          <div className="max-w-xl w-full rounded-3xl border border-[#D4AF37]/50 bg-[#08090D] overflow-hidden relative shadow-[0_0_100px_rgba(212,175,55,0.25)]">
            <div className="px-5 py-3 border-b border-[#D4AF37]/25 bg-[#0D0E14] flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                Recipient Unboxing Preview • Unsettled Draft
              </span>
              <button
                type="button"
                onClick={() => setPreviewUnboxingOpen(false)}
                className="p-1.5 rounded-full text-[#FAF6EE]/70 hover:text-[#FAF6EE] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative min-h-[440px] flex items-center justify-center p-6 text-center">
              <CelestialStageCanvas
                tier={tierInfo.tier}
                recipientName={recipientName}
                senderName={senderName}
                burstTrigger={burstTrigger}
              />

              {!previewSealBroken ? (
                <div className="relative z-10 max-w-md w-full rounded-2xl border border-[#D4AF37]/40 bg-[#0A0B0F]/90 backdrop-blur-md p-7">
                  <EtoileBrandLogo size={48} className="mx-auto mb-3" />
                  <p className="text-[10px] tracking-[0.25em] text-[#D4AF37] uppercase mb-1">
                    {starAlignment}
                  </p>
                  <h3 className="text-3xl font-serif text-[#FAF6EE] mb-1">
                    {recipientName || 'Recipient'}
                  </h3>
                  {nickname && <p className="text-sm italic font-serif text-[#FDE68A] mb-4">“{nickname}”</p>}

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewSealBroken(true);
                      setBurstTrigger((n) => n + 1);
                      startSymphony(tierInfo.tier);
                    }}
                    className="mx-auto my-4 w-28 h-28 rounded-full bg-gradient-to-br from-[#FDE68A] via-[#D4AF37] to-[#926F14] p-1 shadow-[0_0_40px_rgba(212,175,55,0.4)] hover:scale-105 transition-transform cursor-pointer"
                  >
                    <div className="w-full h-full rounded-full bg-[#120E07] border border-[#FDE68A]/70 flex flex-col items-center justify-center px-2">
                      <Gem className="w-6 h-6 text-[#FDE68A] mb-1" />
                      <span className="text-[9px] font-bold tracking-[0.15em] text-[#FDE68A] uppercase">
                        Tap to Test Seal
                      </span>
                    </div>
                  </button>
                  <p className="text-xs text-[#FAF6EE]/60">
                    Experience how {recipientName || 'your recipient'} unveils your tribute.
                  </p>
                </div>
              ) : (
                <div className="relative z-10 max-w-md w-full rounded-2xl border border-[#D4AF37]/45 bg-[#090A0F]/90 backdrop-blur-md p-7">
                  <p className="text-[10px] tracking-[0.25em] text-[#D4AF37] uppercase mb-1">
                    {tierInfo.code}
                  </p>
                  <h3 className="text-2xl font-serif text-[#FAF6EE] mb-3">
                    Merry Christmas, {recipientName || 'Recipient'}
                  </h3>
                  <p className="text-sm font-serif italic text-[#FAF6EE]/90 leading-relaxed mb-5">
                    “{message}”
                  </p>
                  <p className="text-sm font-serif text-[#D4AF37] mb-5">
                    Devotedly yours, {senderName || 'Sender'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewUnboxingOpen(false);
                      handleRazorpayCheckout();
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#D4AF37] to-[#B8860B] text-[#050507] font-bold text-xs uppercase tracking-wider cursor-pointer"
                  >
                    Settle {formatUsd(clampUsd(amountUsd))} to Mint Real Link &amp; PNG
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {settledData && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl border border-[#D4AF37]/60 bg-[#0B0C11] p-6 md:p-8 text-center shadow-[0_0_90px_rgba(212,175,55,0.28)] relative">
            <button
              onClick={() => setSettledData(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-[#FAF6EE]/60 hover:text-[#FAF6EE] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <EtoileBrandLogo size={54} className="mx-auto mb-3" />

            <p className="text-xs tracking-[0.24em] text-emerald-400 uppercase mb-1 flex items-center justify-center gap-1.5">
              <Unlock className="w-3.5 h-3.5" />
              Payment Verified • Serial #{settledData.serial_id}
            </p>
            <h3 className="text-2xl font-serif text-[#FAF6EE] mb-2">
              Monument Minted for {settledData.recipient_name}
            </h3>
            <p className="text-xs text-[#FAF6EE]/70 mb-5">
              Your {formatUsd(settledData.amount_usd)} tribute is cryptographically locked and ready to send.
            </p>

            <div className="p-3 rounded-xl bg-[#06070A] border border-[#D4AF37]/30 flex items-center justify-between gap-2 mb-4">
              <span className="text-xs text-[#FDE68A] truncate">{settledData.share_url}</span>
              <button
                onClick={() => handleCopyShareUrl(settledData.share_url)}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#050507] text-xs font-semibold cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Copied' : 'Copy Link'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `I commissioned a bespoke Christmas monument for you on Étoile Privée: ${settledData.share_url}`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition"
              >
                <Share2 className="w-4 h-4" />
                Send via WhatsApp
              </a>
              <a
                href={settledData.share_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#12141C] text-[#FDE68A] text-xs font-semibold hover:border-[#D4AF37] transition"
              >
                <Crown className="w-4 h-4 text-[#D4AF37]" />
                Open Recipient Unboxing
              </a>
            </div>

            <button
              onClick={() => handleDownloadKeepsake({ ...settledData, verified: true })}
              className="w-full py-2.5 px-4 rounded-xl border border-[#D4AF37]/35 bg-[#07080B] text-[#FAF6EE] text-xs font-medium flex items-center justify-center gap-2 hover:border-[#D4AF37] transition cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#D4AF37]" />
              Download 24K Collector&apos;s Keepsake (.PNG)
            </button>
          </div>
        </div>
      )}

      <footer className="border-t border-[#D4AF37]/20 bg-[#07080B] py-7 px-4 md:px-8 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#FAF6EE]/65">
          <div className="flex items-center gap-3 text-center md:text-left">
            <EtoileBrandLogo size={34} className="shrink-0" />
            <div>
              <p className="text-[#FAF6EE]/90 font-medium">
                Étoile Privée — Operated by Vikash Kumar
              </p>
              <p className="mt-0.5 flex items-center justify-center md:justify-start gap-1.5">
                <span>Akorhi Gola, Rohtas, Bihar, India</span>
                <span>•</span>
                <a href="mailto:vikashkumar47023@gmail.com" className="inline-flex items-center gap-1 hover:text-[#D4AF37]">
                  <Mail className="w-3 h-3" />
                  vikashkumar47023@gmail.com
                </a>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setActivePolicyModal('terms')}
              className="hover:text-[#D4AF37] transition cursor-pointer inline-flex items-center gap-1"
            >
              <FileText className="w-3.5 h-3.5" />
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => setActivePolicyModal('privacy')}
              className="hover:text-[#D4AF37] transition cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setActivePolicyModal('refund')}
              className="hover:text-[#D4AF37] transition cursor-pointer"
            >
              Cancellation &amp; Refund Policy
            </button>
          </div>
        </div>
      </footer>

      {activePolicyModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-2xl border border-[#D4AF37]/40 bg-[#0C0D12] p-6 text-left relative">
            <button
              onClick={() => setActivePolicyModal(null)}
              className="absolute top-4 right-4 text-[#FAF6EE]/60 hover:text-[#FAF6EE] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-serif text-[#D4AF37] mb-3">
              {activePolicyModal === 'terms' && 'Terms & Conditions'}
              {activePolicyModal === 'privacy' && 'Privacy Policy'}
              {activePolicyModal === 'refund' && 'Cancellation & Refund Policy'}
            </h3>
            <div className="text-xs text-[#FAF6EE]/80 space-y-2.5 leading-relaxed">
              {activePolicyModal === 'terms' && (
                <>
                  <p>
                    Étoile Privée is a bespoke digital tribute and interactive monument studio operated by Vikash Kumar (Akorhi Gola, Rohtas, Bihar, India).
                  </p>
                  <p>
                    By commissioning a tribute starting at $1,000 USD (settled via Razorpay), you confirm that your message contains lawful, respectful personal dedication content. Upon cryptographic payment capture, a unique private link and downloadable 24K digital keepsake are minted immediately.
                  </p>
                </>
              )}
              {activePolicyModal === 'privacy' && (
                <>
                  <p>
                    We collect only the recipient name, sender name, custom tribute text, and payment verification IDs required to generate and authenticate your private link.
                  </p>
                  <p>
                    All payments are processed securely by Razorpay. We never store credit/debit card numbers or banking credentials on our servers. For data inquiries, contact vikashkumar47023@gmail.com.
                  </p>
                </>
              )}
              {activePolicyModal === 'refund' && (
                <>
                  <p>
                    Because every Étoile Privée tribute is custom-personalized, cryptographically minted, and delivered digitally immediately upon payment confirmation, orders cannot be cancelled or refunded once verified.
                  </p>
                  <p>
                    If an amount is debited due to a network interruption without generating a verified tribute token, contact vikashkumar47023@gmail.com with your Razorpay Payment ID for priority resolution within 5–7 business days.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}