import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Crown,
  Sparkles,
  Gem,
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
  DollarSign,
  AlertTriangle,
  Loader2,
  FileText,
} from 'lucide-react';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');

const ARCHETYPES = [
  { id: 'Lover / Soulmate', label: 'Lover / Soulmate', subtitle: 'Eternal romantic devotion' },
  { id: 'Crush (Bold Confession)', label: 'Crush (Bold Confession)', subtitle: 'High-stakes revelation' },
  { id: 'Family / Parents', label: 'Family / Parents', subtitle: 'Gratitude & family honor' },
  { id: 'Ride-or-Die Best Friend', label: 'Ride-or-Die Best Friend', subtitle: 'Unbreakable loyalty' },
  { id: 'VIP / Mentor', label: 'VIP / Mentor', subtitle: 'Milestone tribute' },
];

const POETIC_TRIBUTES = {
  'Lover / Soulmate': [
    'In a world of fleeting words, I wanted this Christmas to hold something permanent. Loving you has turned ordinary winter nights into the finest chapters of my life—you are my calm, my compass, and my everything.',
    'Every December light reminds me of the warmth you bring into my world without even trying. This monument is a small reflection of a truth I carry every day: wherever life takes us, my heart belongs entirely to you.',
    'Some people search a lifetime for a place that feels like home; I found mine the moment you walked into my life. Merry Christmas to the soul who makes every tomorrow worth waiting for.',
  ],
  'Crush (Bold Confession)': [
    'I am done keeping quiet about how extraordinary you are. This Christmas, instead of an ordinary text, I wanted to leave no doubt: you have captivated my mind, brightened my days, and become my favorite thought.',
    'A quiet wish felt far too small for the way my heart races whenever you are near. Consider this Christmas tribute my boldest confession—you mean more to me than words alone could ever prove.',
    'If courage has a season, let it be this winter. You stand apart from everyone else I have ever known, and this bespoke tribute exists for one reason only: so you know just how deeply I admire you.',
  ],
  'Family / Parents': [
    'Everything good in my life stands on the quiet sacrifices, strength, and unconditional love you have given me year after year. Merry Christmas—may this tribute honor the grace with which you hold our family together.',
    'No gift could ever repay the shelter, wisdom, and belief you have poured into my journey. This Christmas, I wanted to carve a permanent token of gratitude for the people who gave me my roots and my wings.',
    'Through every season and every storm, your love has remained my unshakable anchor. Wishing you a radiant Christmas filled with the same peace and dignity you bring to all of us every day.',
  ],
  'Ride-or-Die Best Friend': [
    'Through chaos, late-night breakthroughs, and victories nobody else saw coming, you have stood beside me without flinching. Merry Christmas to the one friend whose loyalty is worth more than gold.',
    'Real friendship is rare enough to deserve its own monument. Thank you for showing up, telling me the truth, and turning the hardest years into unforgettable stories—here is to conquering many more together.',
    'Some bonds are chosen family in the truest sense. This Christmas tribute is dedicated to the person who has backed my dreams from day one—may your year ahead be as legendary as your loyalty.',
  ],
  'VIP / Mentor': [
    'Rarely do we cross paths with someone whose vision, integrity, and generosity permanently elevate everyone around them. Merry Christmas—this tribute honors the profound impact of your guidance.',
    'Excellence leaves a signature long after the season passes. Thank you for setting a standard that inspires ambition, resilience, and grace—wishing you a distinguished Christmas and an extraordinary year ahead.',
    'In recognition of leadership that builds others up and wisdom shared without hesitation, please accept this bespoke Christmas monument with deepest respect and gratitude.',
  ],
};

function getTierConfig(amountUsd) {
  const amt = Math.max(1000, Number(amountUsd) || 1000);
  if (amt >= 100000) {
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
  if (amt >= 25000) {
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
  if (amt >= 5000) {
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
  }).format(Math.max(1000, Number(val) || 1000));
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

  const spawnFirework = useCallback((x, y, width, height) => {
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
  }, [tier]);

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

      // Deep luxury night sky gradient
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

      // Tier II+ Northern Lights Aurora Ribbons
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

      // Tier III+ Prismatic Diamond Rays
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

      // Tier IV Eternity Bespoke: Glowing Star Constellation of Initials
      if (tier >= 4) {
        const emblem = getInitials(recipientName, senderName);
        ctx.save();
        const pulse = 0.78 + Math.sin(frame * 0.04) * 0.22;
        ctx.font = '600 34px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(253, 230, 138, 0.85)';
        ctx.shadowBlur = 22 * pulse;
        ctx.fillStyle = `rgba(254, 243, 199, ${0.85 * pulse})`;
        ctx.fillText(emblem, w * 0.5, h * 0.24);

        ctx.font = '500 10px system-ui, sans-serif';
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(212, 175, 55, 0.75)';
        ctx.fillText('ETERNITY CONSTELLATION MONOGRAM', w * 0.5, h * 0.24 + 20);
        ctx.restore();

        // Continuous golden meteor shower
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

      // Auto fireworks for Tier III+
      if (tier >= 3 && frame % (tier >= 4 ? 95 : 140) === 0) {
        spawnFirework(undefined, undefined, w, h);
      }

      // Update & draw meteors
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

      // Snowfall & 24K Stardust particles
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

      // Update & draw firework bursts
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
  // Check ONLY for ?tribute=<token> (Zero URL-spoofing bypass)
  const tributeToken = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('tribute')?.trim() || '';
  }, []);

  // Verified Recipient State (when ?tribute= is present)
  const [verifying, setVerifying] = useState(Boolean(tributeToken));
  const [verifiedTribute, setVerifiedTribute] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [vaultOpened, setVaultOpened] = useState(false);

  // Creator Atelier State (Locked until Razorpay settlement)
  const [relationship, setRelationship] = useState('Lover / Soulmate');
  const [recipientName, setRecipientName] = useState('Elena');
  const [nickname, setNickname] = useState('My Safe Harbor');
  const [senderName, setSenderName] = useState('Julian');
  const [memoryNote, setMemoryNote] = useState('Walking under the December lights when time stood still');
  const [message, setMessage] = useState(POETIC_TRIBUTES['Lover / Soulmate'][0]);
  const [tributeIdx, setTributeIdx] = useState(0);
  const [amountUsd, setAmountUsd] = useState(5000);
  const [showAmount, setShowAmount] = useState(true);

  // Payment & Post-Settlement State
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [settledData, setSettledData] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [activePolicyModal, setActivePolicyModal] = useState(null);

  // Web Audio Symphony Synthesizer State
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

  // Verify token with FastAPI backend when ?tribute= is present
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

  // Stop audio on unmount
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

      // Celesta & Harmonic Holiday Progression (Silent Night / Winter Chimes inspired)
      const notes = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25, 587.33, 493.88];
      let step = 0;

      const playStep = () => {
        if (!audioCtxRef.current) return;
        const now = ctx.currentTime;
        const freq = notes[step % notes.length];

        // Primary Celesta Bell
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

        // Tier II+ Warm Harmonic Pad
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

        // Tier III+ High Shimmer Chime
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
    const suffix = cleanMem ? ` I will always treasure ${cleanMem.charAt(0).toLowerCase() + cleanMem.slice(1)}.` : '';
    setMessage(`${prefix}${baseText}${suffix}`);
  };

  const handleSliderChange = (e) => {
    // Logarithmic mapping 0..1000 -> $1,000..$250,000
    const raw = Number(e.target.value);
    const minLog = Math.log(1000);
    const maxLog = Math.log(250000);
    const val = Math.round(Math.exp(minLog + (raw / 1000) * (maxLog - minLog)) / 100) * 100;
    setAmountUsd(Math.max(1000, val));
  };

  const sliderValue = useMemo(() => {
    const clamped = Math.min(250000, Math.max(1000, Number(amountUsd) || 1000));
    const minLog = Math.log(1000);
    const maxLog = Math.log(250000);
    return Math.round(((Math.log(clamped) - minLog) / (maxLog - minLog)) * 1000);
  }, [amountUsd]);

  // Real Razorpay Checkout & Backend Verification
  const handleRazorpayCheckout = async () => {
    setPaymentError('');
    const enforcedUsd = Math.max(1000, Math.floor(Number(amountUsd) || 1000));
    setAmountUsd(enforcedUsd);

    if (!recipientName.trim() || !senderName.trim() || message.trim().length < 5) {
      setPaymentError('Please enter Recipient Name, Your Name, and a Tribute Message before settling.');
      return;
    }

    if (!window.Razorpay) {
      setPaymentError('Razorpay Checkout SDK failed to load. Please check your internet connection and refresh.');
      return;
    }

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
          memory_note: memoryNote.trim(),
          message: message.trim(),
          amount_usd: enforcedUsd,
          show_amount: showAmount,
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
        name: 'Étoile Privée by Vikash Kumar',
        description: `Bespoke Christmas Monument (${formatUsd(enforcedUsd)})`,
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

  // High-Res 24K Keepsake PNG Generator (ONLY callable after payment verification)
  const handleDownloadKeepsake = (dataObj) => {
    if (!dataObj || (!dataObj.verified && !dataObj.token)) return;
    const tInfo = getTierConfig(dataObj.amount_usd);

    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');

    // Background
    const grad = ctx.createRadialGradient(540, 360, 60, 540, 675, 950);
    grad.addColorStop(0, '#17130A');
    grad.addColorStop(0.6, '#08080C');
    grad.addColorStop(1, '#040406');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Double 24K Gold Border
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, 992, 1262);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(62, 62, 956, 1226);

    // Header Crest
    ctx.fillStyle = '#D4AF37';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ÉTOILE PRIVÉE  •  VERIFIED MONUMENT OF DEVOTION', 540, 135);

    ctx.fillStyle = tInfo.accent;
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(`${tInfo.code}  •  SERIAL #${dataObj.serial_id}`, 540, 175);

    // Initials Monogram
    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'italic 54px Georgia, serif';
    ctx.fillText(getInitials(dataObj.recipient_name, dataObj.sender_name), 540, 265);

    // Divider
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.beginPath();
    ctx.moveTo(260, 305);
    ctx.lineTo(820, 305);
    ctx.stroke();

    // Recipient
    ctx.fillStyle = 'rgba(250, 246, 238, 0.65)';
    ctx.font = '500 20px system-ui, sans-serif';
    ctx.fillText('COMMISSIONED EXCLUSIVELY FOR', 540, 370);

    ctx.fillStyle = '#FAF6EE';
    ctx.font = '700 62px Georgia, serif';
    ctx.fillText(dataObj.recipient_name, 540, 445);

    if (dataObj.nickname) {
      ctx.fillStyle = '#D4AF37';
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillText(`“${dataObj.nickname}”`, 540, 495);
    }

    // Wrap Tribute Message
    ctx.fillStyle = '#F5EFE2';
    ctx.font = 'italic 30px Georgia, serif';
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

    let y = 585;
    lines.slice(0, 10).forEach((line) => {
      ctx.fillText(line, 540, y);
      y += 46;
    });

    // Verified Amount Badge (if public)
    if (dataObj.show_amount) {
      ctx.fillStyle = 'rgba(212, 175, 55, 0.14)';
      ctx.fillRect(290, 1065, 500, 56);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(290, 1065, 500, 56);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(`VERIFIED ${formatUsd(dataObj.amount_usd)} CHRISTMAS TRIBUTE`, 540, 1100);
    }

    // Sender & Seal Footer
    ctx.fillStyle = '#FAF6EE';
    ctx.font = 'italic 32px Georgia, serif';
    ctx.fillText(`Devotedly yours, ${dataObj.sender_name}`, 540, 1185);

    ctx.fillStyle = 'rgba(212, 175, 55, 0.7)';
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText('CRYPTOGRAPHICALLY VERIFIED & MINTED VIA ÉTOILE PRIVÉE', 540, 1245);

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

  // =========================================================================
  // RECIPIENT MODE (?tribute=<token>) — STRICT SERVER VERIFICATION REQUIRED
  // =========================================================================
  if (tributeToken) {
    if (verifying) {
      return (
        <div className="min-h-screen bg-[#050507] text-[#FAF6EE] flex flex-col items-center justify-center p-6 text-center">
          <div className="w-16 h-16 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 flex items-center justify-center mb-5">
            <Loader2 className="w-8 h-8 text-[#D4AF37] animate-spin" />
          </div>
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

    // Stage 1: Sealed Velvet Vault Lock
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
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 text-[#FDE68A] text-[11px] tracking-[0.22em] uppercase mb-6">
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
              <p className="text-base italic font-serif text-[#D4AF37] mb-6">
                “{verifiedTribute.nickname}”
              </p>
            )}

            <button
              onClick={() => {
                setVaultOpened(true);
                setBurstTrigger((n) => n + 1);
                startSymphony(tierInfo.tier);
              }}
              className="group relative mx-auto my-6 w-36 h-36 rounded-full bg-gradient-to-br from-[#FDE68A] via-[#D4AF37] to-[#926F14] p-1 shadow-[0_0_50px_rgba(212,175,55,0.45)] hover:scale-105 transition-transform cursor-pointer"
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

    // Stage 2: Grand Unveiled Verified Tribute Gala
    return (
      <div className="min-h-screen bg-[#050507] text-[#FAF6EE] relative overflow-hidden flex flex-col justify-between p-4 md:p-8">
        <CelestialStageCanvas
          tier={tierInfo.tier}
          recipientName={verifiedTribute.recipient_name}
          senderName={verifiedTribute.sender_name}
          burstTrigger={burstTrigger}
        />

        {/* Top Gala Controls */}
        <div className="relative z-10 max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#0C0D12]/85 border border-[#D4AF37]/40 text-xs text-[#FDE68A]">
            <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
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
              {isPlayingAudio ? <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" /> : <VolumeX className="w-3.5 h-3.5 text-[#FAF6EE]/60" />}
              {isPlayingAudio ? 'Symphony On' : 'Play Symphony'}
            </button>
          </div>
        </div>

        {/* Center Tribute Plaque */}
        <div className="relative z-10 max-w-2xl w-full mx-auto my-8 rounded-3xl border border-[#D4AF37]/45 bg-[#090A0F]/88 backdrop-blur-xl p-7 md:p-11 text-center shadow-[0_0_90px_rgba(212,175,55,0.2)]">
          <p className="text-[11px] tracking-[0.28em] text-[#D4AF37] uppercase mb-2">{tierInfo.code}</p>
          <h1 className="text-3xl md:text-5xl font-serif text-[#FAF6EE] mb-2">
            Merry Christmas, {verifiedTribute.recipient_name}
          </h1>
          {verifiedTribute.nickname && (
            <p className="text-base italic font-serif text-[#FDE68A] mb-6">“{verifiedTribute.nickname}”</p>
          )}

          <div className="h-px w-36 bg-gradient-to-r from-transparent via-[#D4AF37]/60 to-transparent mx-auto my-6" />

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

  // =========================================================================
  // CREATOR ATELIER MODE — STRICTLY LOCKED UNTIL RAZORPAY SETTLEMENT
  // =========================================================================
  return (
    <div className="min-h-screen bg-[#050507] text-[#FAF6EE] flex flex-col">
      {/* Top Luxury Header */}
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/25 bg-[#050507]/90 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl border border-[#D4AF37]/50 bg-[#D4AF37]/10 flex items-center justify-center">
              <Crown className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <span className="font-serif text-lg tracking-wide text-[#FAF6EE] block leading-none">
                Étoile Privée
              </span>
              <span className="text-[10px] tracking-[0.22em] text-[#D4AF37] uppercase">
                $1,000+ Monuments of Devotion
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 text-amber-200 text-xs">
              <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
              Link &amp; PNG Locked Until Payment
            </span>
            <button
              onClick={toggleSymphony}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D4AF37]/35 bg-[#0C0D12] text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer"
            >
              {isPlayingAudio ? <Pause className="w-3.5 h-3.5 text-[#D4AF37]" /> : <Play className="w-3.5 h-3.5 text-[#D4AF37]" />}
              <span className="hidden md:inline">{isPlayingAudio ? 'Pause Symphony' : 'Preview Symphony'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Column Atelier */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STAGE: Live Tier-Scaled Celestial Preview (Watermark Locked) */}
        <section className="lg:col-span-7 flex flex-col gap-4">
          <div className="relative rounded-3xl border border-[#D4AF37]/35 bg-[#090A0F] overflow-hidden min-h-[540px] md:min-h-[600px] flex flex-col justify-between p-6 md:p-8 shadow-[0_0_70px_rgba(212,175,55,0.1)]">
            <CelestialStageCanvas
              tier={tierInfo.tier}
              recipientName={recipientName}
              senderName={senderName}
              burstTrigger={burstTrigger}
            />

            {/* Top Stage Bar */}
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

              <button
                onClick={() => setBurstTrigger((n) => n + 1)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0C0D12]/80 border border-[#D4AF37]/35 text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer"
              >
                <Flame className="w-3.5 h-3.5 text-[#D4AF37]" />
                Test Fireworks
              </button>
            </div>

            {/* Center Live Tribute Preview Card */}
            <div className="relative z-10 my-auto py-8">
              <div className="max-w-lg mx-auto rounded-2xl border border-[#D4AF37]/35 bg-[#07080C]/85 backdrop-blur-md p-6 md:p-8 text-center">
                <p className="text-[10px] tracking-[0.26em] text-[#D4AF37] uppercase mb-1">
                  Live Atelier Preview • Unsettled Draft
                </p>
                <h2 className="text-2xl md:text-4xl font-serif text-[#FAF6EE] mb-1">
                  Merry Christmas, {recipientName || 'Recipient'}
                </h2>
                {nickname && (
                  <p className="text-sm italic font-serif text-[#FDE68A] mb-4">“{nickname}”</p>
                )}

                <p className="text-sm md:text-base font-serif italic text-[#FAF6EE]/90 leading-relaxed my-5">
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
                  With devotion, <span className="text-[#D4AF37]">{senderName || 'Sender'}</span>
                </p>
              </div>
            </div>

            {/* Bottom Stage Lock Notice */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#D4AF37]/20 text-xs">
              <span className="text-[#FAF6EE]/70">{tierInfo.visualDesc}</span>
              <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                <Lock className="w-3.5 h-3.5" />
                Share Link &amp; 24K PNG Locked Until Settlement
              </span>
            </div>
          </div>
        </section>

        {/* RIGHT CONSOLE: 3-Act Concierge Customizer & Razorpay Checkout */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          {/* ACT 1: Relationship & Personal Story */}
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0D12] p-5 md:p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                Act I • Devotion &amp; Story Intake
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
                <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">Special Memory / Reason</label>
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
                className="inline-flex items-center gap-1 text-[11px] text-[#D4AF37] hover:text-[#FDE68A] cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                Compose Literary Tribute
              </button>
            </div>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          {/* ACT 2: Unlimited $1,000+ Devotion Multiplier */}
          <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0D12] p-5 md:p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                Act II • Devotion Multiplier ($1,000 Min)
              </span>
              <span className="text-xs font-semibold text-[#FDE68A]">{tierInfo.name}</span>
            </div>

            <div className="flex items-center gap-3 mb-3">
              <div className="relative flex-1">
                <DollarSign className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  min={1000}
                  step={100}
                  value={amountUsd}
                  onChange={(e) => setAmountUsd(e.target.value)}
                  onBlur={() => setAmountUsd(Math.max(1000, Math.floor(Number(amountUsd) || 1000)))}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-[#07080B] border border-[#D4AF37]/45 text-lg font-serif font-bold text-[#FDE68A] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>
              <span className="text-[11px] text-[#FAF6EE]/60 max-w-[120px] leading-tight">
                No upper cap. Higher tiers unlock richer effects.
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={1000}
              value={sliderValue}
              onChange={handleSliderChange}
              className="w-full accent-[#D4AF37] cursor-pointer mb-3"
            />

            <div className="grid grid-cols-4 gap-2">
              {[1000, 5000, 25000, 100000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmountUsd(preset)}
                  className={`py-1.5 rounded-lg text-xs border transition cursor-pointer ${
                    Number(amountUsd) === preset
                      ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FDE68A] font-semibold'
                      : 'bg-[#07080B] border-[#D4AF37]/20 text-[#FAF6EE]/75 hover:border-[#D4AF37]/50'
                  }`}
                >
                  {preset >= 1000 ? `$${preset / 1000}K` : `$${preset}`}
                </button>
              ))}
            </div>
          </div>

          {/* ACT 3: Razorpay Checkout Lock & Minting */}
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
                  ? `Display Verified Amount ("${formatUsd(amountUsd)} Tribute")`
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
                  Settle {formatUsd(amountUsd)} via Razorpay &amp; Unlock Link
                </>
              )}
            </button>

            <p className="text-[11px] text-center text-[#FAF6EE]/55 mt-2.5">
              Shareable recipient link &amp; 24K Keepsake PNG unlock strictly after verified Razorpay capture.
            </p>
          </div>
        </section>
      </main>

      {/* POST-SETTLEMENT VERIFIED VAULT MODAL */}
      {settledData && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl border border-[#D4AF37]/60 bg-[#0B0C11] p-6 md:p-8 text-center shadow-[0_0_90px_rgba(212,175,55,0.28)] relative">
            <button
              onClick={() => setSettledData(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-[#FAF6EE]/60 hover:text-[#FAF6EE] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center mx-auto mb-4">
              <Unlock className="w-7 h-7 text-emerald-400" />
            </div>

            <p className="text-xs tracking-[0.24em] text-emerald-400 uppercase mb-1">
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

      {/* RAZORPAY COMPLIANCE & MERCHANT FOOTER */}
      <footer className="border-t border-[#D4AF37]/20 bg-[#07080B] py-6 px-4 md:px-8 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#FAF6EE]/65">
          <div className="text-center md:text-left">
            <p className="text-[#FAF6EE]/90 font-medium">
              Étoile Privée — Operated by Vikash Kumar
            </p>
            <p className="mt-0.5">
              Akorhi Gola, Rohtas, Bihar, India • Support: vikashkumar47023@gmail.com • +91 7764916113
            </p>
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

      {/* POLICY MODAL */}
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
                    Étoile Privée is a bespoke digital tribute and interactive greeting studio operated by Vikash Kumar (Akorhi Gola, Rohtas, Bihar, India).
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
                    If an amount is debited due to a network interruption without generating a verified tribute token, contact vikashkumar47023@gmail.com or +91 7764916113 with your Razorpay Payment ID for resolution within 5–7 business days.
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