import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  canPersistPreRevealResponses,
  createPreRevealReplayState,
  getPreRevealResumeState,
} from './preRevealProgress.js';
import {
  appendCloudinarySignedParams,
  normalizeCloudinaryPublicId,
  uploadCloudinaryFile,
} from './cloudinaryUpload.js';
import { normalizeMessageQuotes } from './displayText.js';
import {
  createEmptyMediaDraft,
  getMediaReadinessIssues,
  getMediaUploadStatus,
  getStagedMediaCounts,
  isMediaDraftForDifferentTribute,
  normalizeInterruptedMediaUpload,
} from './mediaReadiness.js';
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
  FileText,
  Star,
  Compass,
  Award,
  Calendar,
  Mail,
  Clock,
  Send,
  Music,
  Archive,
  Smartphone,
  FlaskConical,
  Zap,
  RefreshCw,
} from 'lucide-react';
import { OCCASIONS, getOccasion, getTributeMessages } from './occasions.js';
import { getRevealConfig } from './reveals.js';
import { createPreRevealResponse, getPreRevealQuestions } from './preRevealGames.js';
import BirthdayExperience from './BirthdayExperience.jsx';
import BirthdaySliceCard from './BirthdaySliceCard.jsx';
import { DEFAULT_BIRTHDAY_CONFIG, birthdayText, normalizeBirthdayConfig } from './birthday.js';
import { makeT, LANGUAGES, detectLang, MEMORY_PREFIX, occasionLabel, relationshipLabel, greetingFor, occasionBadge, occasionInviteTitle } from './i18n.js';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
if (import.meta.env.PROD && API_URL.includes('localhost')) {
  console.error('VITE_API_URL is not set on Vercel. Payments and vault lookups will fail.');
}
const MIN_USD = 1000;
const MAX_USD = 5500;
const HIGH_TIER_LOCKED = true;
const MAX_ACTIVE_TIER_USD = 4000;
const EDITABLE_MAX_USD = HIGH_TIER_LOCKED ? MAX_ACTIVE_TIER_USD : MAX_USD;
const VAULT_STORAGE_KEY = 'etoile_privee_minted_vault_v1';
const OWNER_KEY_STORAGE = 'etoile_privee_owner_key_v1';

function getOwnerKey() {
  try {
    // Recovery link (?vault=KEY) se naye phone par vault khulta hai
    const fromUrl = new URLSearchParams(window.location.search).get('vault');
    if (fromUrl && fromUrl.length >= 16 && fromUrl.length <= 120) {
      localStorage.setItem(OWNER_KEY_STORAGE, fromUrl);
    }
    let k = localStorage.getItem(OWNER_KEY_STORAGE);
    if (!k || k.length < 16) {
      const bytes = new Uint8Array(24);
      crypto.getRandomValues(bytes);
      k = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(OWNER_KEY_STORAGE, k);
    }
    return k;
  } catch {
    return '';
  }
}

function getInitialRecipientViewMode(token) {
  if (!token) return 'editor';
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('sender_preview') === '1' || params.get('view') === 'sender') return 'sender';
    const ownerKey = localStorage.getItem(OWNER_KEY_STORAGE);
    if (!ownerKey) return 'recipient';
    const savedVault = JSON.parse(localStorage.getItem(VAULT_STORAGE_KEY) || '[]');
    return Array.isArray(savedVault) && savedVault.some((item) => item?.token === token)
      ? 'sender'
      : 'checking';
  } catch {
    return 'recipient';
  }
}

const MEDIA_DRAFT_DB = 'etoile-privee-media-drafts';
const MEDIA_DRAFT_KEY = 'pending-media';

function openMediaDraftDatabase() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable in this browser.'));
      return;
    }
    const request = window.indexedDB.open(MEDIA_DRAFT_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('drafts')) {
        request.result.createObjectStore('drafts');
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Could not open media drafts.'));
  });
}

async function readMediaDraft() {
  const database = await openMediaDraftDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('drafts', 'readonly');
    const request = transaction.objectStore('drafts').get(MEDIA_DRAFT_KEY);
    request.onsuccess = () =>
      resolve(request.result || { photos: [], video: null, voice: null, pendingOrder: null });
    transaction.oncomplete = () => database.close();
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Could not read staged media.'));
    };
  });
}

async function writeMediaDraft(draft) {
  const database = await openMediaDraftDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('drafts', 'readwrite');
    const hasMedia =
      draft.photos.length > 0 ||
      Boolean(draft.video) ||
      Boolean(draft.voice) ||
      Boolean(draft.pendingOrder);
    if (hasMedia) {
      transaction.objectStore('drafts').put(draft, MEDIA_DRAFT_KEY);
    } else {
      transaction.objectStore('drafts').delete(MEDIA_DRAFT_KEY);
    }
    transaction.oncomplete = () => {
      database.close();
      resolve();
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error || new Error('Could not save staged media.'));
    };
  });
}

function readVideoMetadata(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      const duration = video.duration;
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
      resolve({ duration, width: video.videoWidth, height: video.videoHeight });
    };
    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read video metadata.'));
    };
    video.src = objectUrl;
  });
}

async function uploadBirthdaySurprisePhoto(token, file) {
  const encodedToken = encodeURIComponent(token);
  const key = getOwnerKey();
  const signResponse = await fetch(`${API_URL}/api/tributes/${encodedToken}/birthday-photo/sign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  });
  const sign = await signResponse.json().catch(() => ({}));
  if (!signResponse.ok) throw new Error(sign.detail || 'Could not authorize the birthday photo upload.');

  const form = new FormData();
  form.append('file', file, file.name || 'birthday-surprise.jpg');
  appendCloudinarySignedParams(form, sign);
  const uploaded = await uploadCloudinaryFile(
    `https://api.cloudinary.com/v1_1/${sign.cloud_name}/image/upload`,
    form,
  );
  const saveResponse = await fetch(`${API_URL}/api/tributes/${encodedToken}/birthday-photo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      key,
      public_id: normalizeCloudinaryPublicId(uploaded.public_id),
    }),
  });
  const saved = await saveResponse.json().catch(() => ({}));
  if (!saveResponse.ok || !saved.birthday_config) {
    throw new Error(saved.detail || 'Could not save the birthday photo.');
  }
  return saved.birthday_config;
}

async function uploadBirthdayVoiceWish(token, blob) {
  const encodedToken = encodeURIComponent(token);
  const key = getOwnerKey();
  const signResponse = await fetch(`${API_URL}/api/tributes/${encodedToken}/birthday-voice/sign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  });
  const sign = await signResponse.json().catch(() => ({}));
  if (!signResponse.ok) throw new Error(sign.detail || 'Could not authorize the voice wish upload.');

  const form = new FormData();
  form.append('file', blob, `voice-wish.${(blob.type || '').includes('mp4') ? 'mp4' : 'webm'}`);
  appendCloudinarySignedParams(form, sign);
  const uploaded = await uploadCloudinaryFile(
    `https://api.cloudinary.com/v1_1/${sign.cloud_name}/video/upload`,
    form,
  );
  const saveResponse = await fetch(`${API_URL}/api/tributes/${encodedToken}/birthday-voice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, public_id: normalizeCloudinaryPublicId(uploaded.public_id) }),
  });
  const saved = await saveResponse.json().catch(() => ({}));
  if (!saveResponse.ok || !saved.birthday_config) {
    throw new Error(saved.detail || 'Could not save the voice wish.');
  }
  return saved.birthday_config;
}

const COMPOSE_PLACEHOLDER = {
  en: 'Write what really happened and how you feel. Only real moments and facts you mention will be used, nothing will be made up.',
  hi: 'बताइए क्या चल रहा है, आप क्या कहना चाहते हैं, कोई उलझन है, या कोई ख़ास याद जो इसमें होनी चाहिए?',
  'hi-Latn': 'Jo sach mein hua hai aur jaisa feel ho raha hai wo likhein. Sirf wahi baatein use hongi jo aap likhenge, kuch bhi bana kar nahi likha jayega.',
  es: 'Cuéntanos qué está pasando, qué quieres decir, qué te cuesta expresar, o si hay un recuerdo que debamos incluir.',
  fr: 'Dites-nous ce qui se passe, ce que vous voulez dire, ce qui est difficile à exprimer, ou un souvenir à inclure.',
};

const COMPOSE_LABEL = {
  en: 'Describe your situation, feelings, or a memory. Sharing this makes your letter far more personal and meaningful.',
  hi: 'अपनी स्थिति, भावनाएँ या कोई याद लिखें। इससे आपका पत्र और भी बेहतर और निजी बनेगा।',
  'hi-Latn': 'Aapki situation, feelings ya koi yaad likhein. Isse likhne se letter aur bhi behtar aur personal banega.',
  es: 'Describe tu situación, tus sentimientos o un recuerdo. Compartirlo hace que tu carta sea mucho más personal y significativa.',
  fr: 'Décrivez votre situation, vos sentiments ou un souvenir. Cela rendra votre lettre bien plus personnelle et sincère.',
};

const COMPOSE_BUTTON = {
  en: 'Generate Personal Letters',
  hi: 'मेरे लिए 3 पत्र बनाएँ',
  'hi-Latn': 'Mere liye 3 letters generate karein',
  es: 'Generar 3 cartas personales',
  fr: 'Générer 3 lettres personnelles',
};

const COMPOSE_BUTTON_BUSY = {
  en: 'Writing your letters...',
  hi: 'आपके पत्र लिखे जा रहे हैं...',
  'hi-Latn': 'Aapke letters likhe ja rahe hain...',
  es: 'Escribiendo tus cartas...',
  fr: 'Rédaction de vos lettres...',
};

const COMBO_PENDING_NOTE = {
  en: 'Letters for this exact pair are not ready yet, so these focus on your main occasion.',
  hi: 'इस जोड़ी के पत्र अभी तैयार नहीं हैं, इसलिए ये पत्र मुख्य अवसर पर केंद्रित हैं।',
  'hi-Latn': 'Is jodi ke letters abhi ready nahi hain, isliye ye letters main occasion par focus karte hain.',
  es: 'Las cartas para esta combinación aún no están listas, así que se centran en la ocasión principal.',
  fr: 'Les lettres pour cette combinaison ne sont pas encore prêtes, elles se concentrent donc sur l’occasion principale.',
};

const COMPOSE_NOTICE = {
  en: 'AI letters are busy right now, so these ready letters are shown. Try again in a minute for fresh ones.',
  hi: 'AI letters abhi busy hain, isliye ye ready letters dikh rahe hain (ye English mein hain). Naye letters ke liye ek minute baad phir koshish karein.',
  'hi-Latn': 'AI letters abhi busy hain, isliye ye ready letters dikh rahe hain (ye English mein hain). Naye letters ke liye ek minute baad phir koshish karein.',
  es: 'Las cartas con IA están ocupadas ahora, así que se muestran cartas listas (en inglés). Inténtalo de nuevo en un minuto.',
  fr: 'Les lettres IA sont occupées pour le moment, voici donc des lettres prêtes (en anglais). Réessayez dans une minute.',
};

// Ye occasions dashboard par nahi dikhenge. Data aur backend support delete nahi hua hai.
const HIDDEN_OCCASIONS = new Set(['diwali']);
const VISIBLE_OCCASIONS = OCCASIONS.filter((o) => !HIDDEN_OCCASIONS.has(o.id));

const ARCHETYPES = [
  { id: 'Lover / Soulmate', label: 'Lover / Soulmate', subtitle: 'Eternal romantic devotion' },
  { id: 'Crush (Bold Confession)', label: 'Crush (Bold Confession)', subtitle: 'High-stakes revelation' },
  { id: 'Family / Parents', label: 'Family / Parents', subtitle: 'Gratitude & family honor' },
  { id: 'Ride-or-Die Best Friend', label: 'Ride-or-Die Best Friend', subtitle: 'Unbreakable loyalty' },
  { id: 'VIP / Mentor', label: 'VIP / Mentor', subtitle: 'Milestone tribute' },
];

const SYMPHONIES = [
  {
    id: 'celesta',
    name: 'Midnight Celesta',
    desc: 'Crystalline music-box chimes & warm string pad',
    tempoMs: 780,
    notes: [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99, 659.25, 523.25, 587.33, 493.88],
  },
  {
    id: 'waltz',
    name: 'Midnight Waltz Strings',
    desc: '3/4 grand ballroom waltz & velvet harmonic cello',
    tempoMs: 640,
    notes: [392.0, 493.88, 587.33, 659.25, 587.33, 493.88, 440.0, 523.25, 659.25, 783.99, 659.25, 523.25],
  },
  {
    id: 'harp',
    name: 'Starlight Royal Harp',
    desc: 'Ascending celestial pentatonic harp & gold overtones',
    tempoMs: 560,
    notes: [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 587.33, 659.25, 783.99],
  },
];

const RELATIONSHIP_THEMES = {
  'Lover / Soulmate': {
    atmosphereName: 'Crimson Velvet & Champagne Gold',
    skyCenter: '#2D0B18',
    skyMid: '#13060E',
    skyEdge: '#050305',
    aurora1: 'rgba(244, 63, 94, 0.25)',
    aurora2: 'rgba(253, 230, 138, 0.16)',
    rayColor: 'rgba(251, 113, 133, 0.16)',
    ringColor: 'rgba(253, 164, 175, 0.18)',
    bokehColor: 'rgba(244, 63, 94, 0.14)',
    particlePrimary: [253, 224, 171],
    particleSecondary: [255, 250, 245],
    fireworkPalette: ['#FB7185', '#FDE68A', '#F43F5E', '#FFFBEB'],
    glowHex: '#FB7185',

  },
  'Crush (Bold Confession)': {
    atmosphereName: 'Midnight Amethyst & Starlight',
    skyCenter: '#260C3A',
    skyMid: '#10061C',
    skyEdge: '#040307',
    aurora1: 'rgba(217, 70, 239, 0.25)',
    aurora2: 'rgba(251, 146, 60, 0.16)',
    rayColor: 'rgba(232, 121, 249, 0.16)',
    ringColor: 'rgba(232, 121, 249, 0.18)',
    bokehColor: 'rgba(192, 38, 211, 0.14)',
    particlePrimary: [245, 208, 254],
    particleSecondary: [255, 251, 235],
    fireworkPalette: ['#E879F9', '#FDBA74', '#D4AF37', '#FAF5FF'],
    glowHex: '#E879F9',

  },
  'Family / Parents': {
    atmosphereName: 'Emerald Velvet & Champagne Gold',
    skyCenter: '#1E1A09',
    skyMid: '#0A1912',
    skyEdge: '#040505',
    aurora1: 'rgba(16, 185, 129, 0.24)',
    aurora2: 'rgba(245, 158, 11, 0.18)',
    rayColor: 'rgba(251, 191, 36, 0.15)',
    ringColor: 'rgba(252, 211, 77, 0.18)',
    bokehColor: 'rgba(245, 158, 11, 0.14)',
    particlePrimary: [253, 230, 138],
    particleSecondary: [236, 253, 245],
    fireworkPalette: ['#FBBF24', '#34D399', '#FDE68A', '#FFFBEB'],
    glowHex: '#34D399',

  },
  'Ride-or-Die Best Friend': {
    atmosphereName: 'Midnight Sapphire & Champagne Gold',
    skyCenter: '#0A2342',
    skyMid: '#060F1E',
    skyEdge: '#030508',
    aurora1: 'rgba(56, 189, 248, 0.25)',
    aurora2: 'rgba(250, 204, 21, 0.15)',
    rayColor: 'rgba(56, 189, 248, 0.16)',
    ringColor: 'rgba(125, 211, 252, 0.18)',
    bokehColor: 'rgba(14, 165, 233, 0.14)',
    particlePrimary: [186, 230, 253],
    particleSecondary: [255, 251, 235],
    fireworkPalette: ['#38BDF8', '#FDE047', '#818CF8', '#F0F9FF'],
    glowHex: '#38BDF8',

  },
  'VIP / Mentor': {
    atmosphereName: 'Obsidian & Sovereign 24K Gold',
    skyCenter: '#241C0D',
    skyMid: '#0B0C12',
    skyEdge: '#040406',
    aurora1: 'rgba(212, 175, 55, 0.24)',
    aurora2: 'rgba(253, 230, 138, 0.15)',
    rayColor: 'rgba(253, 230, 138, 0.16)',
    ringColor: 'rgba(212, 175, 55, 0.22)',
    bokehColor: 'rgba(212, 175, 55, 0.13)',
    particlePrimary: [253, 230, 138],
    particleSecondary: [248, 250, 252],
    fireworkPalette: ['#FDE68A', '#D4AF37', '#E2E8F0', '#FFFBEB'],
    glowHex: '#D4AF37',

  },
};

const SECONDARY_UI = {
  en: {
    label: 'Add a second feeling?',
    opt: '(optional, max 1)',
    hint: 'Both feelings will blend into one monument. Tap again to remove.',
    sorryGreeting: 'With sincere apologies',
    settledSorry: 'Your sincere apology and gentle wish are sealed inside. Here is your private vault link:',
    mintedSorry: 'Private Tribute Ready for',
    mintedDefault: 'Monument Ready for',
  },
  'hi-Latn': {
    label: 'Saath mein ek aur feeling?',
    opt: '(optional, sirf 1)',
    hint: 'Dono feelings ek hi card mein milengi. Hatane ke liye dobara tap karein.',
    sorryGreeting: 'Maafi ke saath',
    settledSorry: 'Aapki sachchi maafi aur soft wish seal ho chuki hai. Niche aapka private vault link hai:',
    mintedSorry: 'Private Tribute Tayyar —',
    mintedDefault: 'Monument Tayyar —',
  },
  hi: {
    label: 'साथ में एक और एहसास?',
    opt: '(वैकल्पिक, अधिकतम 1)',
    hint: 'दोनों एहसास एक ही कार्ड में जुड़ेंगे। हटाने के लिए दोबारा टैप करें।',
    sorryGreeting: 'माफ़ी के साथ',
    settledSorry: 'आपकी सच्ची माफ़ी और कोमल शुभकामना सुरक्षित हो गई है। नीचे आपका निजी वॉल्ट लिंक है:',
    mintedSorry: 'निजी ट्रिब्यूट तैयार —',
    mintedDefault: 'मोन्यूमेंट तैयार —',
  },
  es: {
    label: '¿Añadir otro sentimiento?',
    opt: '(opcional, máx. 1)',
    hint: 'Ambos sentimientos se unirán en un solo tributo. Toca de nuevo para quitarlo.',
    sorryGreeting: 'Con mis disculpas',
    settledSorry: 'Tu disculpa sincera ya está sellada. Aquí tienes tu enlace privado:',
    mintedSorry: 'Tributo Privado Listo para',
    mintedDefault: 'Monumento Listo para',
  },
  fr: {
    label: 'Ajouter un autre sentiment ?',
    opt: '(optionnel, max 1)',
    hint: 'Les deux sentiments seront réunis dans un seul hommage. Appuyez à nouveau pour retirer.',
    sorryGreeting: 'Avec mes excuses',
    settledSorry: 'Vos excuses sincères sont scellées. Voici votre lien privé :',
    mintedSorry: 'Hommage Privé Prêt pour',
    mintedDefault: 'Monument Prêt pour',
  },
};

function secUi(locale) {
  return SECONDARY_UI[locale] || SECONDARY_UI.en;
}

function isApologyCard(primary, secondary) {
  return primary === 'sorry' || secondary === 'sorry';
}

function softGreeting(locale, primary, secondary) {
  return isApologyCard(primary, secondary) ? secUi(locale).sorryGreeting : null;
}

function dualOccasionCopy(locale, primary, secondary) {
  const primaryLabel = occasionLabel(primary, locale);
  const secondaryLabel = occasionLabel(secondary, locale);
  const copy = {
    en: {
      letter: `This tribute celebrates ${primaryLabel} and ${secondaryLabel} together.`,
      early: `I couldn't wait to celebrate ${primaryLabel} with you, and I wanted to make ${secondaryLabel} special too.`,
    },
    hi: {
      letter: `यह ट्रिब्यूट ${primaryLabel} और ${secondaryLabel}—दोनों की खुशी साथ मनाता है।`,
      early: `दिल चाहता था कि ${primaryLabel} की खुशी अभी आपके साथ बाँटूँ—और ${secondaryLabel} को भी खास बनाऊँ।`,
    },
    'hi-Latn': {
      letter: `Yeh tribute ${primaryLabel} aur ${secondaryLabel} dono ki khushi saath manata hai.`,
      early: `Dil chahta tha ki ${primaryLabel} ki khushi abhi aapke saath baantun—aur ${secondaryLabel} ko bhi khaas banaun.`,
    },
    es: {
      letter: `Este homenaje celebra contigo ${primaryLabel} y ${secondaryLabel}.`,
      early: `No quise esperar para celebrar ${primaryLabel} contigo; también quería hacer especial ${secondaryLabel}.`,
    },
    fr: {
      letter: `Cet hommage célèbre avec vous ${primaryLabel} et ${secondaryLabel}.`,
      early: `Je ne voulais pas attendre pour célébrer ${primaryLabel} avec vous ; je voulais aussi célébrer ${secondaryLabel}.`,
    },
  };
  return copy[locale] || copy.en;
}

// New Year 2027: midnight obsidian, champagne gold and golden fireworks.
// Only colours are overridden, so every relationship keeps its own layout and copy.
const NEW_YEAR_THEME = {
  atmosphereName: 'Midnight Obsidian & Champagne Gold',
  skyCenter: '#17120A',
  skyMid: '#080910',
  skyEdge: '#020204',
  aurora1: 'rgba(212, 175, 55, 0.2)',
  aurora2: 'rgba(247, 231, 180, 0.12)',
  rayColor: 'rgba(247, 231, 180, 0.14)',
  ringColor: 'rgba(212, 175, 55, 0.22)',
  bokehColor: 'rgba(247, 231, 180, 0.12)',
  particlePrimary: [247, 231, 180],
  particleSecondary: [255, 250, 240],
  fireworkPalette: ['#F7E7B4', '#D4AF37', '#FDE68A', '#FFFBEB', '#C9A24B'],
  glowHex: '#D4AF37',
};

function getRelationshipTheme(rel, occasionId) {
  const base = RELATIONSHIP_THEMES[rel] || RELATIONSHIP_THEMES['Lover / Soulmate'];
  return occasionId === 'new_year' ? { ...base, ...NEW_YEAR_THEME } : base;
}

function getSymphonyConfig(symphonyId) {
  return SYMPHONIES.find((s) => s.id === symphonyId) || SYMPHONIES[0];
}

const NEW_YEAR_YEAR = 2027;
const NEW_YEAR_DEFAULT_DATE = `January 1, ${NEW_YEAR_YEAR}`;

function getNewYearClock(now = new Date()) {
  const midnight = new Date(NEW_YEAR_YEAR, 0, 1, 0, 0, 0);
  const windowEnd = new Date(NEW_YEAR_YEAR, 0, 2, 23, 59, 59);

  if (now < midnight) {
    const diffMs = midnight.getTime() - now.getTime();
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);
    return {
      isBefore: true,
      isNewYearDay: false,
      days,
      hours,
      minutes,
      seconds,
      badgeText: `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s until New Year ${NEW_YEAR_YEAR}`,
    };
  }

  if (now <= windowEnd) {
    return {
      isBefore: false,
      isNewYearDay: true,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      badgeText: `January 1 • Happy New Year ${NEW_YEAR_YEAR}`,
    };
  }

  return {
    isBefore: false,
    isNewYearDay: false,
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    badgeText: `New Year ${NEW_YEAR_YEAR} • Eternal Keepsake Edition`,
  };
}

const STAR_DEDICATIONS = [
  'Lyra • Vega Zenith',
  'Orion • Alnilam Crown',
  'Cygnus • Northern Cross',
  'Cassiopeia • Royal Arch',
  'Ursa Minor • Polaris North',
];

const POETIC_TRIBUTES = {
  'Lover / Soulmate': [
    'In a world crowded with fleeting promises and passing seasons, I wanted the turning of this year to hold an unbreakable monument to what you mean to me. Loving you has turned quiet evenings into the finest chapters of my life—you are my sanctuary, my certainty, and my favorite beginning.',
    'Every light across the midnight sky is a quiet reminder of the warmth, grace, and certainty you bring into my world without ever asking for anything in return. Consider this bespoke celestial monument a permanent vow: as 2027 begins, wherever time and distance take us, my heart stays yours.',
    'Some people spend a lifetime searching for a place that feels like home; I found mine the very second you walked into my life. Happy New Year 2027 to the soul who turns ordinary days into gold and makes every tomorrow worth waiting for.',
  ],
  'Crush (Bold Confession)': [
    'I am done keeping quiet about how extraordinary you are. As 2027 begins, instead of an ordinary message that disappears in seconds, I commissioned a permanent monument to leave no doubt: you have captivated my mind, elevated my days, and become my favorite thought.',
    'A casual greeting felt far too small for the way the room changes the moment you walk in. Consider this encrypted New Year tribute my boldest confession—you stand apart from everyone I have ever known, and I wanted you to have proof of how deeply that is true.',
    'If courage has a season, let it be the first light of a new year. While others send ordinary greetings, I wanted to carve your name into something unmistakable and lasting—so you know, without hesitation, how rare and unforgettable you are to me.',
  ],
  'Family / Parents': [
    'Everything I have built and everything I aspire to become stands on the quiet sacrifices, strength, and unconditional devotion you have given me year after year. Happy New Year 2027—may this permanent monument honor the dignity and grace with which you hold our family together.',
    'No ordinary gift could repay the shelter, patience, and unwavering belief you have poured into my journey. As the new year begins, I wanted to mint an enduring token of gratitude for the people who gave me both my roots and the courage to reach the stars.',
    'Through every season and every storm, your love has remained my unshakable anchor. Wishing you a radiant New Year 2027 filled with the same peace, pride, and warmth you have selflessly given to all of us every single day.',
  ],
  'Ride-or-Die Best Friend': [
    'Through chaos, late-night breakthroughs, and victories nobody else saw coming, you have stood beside me without flinching once. Happy New Year 2027 to the one friend whose loyalty is rarer, and worth infinitely more, than gold.',
    'True loyalty is rare enough to deserve its own monument. Thank you for showing up when it mattered, speaking the truth when it was hard, and turning the toughest chapters into legendary memories—here is to conquering many more years together.',
    'Some bonds are chosen family in the truest sense of the word. This bespoke New Year tribute is dedicated to the person who backed my dreams from day one—may your year ahead be as extraordinary as your loyalty.',
  ],
  'VIP / Mentor': [
    'Rarely do we cross paths with someone whose vision, integrity, and generosity permanently elevate everyone fortunate enough to learn from them. Happy New Year 2027—this bespoke monument honors the lasting impact of your guidance and leadership.',
    'True excellence leaves a signature long after the season passes. Thank you for setting a standard that inspires courage, clarity, and resilience—wishing you a distinguished New Year 2027 and a year of remarkable milestones ahead.',
    'In recognition of wisdom shared without hesitation and leadership that builds others up, please accept this cryptographically minted New Year monument with deepest respect and enduring gratitude.',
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
          <stop offset="68%" stopColor="#D4AF37" />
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
  return Math.min(EDITABLE_MAX_USD, Math.max(MIN_USD, num));
}

function getTierConfig(amountUsd) {
  const amt = Math.max(MIN_USD, Number(amountUsd) || MIN_USD);
  if (amt >= 5000) {
    return {
      tier: 4,
      code: 'TIER IV • ETERNITY BESPOKE',
      name: 'Eternity Bespoke',
      accent: '#FDE68A',
      badgeBg: 'rgba(253, 230, 138, 0.16)',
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
      badgeBg: 'rgba(56, 189, 248, 0.16)',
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
      badgeBg: 'rgba(16, 185, 129, 0.16)',
      borderColor: 'rgba(16, 185, 129, 0.45)',
      sealLabel: 'Emerald & Champagne Crest',
      visualDesc: 'Northern Lights Ribbons + Champagne Stardust + Celesta & String Pad',
    };
  }
  return {
    tier: 1,
    code: 'TIER I • SOVEREIGN GOLD',
    name: 'Sovereign Gold',
    accent: '#D4AF37',
    badgeBg: 'rgba(212, 175, 55, 0.16)',
    borderColor: 'rgba(212, 175, 55, 0.45)',
    sealLabel: 'Embossed 24K Gold Wax Seal',
    visualDesc: '24K Champagne Stardust + Midnight North Star + Solo Celesta Chimes',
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

function buildLuxuryInvitationText({
  recipientName,
  senderName,
  starAlignment,
  serialId,
  shareUrl,
  isBeforeNewYear,
  occasionId = 'new_year',
  locale = 'en',
}) {
  const occTitle = occasionInviteTitle(occasionId, locale);
  const nyT = makeT(locale);
  const mark = occasionId === 'new_year' ? '🥂' : '✨';
  const excitementLine = isBeforeNewYear
    ? `✨ "${nyT.ny_early_note}"`
    : `${mark} "${greetingFor(occasionId, locale)}! May this bespoke celestial monument shine for you forever."`;

  return [
    `${mark}✨ *ÉTOILE PRIVÉE • ${occTitle}* ✨${mark}`,
    ``,
    `For *${recipientName}* — From *${senderName}*`,
    occasionId === 'new_year' ? `✦ *${nyT.ny_invite_headline}*` : null,
    starAlignment ? `✦ Star Dedication: *${starAlignment}*` : null,
    serialId ? `✦ Verified Vault Deed: *#${serialId}*` : null,
    ``,
    excitementLine,
    ``,
    `Tap below to break the 24K Gold Wax Seal & unveil your private experience:`,
    `${shareUrl}`,
  ]
    .filter(Boolean)
    .join('\n');
}

function drawCrestOnCanvas(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Outer gold medallion ring
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Crown silhouette above star
  ctx.fillStyle = '#FDE68A';
  ctx.beginPath();
  ctx.moveTo(-14, -22);
  ctx.lineTo(-9, -31);
  ctx.lineTo(0, -25);
  ctx.lineTo(9, -31);
  ctx.lineTo(14, -22);
  ctx.closePath();
  ctx.fill();

  // 4-point Polaris star
  ctx.fillStyle = '#D4AF37';
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(5, -5);
  ctx.lineTo(24, 0);
  ctx.lineTo(5, 5);
  ctx.lineTo(0, 24);
  ctx.lineTo(-5, 5);
  ctx.lineTo(-24, 0);
  ctx.lineTo(-5, -5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFBEB';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function CelestialStageCanvas({
  tier,
  relationship,
  recipientName,
  senderName,
  burstTrigger,
  wishTrigger = 0,
  onCanvasTap,
  showMonogram = true,
  occasionId,
  skyTitle = 'Tap anywhere on the midnight sky to launch golden fireworks',
}) {
  const canvasRef = useRef(null);
  const sizeRef = useRef({ w: 600, h: 560, dpr: 1, isMobile: false });
  const fireworksRef = useRef([]);
  const particlesRef = useRef([]);
  const bokehOrbsRef = useRef([]);
  const constellationRef = useRef([]);
  const meteorsRef = useRef([]);

   const relTheme = useMemo(() => getRelationshipTheme(relationship, occasionId), [relationship, occasionId]);
  const isNewYear = occasionId === 'new_year';
  // New Year stardust honours prefers-reduced-motion: the sky stays still and fireworks only fire on tap.
  const reduceMotion = useMemo(
    () =>
      isNewYear &&
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [isNewYear]
  );

  const spawnFirework = useCallback(
    (x, y, width, height) => {
      const cx = x ?? width * (0.2 + Math.random() * 0.6);
      const cy = y ?? height * (0.14 + Math.random() * 0.35);
      const palette = relTheme.fireworkPalette;
      const isMob = sizeRef.current.isMobile;
      const count = isMob ? (tier >= 4 ? 28 : 20) : tier >= 4 ? 46 : 32;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
        const speed = 1.3 + Math.random() * 3.1;
        fireworksRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.016 + Math.random() * 0.012,
          color: palette[i % palette.length],
          size: 1.6 + Math.random() * 1.6,
        });
      }
    },
    [tier, relTheme]
  );

  // Champagne-gold confetti (falls with gravity; drawn as small rotating strips).
  const spawnConfetti = useCallback(
    (width, height) => {
      const palette = relTheme.fireworkPalette;
      const total = sizeRef.current.isMobile ? 46 : 90;
      for (let i = 0; i < total; i++) {
        fireworksRef.current.push({
          x: Math.random() * width,
          y: -10 - Math.random() * height * 0.25,
          vx: (Math.random() - 0.5) * 1.6,
          vy: 1.2 + Math.random() * 2.2,
          alpha: 1,
          decay: 0.004 + Math.random() * 0.004,
          color: palette[i % palette.length],
          size: 2 + Math.random() * 2.4,
          confetti: true,
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 0.3,
        });
      }
    },
    [relTheme]
  );

  useEffect(() => {
    if (burstTrigger > 0) {
      const { w, h } = sizeRef.current;
      spawnFirework(w * 0.3, h * 0.24, w, h);
      const timers = [
        setTimeout(() => {
          spawnFirework(w * 0.7, h * 0.22, w, h);
        }, 170),
      ];
      if (isNewYear && !reduceMotion) {
        // Grand New Year finale: four more golden bursts plus a confetti shower.
        [
          [0.5, 0.18, 360],
          [0.15, 0.34, 560],
          [0.85, 0.32, 740],
          [0.5, 0.3, 940],
        ].forEach(([fx, fy, delay]) => {
          timers.push(setTimeout(() => spawnFirework(w * fx, h * fy, w, h), delay));
        });
        timers.push(setTimeout(() => spawnConfetti(w, h), 300));
      }
      return () => timers.forEach(clearTimeout);
    }
  }, [burstTrigger, spawnFirework, spawnConfetti, isNewYear, reduceMotion]);

  useEffect(() => {
    if (wishTrigger > 0) {
      const { w, h } = sizeRef.current;
      meteorsRef.current.push({
        x: w * 0.12,
        y: h * 0.18,
        vx: 8.5,
        vy: 2.6,
        life: 1.35,
        isWish: true,
      });
      spawnFirework(w * 0.5, h * 0.2, w, h);
    }
  }, [wishTrigger, spawnFirework]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    let animId;
    let frame = 0;

    const updateDimensions = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const isMobile = window.innerWidth < 768;
      const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);
      sizeRef.current = { w: rect.width, h: rect.height, dpr, isMobile };
      canvas.width = Math.floor(rect.width * dpr);
      canvas.height = Math.floor(rect.height * dpr);
    };

    updateDimensions();
    let resizeObserver;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(updateDimensions);
      resizeObserver.observe(canvas);
    } else {
      window.addEventListener('resize', updateDimensions);
    }

    const isMobInit = window.innerWidth < 768;
    const particleCount = isMobInit
      ? tier === 1
        ? 75
        : tier === 2
        ? 105
        : tier === 3
        ? 130
        : 155
      : tier === 1
      ? 125
      : tier === 2
      ? 190
      : tier === 3
      ? 245
      : 295;

    particlesRef.current = Array.from({ length: particleCount }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.1 + Math.random() * 2.4,
      vy: 0.00045 + Math.random() * 0.0012,
      vx: (Math.random() - 0.5) * 0.0005,
      phase: Math.random() * Math.PI * 2,
      primary: idx % 2 === 0,
       isSparkle: idx % 3 === 0,
    }));

    const bokehCount = isMobInit ? 7 : 12;
    bokehOrbsRef.current = Array.from({ length: bokehCount }, (_, idx) => ({
      x: idx % 2 === 0 ? Math.random() * 0.28 : 0.72 + Math.random() * 0.28,
      y: Math.random(),
      r: isMobInit ? 26 + Math.random() * 34 : 38 + Math.random() * 52,
      vy: -0.00025 - Math.random() * 0.00035,
      phase: Math.random() * Math.PI * 2,
    }));

    constellationRef.current = [
      { x: 0.1, y: 0.14, r: 2.3 },
      { x: 0.21, y: 0.09, r: 2.8 },
      { x: 0.34, y: 0.16, r: 2.1 },
      { x: 0.46, y: 0.1, r: 2.5 },
      { x: 0.63, y: 0.11, r: 2.4 },
      { x: 0.78, y: 0.15, r: 2.9 },
      { x: 0.9, y: 0.1, r: 2.2 },
      { x: 0.12, y: 0.48, r: 2.4 },
      { x: 0.88, y: 0.46, r: 2.5 },
      { x: 0.16, y: 0.82, r: 2.3 },
      { x: 0.84, y: 0.84, r: 2.6 },
      { x: 0.5, y: 0.89, r: 2.3 },
    ];

    const render = () => {
      if (!reduceMotion) frame++;
      const { w, h, dpr, isMobile } = sizeRef.current;
      ctx.save();
      ctx.scale(dpr, dpr);

      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.3, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.88);
      bgGrad.addColorStop(0, relTheme.skyCenter);
      bgGrad.addColorStop(0.58, relTheme.skyMid);
      bgGrad.addColorStop(1, relTheme.skyEdge);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const horizonGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
      horizonGrad.addColorStop(0, 'rgba(212, 175, 55, 0)');
      horizonGrad.addColorStop(1, 'rgba(212, 175, 55, 0.11)');
      ctx.fillStyle = horizonGrad;
      ctx.fillRect(0, h * 0.76, w, h * 0.24);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      const baseRadius = Math.min(w, h) * 0.43;
      ctx.strokeStyle = relTheme.ringColor;
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.save();
      ctx.rotate(frame * 0.0012);
      ctx.setLineDash([6, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius * 1.18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      for (let t = 0; t < 12; t++) {
        const ang = (Math.PI * 2 * t) / 12 + frame * 0.0008;
        const r1 = baseRadius * 0.97;
        const r2 = baseRadius * 1.03;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
        ctx.lineTo(Math.cos(ang) * r2, Math.sin(ang) * r2);
        ctx.stroke();
      }
      ctx.restore();

      bokehOrbsRef.current.forEach((orb) => {
        if (!reduceMotion) orb.y += orb.vy;
        if (orb.y < -0.1) orb.y = 1.1;
        const ox = orb.x * w;
        const oy = orb.y * h;
        const pulse = 0.75 + Math.sin(frame * 0.02 + orb.phase) * 0.25;
        const bGrad = ctx.createRadialGradient(ox, oy, 2, ox, oy, orb.r);
        bGrad.addColorStop(0, relTheme.bokehColor);
        bGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = pulse;
        ctx.fillStyle = bGrad;
        ctx.beginPath();
        ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (tier >= 2) {
        const stepX = isMobile ? 36 : 24;
        for (let band = 0; band < 3; band++) {
          ctx.beginPath();
          const baseY = h * (0.16 + band * 0.16);
          ctx.moveTo(0, baseY);
          for (let x = 0; x <= w; x += stepX) {
            const wave =
              Math.sin(x * 0.008 + frame * 0.015 + band) * 26 +
              Math.cos(x * 0.015 - frame * 0.01) * 14;
            ctx.lineTo(x, baseY + wave);
          }
          ctx.lineTo(w, baseY + 85);
          ctx.lineTo(0, baseY + 85);
          ctx.closePath();
          const auroraGrad = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 85);
          auroraGrad.addColorStop(0, relTheme.aurora1);
          auroraGrad.addColorStop(0.5, relTheme.aurora2);
          auroraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = auroraGrad;
          ctx.fill();
        }
      }

      if (tier >= 3) {
        ctx.save();
        ctx.translate(w * 0.5, h * 0.36);
        const rayCount = tier >= 4 ? 12 : 8;
        for (let i = 0; i < rayCount; i++) {
          const angle = (Math.PI * 2 * i) / rayCount + frame * 0.0025;
          ctx.save();
          ctx.rotate(angle);
          const rayGrad = ctx.createLinearGradient(0, 0, 0, h * 0.62);
          rayGrad.addColorStop(0, relTheme.rayColor);
          rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(-10, 0);
          ctx.lineTo(10, 0);
          ctx.lineTo(44, h * 0.62);
          ctx.lineTo(-44, h * 0.62);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      const cStars = constellationRef.current;
      ctx.strokeStyle = relTheme.ringColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const s1 = cStars[i];
        const s2 = cStars[i + 1];
        ctx.moveTo(s1.x * w, s1.y * h);
        ctx.lineTo(s2.x * w, s2.y * h);
      }
      ctx.stroke();

      cStars.forEach((st, idx) => {
        const pulse = 0.65 + Math.sin(frame * 0.045 + idx) * 0.35;
        const sx = st.x * w;
        const sy = st.y * h;
        ctx.beginPath();
        ctx.arc(sx, sy, st.r * 3.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${relTheme.particlePrimary.join(',')}, ${0.16 * pulse})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(255, 251, 235, ${0.82 * pulse})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(sx - st.r * 2.8, sy);
        ctx.lineTo(sx + st.r * 2.8, sy);
        ctx.moveTo(sx, sy - st.r * 2.8);
        ctx.lineTo(sx, sy + st.r * 2.8);
        ctx.stroke();
      });

      if (tier >= 4 && showMonogram) {
        const emblem = getInitials(recipientName, senderName);
        ctx.save();
        const pulse = 0.8 + Math.sin(frame * 0.04) * 0.2;
        ctx.font = isMobile ? '600 22px Georgia, serif' : '600 28px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = `rgba(254, 243, 199, ${0.92 * pulse})`;
        ctx.fillText(emblem, w * 0.5, isMobile ? 64 : 74);

        ctx.font = '600 9px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(212, 175, 55, 0.88)';
        ctx.fillText('ETERNITY CONSTELLATION MONOGRAM', w * 0.5, isMobile ? 80 : 92);
        ctx.restore();

        if (!reduceMotion && Math.random() < (isMobile ? 0.03 : 0.045)) {
          meteorsRef.current.push({
            x: Math.random() * w * 0.8,
            y: Math.random() * h * 0.25,
            vx: 5.5 + Math.random() * 3,
            vy: 2.8 + Math.random() * 1.8,
            life: 1,
          });
        }
      }

      if (!reduceMotion && tier >= 3 && frame % (tier >= 4 ? 100 : 145) === 0) {
        spawnFirework(undefined, undefined, w, h);
      }

      meteorsRef.current = meteorsRef.current.filter((m) => m.life > 0.02);
      meteorsRef.current.forEach((m) => {
        m.x += m.vx;
        m.y += m.vy;
        m.life *= m.isWish ? 0.965 : 0.94;
        const tailMult = m.isWish ? 16 : 10;
        const grad = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * tailMult, m.y - m.vy * tailMult);
        grad.addColorStop(0, `rgba(255, 251, 235, ${Math.min(1, m.life)})`);
        grad.addColorStop(0.4, `rgba(253, 230, 138, ${Math.min(0.8, m.life * 0.8)})`);
        grad.addColorStop(1, 'rgba(253, 230, 138, 0)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = m.isWish ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(m.x - m.vx * tailMult, m.y - m.vy * tailMult);
        ctx.stroke();
      });

      const [pR, pG, pB] = relTheme.particlePrimary;
      const [sR, sG, sB] = relTheme.particleSecondary;
      particlesRef.current.forEach((p) => {
        if (!reduceMotion) {
          // New Year: champagne-bubble stardust drifts upward; other occasions keep the gentle downward drift.
          p.y += isNewYear ? -p.vy * 0.75 : p.vy;
          p.x += p.vx + Math.sin(frame * 0.015 + p.phase) * 0.00035;
        }
        if (p.y > 1) {
          p.y = -0.02;
          p.x = Math.random();
        }
        if (p.y < -0.03) {
          p.y = 1.02;
          p.x = Math.random();
        }
        if (p.x > 1) p.x = 0;
        if (p.x < 0) p.x = 1;

        const px = p.x * w;
        const py = p.y * h;
        const twinkle = 0.55 + Math.sin(frame * 0.05 + p.phase) * 0.45;

        if (p.isSparkle && p.r > 2.2) {
          // Four-point champagne-gold glint (replaces the old cross-shaped flake).
          const arm = p.r * 1.7;
          const waist = arm * 0.22;
          ctx.fillStyle = `rgba(255, 244, 214, ${twinkle * 0.9})`;
          ctx.beginPath();
          ctx.moveTo(px, py - arm);
          ctx.lineTo(px + waist, py - waist);
          ctx.lineTo(px + arm, py);
          ctx.lineTo(px + waist, py + waist);
          ctx.lineTo(px, py + arm);
          ctx.lineTo(px - waist, py + waist);
          ctx.lineTo(px - arm, py);
          ctx.lineTo(px - waist, py - waist);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fillStyle = p.primary
            ? `rgba(${pR}, ${pG}, ${pB}, ${twinkle})`
            : `rgba(${sR}, ${sG}, ${sB}, ${twinkle * 0.92})`;
          ctx.fill();
        }
      });

      fireworksRef.current = fireworksRef.current.filter((fw) => fw.alpha > 0.03);
      fireworksRef.current.forEach((fw) => {
        fw.x += fw.vx;
        fw.y += fw.vy;
        fw.vy += 0.035;
        fw.vx *= 0.985;
        fw.alpha -= fw.decay;

        const a = Math.max(0, fw.alpha);
        if (fw.confetti) {
          fw.rot += fw.vrot;
          ctx.globalAlpha = a;
          ctx.fillStyle = fw.color;
          ctx.save();
          ctx.translate(fw.x, fw.y);
          ctx.rotate(fw.rot);
          ctx.fillRect(-fw.size, -fw.size * 0.45, fw.size * 2, fw.size * 0.9);
          ctx.restore();
          return;
        }
        ctx.globalAlpha = a * 0.28;
        ctx.fillStyle = fw.color;
        ctx.beginPath();
        ctx.arc(fw.x, fw.y, fw.size * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(fw.x, fw.y, fw.size, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      ctx.restore();
      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(animId);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', updateDimensions);
      }
    };
  }, [tier, relTheme, recipientName, senderName, spawnFirework, showMonogram, isNewYear, reduceMotion]);

  const handleTap = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    spawnFirework(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
    if (onCanvasTap) onCanvasTap();
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleTap}
       title={skyTitle}
      className="absolute inset-0 w-full h-full cursor-pointer touch-manipulation"
    />
  );
}

function isInAppBrowser() {
  const ua = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
  return /FBAN|FBAV|Instagram|WhatsApp|Line\/|Twitter|MicroMessenger/i.test(ua);
}

function VoiceNoteRecorder({
  token,
  hasAudio,
  onSaved,
  onUploadState,
  translations,
  stageOnly = false,
  disabled = false,
  initialBlob = null,
  onStage,
}) {
  const [phase, setPhase] = useState(initialBlob ? (stageOnly ? 'done' : 'ready') : 'idle'); // idle | recording | ready | busy | done
  const [secs, setSecs] = useState(0);
  const [msg, setMsg] = useState('');
  const [blob, setBlob] = useState(initialBlob);
  const [uploadedAsset, setUploadedAsset] = useState(null);
  const recRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const mimeRef = useRef('');
  const streamRef = useRef(null);

  const stopRecording = () => {
    clearInterval(timerRef.current);
    if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
  };

  useEffect(() => {
    return () => {
      clearInterval(timerRef.current);
      if (recRef.current && recRef.current.state !== 'inactive') recRef.current.stop();
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const start = async () => {
    setMsg('');
    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMsg('Is browser mein voice recording nahi chalti. Chrome ya Safari mein kholein.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find(
        (t) => MediaRecorder.isTypeSupported?.(t)
      );
      const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      mimeRef.current = rec.mimeType || type || 'audio/webm';
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        setBlob(new Blob(chunksRef.current, { type: mimeRef.current }));
        setUploadedAsset(null);
        setPhase('ready');
        onUploadState?.('queued');
      };
      recRef.current = rec;
      rec.start();
      setSecs(0);
      setPhase('recording');
      let n = 0;
      timerRef.current = setInterval(() => {
        n += 1;
        setSecs(n);
        if (n >= 20) stopRecording();
      }, 1000);
    } catch {
      setMsg('Microphone permission was denied.');
    }
  };

  const upload = async () => {
    if (!blob) return;
    if (blob.size > 3 * 1024 * 1024) {
      setMsg(translations.media_voice_size_error);
      return;
    }
    if (stageOnly) {
      await onStage?.(blob);
      onUploadState?.('queued');
      setPhase('done');
      setMsg('');
      return;
    }
    setPhase('busy');
    onUploadState?.('uploading');
    setMsg('');
    const key = getOwnerKey();
    const encToken = encodeURIComponent(token);
    try {
      let asset = uploadedAsset;
      if (!asset?.secure_url) {
        const signRes = await fetch(`${API_URL}/api/tributes/${encToken}/audio-sign`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key }),
        });
        const sign = await signRes.json().catch(() => ({}));
        if (!signRes.ok) throw new Error(sign.detail || 'Could not start voice upload.');

        const ext = mimeRef.current.includes('mp4') ? 'mp4' : 'webm';
        const form = new FormData();
        form.append('file', blob, `voice.${ext}`);
        appendCloudinarySignedParams(form, sign);
        asset = await uploadCloudinaryFile(
          `https://api.cloudinary.com/v1_1/${sign.cloud_name}/video/upload`,
          form,
          undefined,
          45000
        );
        setUploadedAsset(asset);
      }

      const saveRes = await fetch(`${API_URL}/api/tributes/${encToken}/audio`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, url: asset.secure_url }),
      });
      if (!saveRes.ok) throw new Error('Voice note uploaded but could not be linked. Try again.');

      onSaved(asset.secure_url);
      onUploadState?.('attached');
      setPhase('done');
      setMsg(translations.media_voice_attached);
    } catch (err) {
      setPhase('ready');
      onUploadState?.('failed');
      setMsg(err.message || 'Voice upload failed.');
    }
  };

  const [previewUrl, setPreviewUrl] = useState('');
  useEffect(() => {
    if (!blob) {
      setPreviewUrl('');
      return undefined;
    }
    const url = URL.createObjectURL(blob);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [blob]);

  if (hasAudio || (phase === 'done' && !stageOnly)) {
    return <p className="text-xs text-emerald-300">{translations.media_voice_attached}</p>;
  }

  if (isInAppBrowser()) {
    return (
      <p className="text-xs text-[#FDE68A]">
        Ye link WhatsApp ya Instagram ke andar khula hai, aur yahan mic kaam nahi karta. Upar ke menu se "Open in Chrome" ya "Open in Safari" chunein, phir voice note record karein.
      </p>
    );
  }

  return (
    <div>
      {stageOnly && phase === 'done' && blob && (
        <div className="flex items-center gap-2">
          <audio controls src={previewUrl} className="h-9 min-w-0 flex-1" />
          <button
            type="button"
            disabled={disabled}
            onClick={async () => {
              try {
                await onStage?.(null);
                setBlob(null);
                setPhase('idle');
                setMsg('');
                onUploadState?.(null);
              } catch (error) {
                setMsg(error.message || 'Could not remove the voice note.');
              }
            }}
            className="rounded-lg border border-rose-300/25 px-2.5 py-1.5 text-xs text-rose-200"
          >
            {translations.media_remove}
          </button>
        </div>
      )}
      {phase === 'idle' && (
        <button
          type="button"
          disabled={disabled}
          onClick={start}
          className="w-full py-2 rounded-lg border border-[#D4AF37]/40 text-[#FDE68A] text-xs font-semibold hover:border-[#D4AF37] cursor-pointer"
        >
          {translations.media_voice_record}
        </button>
      )}
      {phase === 'recording' && (
        <div className="flex items-center gap-2">
          <span className="text-xs text-rose-300 animate-pulse">
            {translations.media_voice_recording.replace('{seconds}', String(secs))}
          </span>
          <button
            type="button"
            onClick={stopRecording}
            className="ml-auto px-3 py-1.5 rounded-lg bg-rose-500/80 text-white text-xs font-semibold cursor-pointer"
          >
            {translations.media_voice_stop}
          </button>
        </div>
      )}
      {(phase === 'ready' || phase === 'busy') && blob && (
        <div className="flex flex-col gap-2">
          <audio controls src={previewUrl} className="w-full h-9" />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={phase === 'busy' || disabled}
              onClick={() => upload().catch((error) => setMsg(error.message || 'Could not stage the voice note.'))}
              className="flex-1 py-2 rounded-lg bg-[#D4AF37] text-[#050507] text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {phase === 'busy' ? translations.media_voice_uploading : translations.media_voice_attach}
            </button>
            <button
              type="button"
              disabled={phase === 'busy'}
              onClick={() => {
                setBlob(null);
                setUploadedAsset(null);
                setPhase('idle');
                onUploadState?.(null);
              }}
              className="px-3 py-2 rounded-lg border border-[#D4AF37]/30 text-[#FAF6EE]/80 text-xs cursor-pointer disabled:opacity-60"
            >
              {translations.media_voice_rerecord}
            </button>
          </div>
        </div>
      )}
      {msg && <p className="text-xs text-[#FDE68A] mt-2">{msg}</p>}
    </div>
  );
}

function PreRevealExperience({
  questions,
  questionIndex,
  reaction,
  answerLocked,
  responses,
  moodOpen,
  mood,
  translations,
  onAnswer,
  onSkipQuestion,
  onSkipAll,
  onMood,
}) {
  const activeQuestion = questions[questionIndex];
  const activeResponse = responses[questionIndex];

  return (
    <>
      <style>{`
        @keyframes preRevealFloat {
          0%, 100% { transform: translateY(0); opacity: 0.55; }
          50% { transform: translateY(-7px); opacity: 1; }
        }
        .pre-reveal-float { animation: preRevealFloat 2.4s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .pre-reveal-float { animation: none; }
        }
      `}</style>
      <div className="relative z-10 max-w-md w-full rounded-2xl border border-[#D4AF37]/45 bg-[#050507]/75 backdrop-blur-md p-6 sm:p-8 text-left shadow-[0_16px_50px_rgba(0,0,0,0.4)]">
        <span
          className="pre-reveal-float absolute right-7 top-6 text-lg text-[#FDE68A]"
          aria-hidden="true"
        >
          {moodOpen ? '✨' : activeQuestion?.accentEmoji}
        </span>
        <span
          className="pre-reveal-float absolute left-7 top-12 text-xs text-[#D4AF37]/80"
          style={{ animationDelay: '0.5s' }}
          aria-hidden="true"
        >
          ✦
        </span>
        {moodOpen ? (
          <>
            <h3 className="min-h-20 pr-5 font-serif text-xl leading-relaxed text-[#FAF6EE] [text-shadow:0_2px_12px_rgba(0,0,0,0.9)]">
              {translations.pre_reveal_mood_question}
            </h3>
            <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {translations.pre_reveal_mood_options.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={mood === option}
                  onClick={() => onMood(option)}
                  disabled={answerLocked}
                  className={`rounded-xl border px-4 py-3 text-sm transition disabled:opacity-60 ${
                    mood === option
                      ? 'border-[#D4AF37]/80 bg-[#D4AF37]/15 text-[#FDE68A]'
                      : 'border-[#D4AF37]/35 bg-[#0A0B0F]/80 text-[#FAF6EE] hover:border-[#D4AF37] hover:bg-[#D4AF37]/10'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => onMood(null, true)}
              disabled={answerLocked}
              className="mt-4 w-full rounded-xl border border-[#D4AF37]/25 bg-[#0A0B0F]/45 px-4 py-2.5 text-xs text-[#FAF6EE]/70 transition hover:border-[#D4AF37]/45 hover:text-[#FDE68A] disabled:opacity-60"
            >
              {translations.pre_reveal_skip_question}
            </button>
          </>
        ) : (
          <>
            <p className="mb-5 text-[10px] uppercase tracking-[0.2em] text-[#D4AF37]">
              {translations.pre_reveal_progress
                .replace('{current}', String(questionIndex + 1))
                .replace('{total}', String(questions.length))}
            </p>
            <h3 className="min-h-20 pr-5 font-serif text-xl leading-relaxed text-[#FAF6EE] [text-shadow:0_2px_12px_rgba(0,0,0,0.9)]">
              {activeQuestion.question}
            </h3>
            {reaction && (
              <p
                className="mt-5 min-h-12 rounded-xl border border-[#D4AF37]/20 bg-[#D4AF37]/5 px-4 py-3 text-center font-serif text-sm italic text-[#FDE68A]"
                role="status"
                aria-live="polite"
              >
                {reaction}
                {activeResponse?.selectedOption && (
                  <span className="mt-1 block font-sans text-[11px] not-italic text-[#FAF6EE]/65">
                    {activeResponse.selectedOption}
                  </span>
                )}
              </p>
            )}
            {!reaction && (
              <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activeQuestion.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onAnswer(option)}
                    disabled={answerLocked}
                    className="rounded-xl border border-[#D4AF37]/35 bg-[#0A0B0F]/80 px-4 py-3 text-sm text-[#FAF6EE] transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/10 disabled:opacity-60"
                  >
                    {option}
                  </button>
                ))}
              </div>
            )}
            {!reaction && !answerLocked && (
              <button
                type="button"
                onClick={onSkipQuestion}
                className="mt-3 w-full rounded-xl border border-[#D4AF37]/30 bg-[#0A0B0F]/55 px-4 py-2.5 text-xs text-[#FAF6EE]/75 transition hover:border-[#D4AF37]/55 hover:text-[#FDE68A]"
              >
                {translations.pre_reveal_skip_question}
              </button>
            )}
          </>
        )}
        <button
          type="button"
          onClick={onSkipAll}
          className="mt-5 block w-full text-center text-[11px] text-[#FAF6EE]/40 underline-offset-4 transition hover:text-[#FAF6EE]/65 hover:underline"
        >
          {translations.pre_reveal_skip_all}
        </button>
      </div>
    </>
  );
}

function SenderPreviewBadge({ label }) {
  return (
    <div className="relative z-20 rounded-full border border-[#D4AF37]/25 bg-[#050507]/70 px-3 py-1.5 text-center text-[10px] leading-relaxed text-[#FAF6EE]/55 backdrop-blur-sm">
      {label}
    </div>
  );
}

function MediaPhotoPreview({ file, url, alt = '' }) {
  const [objectUrl, setObjectUrl] = useState('');
  useEffect(() => {
    if (!file) {
      setObjectUrl('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(file);
    setObjectUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [file]);
  const src = url || objectUrl;
  return src ? <img src={src} alt={alt} className="h-full w-full object-cover" /> : null;
}

function MediaVideoPreview({ file, url }) {
  const [objectUrl, setObjectUrl] = useState('');
  useEffect(() => {
    if (!file) {
      setObjectUrl('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(file);
    setObjectUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [file]);
  const src = url || objectUrl;
  return src ? <video src={src} muted playsInline preload="metadata" className="h-full w-full object-cover" /> : null;
}

function MediaUploadIndicator({ item, progress, translations }) {
  const rawStatus = getMediaUploadStatus(item);
  const status = rawStatus === 'attached' ? 'uploaded' : rawStatus;
  const labels = {
    queued: translations.media_status_queued,
    uploading: translations.media_status_uploading,
    uploaded: translations.media_status_uploaded,
    failed: translations.media_status_failed,
  };
  const percent = status === 'uploaded' ? 100 : Math.max(0, Math.min(100, progress || 0));
  const showProgress = ['uploading', 'uploaded', 'failed'].includes(status);

  return (
    <div className="space-y-1.5" role="status" aria-live="polite">
      <span
        className={`inline-flex rounded-full border px-2 py-0.5 text-[9px] ${
          status === 'failed'
            ? 'border-rose-300/30 text-rose-200'
            : 'border-[#D4AF37]/25 text-[#FDE68A]'
        }`}
      >
        {labels[status] || labels.queued}
      </span>
      {status === 'queued' && (
        <p className="text-[9px] leading-relaxed text-[#FAF6EE]/50">
          {translations.media_queued_checkout}
        </p>
      )}
      {showProgress && (
        <>
          <progress
            value={percent}
            max="100"
            aria-label={translations.media_upload_progress_percent
              .replace('{uploaded}', String(percent))
              .replace('{remaining}', String(100 - percent))}
            className="block h-1.5 w-full accent-[#D4AF37]"
          />
          <p className="text-[9px] leading-relaxed text-[#FAF6EE]/65">
            {translations.media_upload_progress_percent
              .replace('{uploaded}', String(percent))
              .replace('{remaining}', String(100 - percent))}
          </p>
        </>
      )}
    </div>
  );
}

function CreatorMediaPreview({ photos, video, voice, audioUrl, translations, onPlay, onPause, onEnded }) {
  const [objectUrls, setObjectUrls] = useState({});
  const pendingItems = getMediaReadinessIssues({
    photos: photos.filter((photo) => photo.source === 'staged'),
    video: video?.source === 'staged' ? video : null,
    voice: voice?.source === 'staged' ? voice : null,
    labels: {
      photo: translations.media_photo_label,
      video: translations.media_video_label,
      voice: translations.media_voice_label,
    },
  });

  useEffect(() => {
    const urls = {};
    for (const photo of photos) {
      if (photo.file && !photo.uploaded?.url) urls[photo.mediaKey] = URL.createObjectURL(photo.file);
    }
    if (video?.file && !video.uploaded?.url) urls.video = URL.createObjectURL(video.file);
    if (voice?.file && !voice.uploaded?.url) urls.voice = URL.createObjectURL(voice.file);
    setObjectUrls(urls);
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [photos, video, voice]);

  const previewPhotos = photos.map((photo) => ({
    ...photo,
    url: photo.uploaded?.url || photo.url || objectUrls[photo.mediaKey] || '',
  }));
  const previewVideoUrl = video?.uploaded?.url || video?.url || objectUrls.video || '';
  const previewAudioUrl = voice?.uploaded?.url || voice?.url || objectUrls.voice || audioUrl;
  if (!previewPhotos.length && !previewVideoUrl && !previewAudioUrl && !pendingItems.length) return null;

  return (
    <div className="mt-6 border-t border-[#D4AF37]/20 pt-5 text-left">
      {pendingItems.length > 0 && (
        <p className="mb-4 rounded-lg border border-amber-300/25 bg-amber-500/5 px-3 py-2 text-center text-[11px] text-amber-100/85">
          {translations.media_preview_unuploaded.replace(
            '{items}',
            pendingItems.map((item) => item.label).join(', ')
          )}
        </p>
      )}
      <VelvetMemoryGallery photos={previewPhotos} translations={translations} />
      {previewVideoUrl && (
        <PrivateFilmCard
          url={previewVideoUrl}
          duration={video?.duration}
          translations={translations}
          onPlay={onPlay}
          onPause={onPause}
          onEnded={onEnded}
        />
      )}
      {previewAudioUrl && (
        <div className="mb-5">
          <p className="mb-2 text-center text-[11px] uppercase tracking-[0.16em] text-[#D4AF37]">
            {translations.media_voice_note}
          </p>
          <audio controls preload="metadata" src={previewAudioUrl} className="w-full h-10" />
        </div>
      )}
    </div>
  );
}

function formatVideoDuration(duration) {
  if (!Number.isFinite(duration) || duration < 0) return '0:00';
  return `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, '0')}`;
}

function VelvetMemoryGallery({ photos, translations }) {
  const items = Array.isArray(photos) ? photos.filter((photo) => photo?.url) : [];
  const [index, setIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartRef = useRef(null);
  const touchMovedRef = useRef(false);
  const photo = items[Math.min(index, Math.max(items.length - 1, 0))];
  const move = useCallback(
    (direction) => setIndex((current) => (current + direction + items.length) % items.length),
    [items.length]
  );

  useEffect(() => {
    setIndex((current) => Math.min(current, Math.max(items.length - 1, 0)));
  }, [items.length]);

  useEffect(() => {
    if (!lightboxOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setLightboxOpen(false);
      if (items.length > 1 && event.key === 'ArrowRight') move(1);
      if (items.length > 1 && event.key === 'ArrowLeft') move(-1);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [items.length, lightboxOpen, move]);

  if (!items.length) return null;

  const handleTouchEnd = (event) => {
    if (touchStartRef.current === null || items.length < 2) return;
    const delta = event.changedTouches[0].clientX - touchStartRef.current;
    if (Math.abs(delta) > 42) {
      touchMovedRef.current = true;
      event.preventDefault();
      move(delta < 0 ? 1 : -1);
    }
    touchStartRef.current = null;
  };

  return (
    <section className="mb-7 text-left" aria-label={translations.media_gallery_title}>
      <style>{`
        @keyframes velvet-memory-zoom {
          from { transform: scale(1.015); }
          to { transform: scale(1.075); }
        }
        .velvet-memory-photo {
          animation: velvet-memory-zoom 16s ease-in-out infinite alternate;
          opacity: 1;
          filter: none;
          mix-blend-mode: normal;
          image-rendering: auto;
        }
        @media (prefers-reduced-motion: reduce) {
          .velvet-memory-photo { animation: none; }
        }
      `}</style>
      <h2 className="mb-3 text-center text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
        {translations.media_gallery_title}
      </h2>
      <div
        className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/40 bg-[#050507]/75 p-1.5 shadow-[0_0_34px_rgba(212,175,55,0.12)]"
        onTouchStart={(event) => {
          touchStartRef.current = event.touches[0].clientX;
          touchMovedRef.current = false;
        }}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          onClick={(event) => {
            if (touchMovedRef.current) {
              touchMovedRef.current = false;
              event.preventDefault();
              return;
            }
            setLightboxOpen(true);
          }}
          className="group relative isolate block aspect-[4/3] w-full overflow-hidden rounded-xl bg-[#0A0B0F] sm:aspect-[16/10]"
          aria-label={translations.media_gallery_title}
        >
          <img
            key={photo?.url}
            src={photo?.url}
            alt={photo?.caption || translations.media_gallery_title}
            className="velvet-memory-photo block h-full w-full object-cover"
          />
          {photo?.caption && (
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent px-5 pb-5 pt-12 text-center font-serif text-sm italic text-[#FAF6EE]">
              {photo.caption}
            </span>
          )}
        </button>
        {items.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label={translations.media_previous}
              className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#050507]/75 text-2xl text-[#FDE68A] shadow-lg transition hover:bg-[#D4AF37]/20 sm:flex"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label={translations.media_next}
              className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#D4AF37]/50 bg-[#050507]/75 text-2xl text-[#FDE68A] shadow-lg transition hover:bg-[#D4AF37]/20 sm:flex"
            >
              ›
            </button>
          </>
        )}
      </div>
      <div className="mt-2 flex items-center justify-center gap-2">
        <span className="text-[10px] text-[#FAF6EE]/65">
          {index + 1} / {items.length}
        </span>
        {items.length > 1 && (
          <div className="flex items-center gap-1.5" aria-label={translations.media_gallery_title}>
            {items.map((item, dotIndex) => (
              <button
                key={`${item.public_id || item.url}-dot`}
                type="button"
                onClick={() => setIndex(dotIndex)}
                aria-label={`${dotIndex + 1} / ${items.length}`}
                aria-current={dotIndex === index}
                className={`h-1.5 rounded-full transition-all ${
                  dotIndex === index ? 'w-5 bg-[#D4AF37]' : 'w-1.5 bg-[#FAF6EE]/35'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={translations.media_gallery_title}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#030305]/95 p-4 backdrop-blur-md"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            aria-label={translations.media_close}
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 z-10 rounded-full border border-[#D4AF37]/45 bg-[#090A0F] p-2 text-[#FDE68A]"
          >
            <X className="h-5 w-5" />
          </button>
          {items.length > 1 && (
            <>
              <button
                type="button"
                aria-label={translations.media_previous}
                onClick={(event) => {
                  event.stopPropagation();
                  move(-1);
                }}
                className="absolute left-2 z-10 rounded-full border border-[#D4AF37]/45 bg-[#090A0F]/80 px-3 py-2 text-2xl text-[#FDE68A] sm:left-6"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label={translations.media_next}
                onClick={(event) => {
                  event.stopPropagation();
                  move(1);
                }}
                className="absolute right-2 z-10 rounded-full border border-[#D4AF37]/45 bg-[#090A0F]/80 px-3 py-2 text-2xl text-[#FDE68A] sm:right-6"
              >
                ›
              </button>
            </>
          )}
          <figure className="max-h-[90vh] max-w-[92vw]" onClick={(event) => event.stopPropagation()}>
            <img
              key={`lightbox-${photo?.url}`}
              src={photo?.url}
              alt={photo?.caption || translations.media_gallery_title}
              className="max-h-[82vh] max-w-[92vw] rounded-xl border border-[#D4AF37]/45 object-contain shadow-[0_0_60px_rgba(212,175,55,0.16)]"
            />
            {photo?.caption && (
              <figcaption className="mt-3 text-center font-serif text-sm italic text-[#FAF6EE]/90">
                {photo.caption}
              </figcaption>
            )}
          </figure>
        </div>
      )}
    </section>
  );
}

function PrivateFilmCard({ url, duration, translations, onPlay, onPause, onEnded }) {
  const videoRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(16 / 9);
  if (!url) return null;
  const durationLabel = Number.isFinite(duration)
    ? `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, '0')}`
    : '';
  return (
    <section className="mb-7 text-left">
      <h2 className="mb-3 text-center text-xs uppercase tracking-[0.2em] text-[#D4AF37]">
        {translations.media_film_title}
      </h2>
      <div className="mx-auto max-w-xl rounded-2xl border border-[#D4AF37]/40 bg-[#08090D] p-1.5 shadow-[0_0_34px_rgba(212,175,55,0.12)]">
        <div
          className="relative mx-auto overflow-hidden rounded-xl bg-[#050507]"
          style={{
            aspectRatio,
            width: aspectRatio < 1 ? 'min(100%, 38vh)' : '100%',
            maxHeight: '68vh',
          }}
        >
          <div
            aria-hidden="true"
            className="absolute -inset-8 scale-110 bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.14),rgba(10,11,15,0.94)_68%)] blur-2xl"
          />
          <video
            ref={videoRef}
            src={url}
            playsInline
            preload="metadata"
            controls={playing}
            onLoadedMetadata={(event) => {
              const { videoWidth, videoHeight } = event.currentTarget;
              if (videoWidth && videoHeight) setAspectRatio(videoWidth / videoHeight);
            }}
            onPlay={() => {
              setPlaying(true);
              onPlay();
            }}
            onPause={() => {
              setPlaying(false);
              onPause();
            }}
            onEnded={() => {
              setPlaying(false);
              onEnded();
            }}
            className="absolute inset-0 z-[1] h-full w-full object-contain"
          />
          {!playing && (
            <button
              type="button"
              onClick={() => videoRef.current?.play().catch(() => {})}
              className="absolute inset-0 z-[2] flex flex-col items-center justify-center gap-2 bg-[#050507]/15 text-[#FAF6EE] transition hover:bg-[#050507]/5"
              aria-label={translations.media_watch_film}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#D4AF37]/75 bg-[#050507]/70 text-[#FDE68A] shadow-[0_0_28px_rgba(212,175,55,0.22)]">
                <Play className="ml-1 h-5 w-5 fill-current" />
              </span>
              <span className="rounded-full bg-[#050507]/70 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[#FDE68A]">
                {translations.media_watch_film}
              </span>
            </button>
          )}
        </div>
        {durationLabel && (
          <p className="px-2 pt-2 text-right text-[10px] text-[#FAF6EE]/55">
            {durationLabel} / 1:00
          </p>
        )}
      </div>
    </section>
  );
}

function NewYearHero({ clock, T }) {
  const pad = (n) => String(n).padStart(2, '0');
  const cells = [
    [clock.days, T.ny_unit_days],
    [pad(clock.hours), T.ny_unit_hours],
    [pad(clock.minutes), T.ny_unit_minutes],
    [pad(clock.seconds), T.ny_unit_seconds],
  ];
  return (
    <section className="ny-hero ny-hero-big mb-5 sm:mb-6 rounded-3xl border" aria-label={clock.badgeText}>
      <span className="ny-hero-stardust" aria-hidden="true" />
      <div className="relative z-10 flex flex-col lg:flex-row items-center lg:items-end justify-between gap-6 text-center lg:text-left">
        <div>
          <p className="ny-kicker">{T.ny_hero_kicker}</p>
          <p className="ny-year" aria-hidden="true">{NEW_YEAR_YEAR}</p>
          <h1 className="ny-title">{T.hero_title}</h1>
        </div>
        {clock.isBefore ? (
          <div className="ny-count-grid" role="timer" aria-label={clock.badgeText}>
            {cells.map(([value, label]) => (
              <div key={label} className="ny-count-cell">
                <span className="ny-count-num">{value}</span>
                <span className="ny-count-label">{label}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="ny-arrived">{clock.badgeText}</p>
        )}
      </div>
    </section>
  );
}

// Birthday features are active when Birthday is the primary OR the secondary occasion.
const hasBirthdayOccasion = (primary, secondary) =>
  primary === 'birthday' || secondary === 'birthday';

export default function App() {
  const { tributeToken, callbackOrderId } = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      tributeToken: params.get('tribute')?.trim() || '',
      callbackOrderId: params.get('cf_order_id')?.trim() || '',
    };
  }, []);

  const isLocalhost = useMemo(() => {
    return ['localhost', '127.0.0.1'].includes(window.location.hostname);
  }, []);

  const [newYearClockRaw, setNewYearClock] = useState(() => getNewYearClock(new Date()));

  useEffect(() => {
    const timer = setInterval(() => {
      setNewYearClock(getNewYearClock(new Date()));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const [gatewayConfig, setGatewayConfig] = useState({
    gateway: 'cashfree',
    cashfree_env: 'production',
  });

  const [mintedVault, setMintedVault] = useState(() => {
    try {
      const saved = localStorage.getItem(VAULT_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [vaultDrawerOpen, setVaultDrawerOpen] = useState(false);
  const [vaultRefreshing, setVaultRefreshing] = useState(false);
  const vaultRefreshInFlightRef = useRef(false);

  const [verifying, setVerifying] = useState(Boolean(tributeToken));
  const [recipientViewMode, setRecipientViewMode] = useState(() => getInitialRecipientViewMode(tributeToken));
  const [verifiedTribute, setVerifiedTribute] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [vaultOpened, setVaultOpened] = useState(false);

  const [relationship, setRelationship] = useState('Lover / Soulmate');
 const [occasion, setOccasion] = useState('new_year');
  const [birthdayConfig, setBirthdayConfig] = useState(DEFAULT_BIRTHDAY_CONFIG);
  const [birthdaySurprisePhotoFile, setBirthdaySurprisePhotoFile] = useState(null);
  const [birthdayPhotoPreviewUrl, setBirthdayPhotoPreviewUrl] = useState('');
  const [birthdayPhotoBusy, setBirthdayPhotoBusy] = useState(false);
  const [birthdayPhotoError, setBirthdayPhotoError] = useState('');
  const birthdayPhotoUploadTokenRef = useRef('');
  const [birthdayVoiceWishBlob, setBirthdayVoiceWishBlob] = useState(null);
  const [birthdayVoicePreviewUrl, setBirthdayVoicePreviewUrl] = useState('');
  const [birthdayVoiceBusy, setBirthdayVoiceBusy] = useState(false);
  const [birthdayVoiceError, setBirthdayVoiceError] = useState('');
  const birthdayVoiceUploadTokenRef = useRef('');
  useEffect(() => {
    if (!birthdayVoiceWishBlob) {
      setBirthdayVoicePreviewUrl('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(birthdayVoiceWishBlob);
    setBirthdayVoicePreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [birthdayVoiceWishBlob]);
  useEffect(() => {
    if (!birthdaySurprisePhotoFile) {
      setBirthdayPhotoPreviewUrl('');
      return undefined;
    }
    const previewUrl = URL.createObjectURL(birthdaySurprisePhotoFile);
    setBirthdayPhotoPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [birthdaySurprisePhotoFile]);
  const [secondaryOccasion, setSecondaryOccasion] = useState('');
  const [lang, setLang] = useState(() => detectLang());
  const [recipientName, setRecipientName] = useState('Elena');
  const [nickname, setNickname] = useState('My Safe Harbor');
  const [nicknameEdited, setNicknameEdited] = useState(false);
  const [senderName, setSenderName] = useState('Julian');
  const [dedicationDate, setDedicationDate] = useState(NEW_YEAR_DEFAULT_DATE);
  const [starAlignment, setStarAlignment] = useState(STAR_DEDICATIONS[0]);
  const [symphonyId, setSymphonyId] = useState('celesta');
  const [memoryNote, setMemoryNote] = useState(() => makeT(lang).memory_default);
  const [memoryNoteEdited, setMemoryNoteEdited] = useState(false);
  const [message, setMessage] = useState(() => {
    const list =
      getTributeMessages(occasion, relationship, lang) ||
      POETIC_TRIBUTES[relationship] ||
      POETIC_TRIBUTES['Lover / Soulmate'];
    return list[0];
  });
  const [messageIsCustom, setMessageIsCustom] = useState(false);
  const [tributeIdx, setTributeIdx] = useState(0);
  const [amountUsd, setAmountUsd] = useState(2000);
  const [showAmount, setShowAmount] = useState(true);

  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [previewUnboxingOpen, setPreviewUnboxingOpen] = useState(false);
  const [previewSealBroken, setPreviewSealBroken] = useState(false);
  const [preRevealMode, setPreRevealMode] = useState('none');
  const [preRevealQuestionIndex, setPreRevealQuestionIndex] = useState(0);
  const [preRevealReaction, setPreRevealReaction] = useState('');
  const [preRevealAnswerLocked, setPreRevealAnswerLocked] = useState(false);
  const [preRevealResponses, setPreRevealResponses] = useState([]);
  const [preRevealMoodOpen, setPreRevealMoodOpen] = useState(false);
  const [preRevealMood, setPreRevealMood] = useState(null);
  const [preRevealDismissed, setPreRevealDismissed] = useState(false);
  const [preRevealHydratedToken, setPreRevealHydratedToken] = useState('');
  const [isReplayMode, setIsReplayMode] = useState(false);
  const preRevealTimerRef = useRef(null);
  const preRevealOpenedForTokenRef = useRef('');

  const [processingPayment, setProcessingPayment] = useState(false);
  const [processingLiveTest, setProcessingLiveTest] = useState(false);
  const [simulatingLocal, setSimulatingLocal] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [settledData, setSettledData] = useState(null);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedVault, setCopiedVault] = useState(false);
  const [recipientReply, setRecipientReply] = useState('');
  const [composeOptions, setComposeOptions] = useState([]);
  const [composeBusy, setComposeBusy] = useState(false);
  const [composeMsg, setComposeMsg] = useState('');
  const [situation, setSituation] = useState('');
  const [composeSource, setComposeSource] = useState('');
  const [replyError, setReplyError] = useState('');
  const [birthdayActionBusy, setBirthdayActionBusy] = useState(false);
  const [birthdayActionError, setBirthdayActionError] = useState('');
  const [sliceCardDismissed, setSliceCardDismissed] = useState(false);
  const [unlockDate, setUnlockDate] = useState('');
  const [mediaDraft, setMediaDraft] = useState({
    photos: [],
    video: null,
    voice: null,
    targetToken: '',
    pendingOrder: null,
  });
  const mediaDraftRef = useRef({
    photos: [],
    video: null,
    voice: null,
    targetToken: '',
    pendingOrder: null,
  });
  const mediaDraftWriteQueueRef = useRef(Promise.resolve());
  const pendingCheckoutRef = useRef(null);
  const mediaUploadItemRef = useRef(null);
  const [mediaDraftReady, setMediaDraftReady] = useState(false);
  const [mediaDraftStorageAvailable, setMediaDraftStorageAvailable] = useState(false);
  const [mediaPanelOpen, setMediaPanelOpen] = useState(false);
  const [mediaStagingBusy, setMediaStagingBusy] = useState(false);
  const [mediaUploadBusy, setMediaUploadBusy] = useState(false);
  const [mediaUploadStatus, setMediaUploadStatus] = useState('');
  const [mediaUploadError, setMediaUploadError] = useState('');
  const [mediaUploadPercent, setMediaUploadPercent] = useState(0);
  const [mediaUploadIsVideo, setMediaUploadIsVideo] = useState(false);
  const [mediaUploadProgressById, setMediaUploadProgressById] = useState({});
  const [mediaUploadTargetToken, setMediaUploadTargetToken] = useState('');
  const [pendingCheckoutToken, setPendingCheckoutToken] = useState('');
  const mediaUploadLockRef = useRef(false);
  const mediaStagingRef = useRef(false);
  const photoMutationQueueRef = useRef(Promise.resolve());
  const resumeSymphonyAfterFilmRef = useRef(false);
  // Recipient ka page sender ki language mein khulega, kyunki message bhi wahi hai
  const [recipientLangPick, setRecipientLangPick] = useState('');
  const activeLang = recipientLangPick || (tributeToken && verifiedTribute?.locale ? verifiedTribute.locale : lang);
  const T = makeT(activeLang);
  const recipientPreRevealMode =
    verifiedTribute?.pre_reveal_mode === 'cute' || verifiedTribute?.pre_reveal_mode === 'minimal'
      ? verifiedTribute.pre_reveal_mode
      : 'none';
  const recipientPreRevealLocale = verifiedTribute?.locale || 'en';
  const recipientPreRevealQuestions = getPreRevealQuestions(
    verifiedTribute?.relationship,
    recipientPreRevealLocale,
    recipientPreRevealMode,
  );
  const recipientPreRevealProgress = useMemo(
    () =>
      getPreRevealResumeState(
        verifiedTribute?.pre_reveal_status,
        verifiedTribute?.pre_reveal_responses,
        recipientPreRevealQuestions.length,
      ),
    [
      recipientPreRevealQuestions.length,
      verifiedTribute?.pre_reveal_responses,
      verifiedTribute?.pre_reveal_status,
    ],
  );
  const recipientPreRevealT = makeT(recipientPreRevealLocale);
  const showRecipientPreReveal = Boolean(
    tributeToken &&
      verifiedTribute &&
      preRevealHydratedToken === tributeToken &&
      !verifiedTribute.locked &&
      !vaultOpened &&
      recipientPreRevealMode !== 'none' &&
      !isApologyCard(verifiedTribute.occasion, verifiedTribute.secondary_occasion) &&
      recipientPreRevealQuestions.length > 0 &&
      (isReplayMode || (!recipientPreRevealProgress.dismissed && !preRevealDismissed)),
  );
  const preRevealQuestions = getPreRevealQuestions(relationship, lang, preRevealMode);
  const preRevealUnavailable =
    preRevealMode !== 'none' &&
    (isApologyCard(occasion, secondaryOccasion) || preRevealQuestions.length === 0);
  const showPreRevealGame =
    preRevealMode !== 'none' &&
    !isApologyCard(occasion, secondaryOccasion) &&
    preRevealQuestions.length > 0 &&
    !preRevealDismissed;
  const activePreRevealQuestions = tributeToken ? recipientPreRevealQuestions : preRevealQuestions;
  const activePreRevealQuestion = activePreRevealQuestions[preRevealQuestionIndex];

  useEffect(() => {
    if (!tributeToken || !verifiedTribute) {
      setPreRevealHydratedToken('');
      return;
    }
    setIsReplayMode(false);
    setPreRevealResponses(recipientPreRevealProgress.answers);
    setPreRevealQuestionIndex(recipientPreRevealProgress.questionIndex);
    setPreRevealMood(recipientPreRevealProgress.mood);
    setPreRevealMoodOpen(recipientPreRevealProgress.moodOpen);
    setPreRevealDismissed(recipientPreRevealProgress.dismissed);
    preRevealOpenedForTokenRef.current =
      recipientPreRevealProgress.status === 'not_opened' ? '' : verifiedTribute.serial_id;
    setPreRevealHydratedToken(tributeToken);
  }, [
    recipientPreRevealProgress,
    tributeToken,
    verifiedTribute,
  ]);

  useEffect(
    () => () => {
      if (preRevealTimerRef.current !== null) clearTimeout(preRevealTimerRef.current);
    },
    [],
  );

  const clockOccasion = (tributeToken && verifiedTribute ? verifiedTribute.occasion : occasion) || 'new_year';
  const newYearClock = useMemo(() => {
    const pad = (n) => String(n).padStart(2, '0');
    if (clockOccasion !== 'new_year') {
      return {
        ...newYearClockRaw,
        isBefore: false,
        isNewYearDay: false,
        badgeText: occasionBadge(clockOccasion, activeLang),
      };
    }
    if (newYearClockRaw.isBefore) {
      return {
        ...newYearClockRaw,
        badgeText: `${newYearClockRaw.days}d ${pad(newYearClockRaw.hours)}h ${pad(newYearClockRaw.minutes)}m ${pad(newYearClockRaw.seconds)}s ${T.until_new_year}`,
      };
    }
    if (newYearClockRaw.isNewYearDay) {
      return { ...newYearClockRaw, badgeText: T.new_year_arrived };
    }
    return { ...newYearClockRaw, badgeText: occasionBadge('new_year', activeLang) };
  }, [newYearClockRaw, clockOccasion, activeLang]);

  const changeLang = (code) => {
    setLang(code);
    if (!memoryNoteEdited) setMemoryNote(makeT(code).memory_default);
    if (!messageIsCustom) {
      const list =
        getTributeMessages(occasion, relationship, code) ||
        POETIC_TRIBUTES[relationship] ||
        POETIC_TRIBUTES['Lover / Soulmate'];
      const nextIdx = Math.min(tributeIdx, list.length - 1);
      setMessage(list[nextIdx] || list[0]);
      setTributeIdx(nextIdx);
    }
    try {
      localStorage.setItem('etoile_lang', code);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    // Hinglish Latin script mein hai, isliye html lang 'en' rakhte hain
    document.documentElement.lang = activeLang === 'hi' ? 'hi' : activeLang === 'hi-Latn' ? 'en' : activeLang;
  }, [activeLang]);
  const [burstTrigger, setBurstTrigger] = useState(0);
    const [wishTrigger, setWishTrigger] = useState(0);

  // Midnight moment: when the countdown reaches zero (or the page opens on New Year's Day) fire the finale.
  const newYearDayNow = newYearClockRaw.isNewYearDay;
  useEffect(() => {
    if (newYearDayNow) setBurstTrigger((n) => n + 1);
  }, [newYearDayNow]);
  const [wishGranted, setWishGranted] = useState(false);
  const [activePolicyModal, setActivePolicyModal] = useState(null);

  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const audioCtxRef = useRef(null);
  const audioTimerRef = useRef(null);

  const activeData = verifiedTribute || {
    recipient_name: recipientName,
    sender_name: senderName,
    relationship,
    nickname,
    dedication_date: dedicationDate,
    star_alignment: starAlignment,
    symphony_id: symphonyId,
    memory_note: memoryNote,
    message: normalizeMessageQuotes(message),
    amount_usd: amountUsd,
    show_amount: showAmount,
    serial_id: 'LOCKED-UNPAID',
  };

  const tierInfo = useMemo(() => getTierConfig(activeData.amount_usd), [activeData.amount_usd]);
    const activeRelTheme = useMemo(
    () => getRelationshipTheme(activeData.relationship, clockOccasion),
    [activeData.relationship, clockOccasion]
  );

  const saveToLocalVault = useCallback((record) => {
    setMintedVault((prev) => {
      const filtered = prev.filter((item) => item.token !== record.token);
      const next = [record, ...filtered].slice(0, 20);
      try {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const refreshOwnerVault = useCallback(async () => {
    const key = getOwnerKey();
    if (!key) return;
    const origin = `${window.location.origin}${window.location.pathname}`;

    let localTokens = [];
    try {
      const saved = JSON.parse(localStorage.getItem(VAULT_STORAGE_KEY) || '[]') || [];
      localTokens = saved.map((i) => i.token).filter(Boolean);
    } catch {
      localTokens = [];
    }

    const claim = localTokens.length
      ? fetch(`${API_URL}/api/vault/claim`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, tokens: localTokens }),
        }).catch(() => {})
      : Promise.resolve();

    await claim;
    const response = await fetch(`${API_URL}/api/vault?key=${encodeURIComponent(key)}`);
    if (!response.ok) {
      throw new Error(`Could not refresh the vault (${response.status}).`);
    }
    const data = await response.json();
    if (!Array.isArray(data.items)) return;
    const items = data.items.map((it) => ({
      ...it,
      message: normalizeMessageQuotes(it.message),
      birthday_config: hasBirthdayOccasion(it.occasion, it.secondary_occasion) ? normalizeBirthdayConfig(it.birthday_config) : null,
      birthday_interaction: hasBirthdayOccasion(it.occasion, it.secondary_occasion)
        ? {
            candles_blown_at: null,
            cake_cut_at: null,
            bite_sent_at: null,
            ...(it.birthday_interaction || {}),
          }
        : null,
      verified: true,
      share_url: `${origin}?tribute=${encodeURIComponent(it.token)}`,
    }));
    setMintedVault(items);
    try {
      localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const refreshVaultWithFeedback = useCallback(async () => {
    if (vaultRefreshInFlightRef.current) return;
    vaultRefreshInFlightRef.current = true;
    setVaultRefreshing(true);
    try {
      await refreshOwnerVault();
    } catch (error) {
      console.warn('Could not refresh the vault.', error);
    } finally {
      vaultRefreshInFlightRef.current = false;
      setVaultRefreshing(false);
    }
  }, [refreshOwnerVault]);

  useEffect(() => {
    refreshOwnerVault().catch((error) => console.warn('Could not load the vault.', error));
  }, [refreshOwnerVault]);

  useEffect(() => {
    let cancelled = false;
    let storageReady = false;
    if (tributeToken) {
      setMediaDraftReady(true);
      return undefined;
    }
    readMediaDraft()
      .then((draft) => {
        if (cancelled) return;
        const restored = {
          photos: Array.isArray(draft?.photos)
            ? draft.photos.filter((item) => item?.file).map(normalizeInterruptedMediaUpload)
            : [],
          video: draft?.video?.file ? normalizeInterruptedMediaUpload(draft.video) : null,
          voice: draft?.voice?.file ? normalizeInterruptedMediaUpload(draft.voice) : null,
          targetToken: typeof draft?.targetToken === 'string' ? draft.targetToken : '',
          pendingOrder: draft?.pendingOrder?.order?.token ? draft.pendingOrder : null,
        };
        mediaDraftRef.current = restored;
        pendingCheckoutRef.current = restored.pendingOrder;
        setPendingCheckoutToken(restored.pendingOrder?.order?.token || '');
        setMediaDraft(restored);
        setMediaUploadTargetToken((current) => restored.targetToken || current);
        storageReady = true;
      })
      .catch((error) => {
        console.error('Could not restore staged media from IndexedDB.', error);
        if (!cancelled) {
          setMediaDraftStorageAvailable(false);
          setMediaUploadError(error.message || 'IndexedDB media draft could not be opened.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setMediaDraftStorageAvailable(storageReady);
          setMediaDraftReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tributeToken]);

  useEffect(() => {
    if (vaultDrawerOpen) {
      refreshOwnerVault().catch((error) => console.warn('Could not refresh the vault.', error));
    }
  }, [refreshOwnerVault, vaultDrawerOpen]);

  useEffect(() => {
    if (!vaultDrawerOpen) return undefined;
    const interval = setInterval(() => {
      refreshVaultWithFeedback();
    }, 12000);
    return () => clearInterval(interval);
  }, [refreshVaultWithFeedback, vaultDrawerOpen]);

  useEffect(() => {
    if (!tributeToken || !verifiedTribute || recipientViewMode !== 'checking') return undefined;
    let ownerKey = '';
    try {
      ownerKey = localStorage.getItem(OWNER_KEY_STORAGE) || '';
    } catch {
      setRecipientViewMode('recipient');
      return undefined;
    }
    if (!ownerKey) {
      setRecipientViewMode('recipient');
      return undefined;
    }

    let cancelled = false;
    fetch(`${API_URL}/api/vault?key=${encodeURIComponent(ownerKey)}`)
      .then((response) => {
        if (!response.ok) throw new Error(`Could not check the vault owner (${response.status}).`);
        return response.json();
      })
      .then((data) => {
        if (cancelled) return;
        const ownsTribute =
          Array.isArray(data.items) && data.items.some((item) => item.token === tributeToken);
        setRecipientViewMode(ownsTribute ? 'sender' : 'recipient');
      })
      .catch((error) => {
        console.warn('Could not check whether this link belongs to the local vault.', error);
        if (!cancelled) setRecipientViewMode('recipient');
      });

    return () => {
      cancelled = true;
    };
  }, [recipientViewMode, tributeToken, verifiedTribute]);

  useEffect(() => {
    // Render free tier cold start ke liye: page khulte hi backend ko jagao
    fetch(`${API_URL}/api/ping`).catch(() => {});
  }, []);

  useEffect(() => {
    fetch(`${API_URL}/api/config`)
      .then((res) => (res.ok ? res.json() : null))
      .then((cfg) => {
        if (cfg && cfg.cashfree_env) {
          setGatewayConfig({
            gateway: 'cashfree',
            cashfree_env: cfg.cashfree_env,
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!tributeToken) return;
    let cancelled = false;
    setVerifying(true);
    setVerifyError('');

    const verifyAndFetch = async () => {
      try {
        if (callbackOrderId) {
          let ok = false;
          let lastErr = '';
          for (let attempt = 0; attempt < 6 && !ok && !cancelled; attempt++) {
            try {
              const vr = await fetch(`${API_URL}/api/tributes/verify-payment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  token: tributeToken,
                  cashfree_order_id: callbackOrderId,
                }),
              });
              const vd = await vr.json().catch(() => ({}));
              if (vr.ok && vd.verified) {
                ok = true;
              } else {
                lastErr = vd.detail || 'Payment is not confirmed yet.';
              }
            } catch {
              lastErr = 'Could not reach the vault server.';
            }
            if (!ok && !cancelled) {
              await new Promise((resolve) => setTimeout(resolve, 2500));
            }
          }
          if (!ok && !cancelled) {
            throw new Error(`${lastErr} Refresh this page in a moment.`);
          }
        }

        const res = await fetch(`${API_URL}/api/tributes/${encodeURIComponent(tributeToken)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.verified) {
          throw new Error(data.detail || 'This tribute has not been verified or settled yet.');
        }
        if (!cancelled) {
          const tribute = {
            ...data,
            message: normalizeMessageQuotes(data.message),
            birthday_config:
              hasBirthdayOccasion(data.occasion, data.secondary_occasion) ? normalizeBirthdayConfig(data.birthday_config) : null,
            birthday_interaction: hasBirthdayOccasion(data.occasion, data.secondary_occasion)
              ? {
                  candles_blown_at: null,
                  cake_cut_at: null,
                  bite_sent_at: null,
                  ...(data.birthday_interaction || {}),
                }
              : null,
          };
          setVerifiedTribute(tribute);
          if (callbackOrderId) {
            const cleanShareUrl = `${window.location.origin}${window.location.pathname}?tribute=${encodeURIComponent(tribute.token)}`;
            saveToLocalVault({
              ...tribute,
              verified: true,
              share_url: cleanShareUrl,
              minted_at: new Date().toISOString(),
            });
          }
          setVerifying(false);
        }
      } catch (err) {
        if (!cancelled) {
          setVerifyError(err.message || 'Unverified or unpaid tribute.');
          setVerifying(false);
        }
      }
    };

    verifyAndFetch();

    return () => {
      cancelled = true;
    };
  }, [tributeToken, callbackOrderId, saveToLocalVault]);

  useEffect(() => {
    return () => {
      if (audioTimerRef.current) clearInterval(audioTimerRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
    };
  }, []);

  const playSealFlourish = useCallback(() => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      const chimeNotes = [523.25, 659.25, 783.99, 987.77, 1046.5];
      chimeNotes.forEach((freq, idx) => {
        const t = ctx.currentTime + idx * 0.085;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.exponentialRampToValueAtTime(0.085, t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0005, t + 1.1);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        osc.start(t);
        osc.stop(t + 1.15);
      });
    } catch {
      // Ignore if audio blocked
    }
  }, []);

  const startSymphony = useCallback((tierLevel = 1, selectedSymphonyId = 'celesta') => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      if (audioTimerRef.current) clearInterval(audioTimerRef.current);

      const symConfig = getSymphonyConfig(selectedSymphonyId);
      const notes = symConfig.notes;
      let step = 0;

      const playStep = () => {
        if (!audioCtxRef.current) return;
        const now = ctx.currentTime;
        const freq = notes[step % notes.length];

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = selectedSymphonyId === 'waltz' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.065, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.onended = () => {
          osc.disconnect();
          gain.disconnect();
        };
        osc.start(now);
        osc.stop(now + 1.45);

        if (tierLevel >= 2 && step % 2 === 0) {
          const pad = ctx.createOscillator();
          const padGain = ctx.createGain();
          pad.type = 'triangle';
          pad.frequency.setValueAtTime(freq * 0.5, now);
          padGain.gain.setValueAtTime(0.001, now);
          padGain.gain.exponentialRampToValueAtTime(0.032, now + 0.25);
          padGain.gain.exponentialRampToValueAtTime(0.0008, now + 2.2);
          pad.connect(padGain);
          padGain.connect(ctx.destination);
          pad.onended = () => {
            pad.disconnect();
            padGain.disconnect();
          };
          pad.start(now);
          pad.stop(now + 2.25);
        }

        if ((tierLevel >= 3 || selectedSymphonyId === 'harp') && step % 3 === 0) {
          const chime = ctx.createOscillator();
          const chimeGain = ctx.createGain();
          chime.type = 'sine';
          chime.frequency.setValueAtTime(freq * 2, now + 0.12);
          chimeGain.gain.setValueAtTime(0.001, now + 0.12);
          chimeGain.gain.exponentialRampToValueAtTime(0.022, now + 0.16);
          chimeGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.1);
          chime.connect(chimeGain);
          chimeGain.connect(ctx.destination);
          chime.onended = () => {
            chime.disconnect();
            chimeGain.disconnect();
          };
          chime.start(now + 0.12);
          chime.stop(now + 1.15);
        }

        step++;
      };

      playStep();
      audioTimerRef.current = setInterval(playStep, symConfig.tempoMs);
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
    resumeSymphonyAfterFilmRef.current = false;
    if (isPlayingAudio) {
      stopSymphony();
    } else {
      startSymphony(tierInfo.tier, activeData.symphony_id || 'celesta');
    }
  };

  const pauseSymphonyForFilm = useCallback(() => {
    resumeSymphonyAfterFilmRef.current = isPlayingAudio;
    if (isPlayingAudio) {
      stopSymphony();
      if (audioCtxRef.current?.state === 'running') {
        audioCtxRef.current.suspend().catch(() => {});
      }
    }
  }, [isPlayingAudio, stopSymphony]);

  const resumeSymphonyAfterFilm = useCallback(() => {
    if (!resumeSymphonyAfterFilmRef.current) return;
    resumeSymphonyAfterFilmRef.current = false;
    startSymphony(tierInfo.tier, activeData.symphony_id || 'celesta');
  }, [activeData.symphony_id, startSymphony, tierInfo.tier]);

  const handleSelectSymphony = (newSymId) => {
    setSymphonyId(newSymId);
    if (isPlayingAudio) {
      startSymphony(tierInfo.tier, newSymId);
    }
  };

  const handleTriggerWish = () => {
    setWishTrigger((n) => n + 1);
    setWishGranted(true);
    playSealFlourish();
    setTimeout(() => setWishGranted(false), 4500);
  };

  const handleSelectRelationship = (relId) => {
    setRelationship(relId);
    const list = getTributeMessages(occasion, relId, lang) || POETIC_TRIBUTES[relId] || POETIC_TRIBUTES['Lover / Soulmate'];
    setMessage(list[0]);
    setMessageIsCustom(false);
    setTributeIdx(0);
    setBurstTrigger((n) => n + 1);
  };

  const handleSelectOccasion = (occId) => {
    setOccasion(occId);
    if (secondaryOccasion === occId) setSecondaryOccasion('');
    const list =
      getTributeMessages(occId, relationship, lang) ||
      POETIC_TRIBUTES[relationship] ||
      POETIC_TRIBUTES['Lover / Soulmate'];
    setMessage(list[0]);
    setMessageIsCustom(false);
    setTributeIdx(0);
  };

  const handleSelectSecondary = (occId) => {
    if (occId === occasion) return;
    setSecondaryOccasion((prev) => (prev === occId ? '' : occId));
  };

  const dismissPreRevealGame = () => {
    if (preRevealTimerRef.current !== null) {
      clearTimeout(preRevealTimerRef.current);
      preRevealTimerRef.current = null;
    }
    if (isReplayMode) {
      setPreRevealResponses(recipientPreRevealProgress.answers);
      setPreRevealQuestionIndex(recipientPreRevealProgress.questionIndex);
      setPreRevealMood(recipientPreRevealProgress.mood);
    }
    setPreRevealReaction('');
    setPreRevealAnswerLocked(false);
    setPreRevealMoodOpen(false);
    setPreRevealDismissed(true);
    setIsReplayMode(false);
  };

  const persistRecipientPreRevealResponses = useCallback((answers, mood, status) => {
    const serial = verifiedTribute?.serial_id;
    const token = verifiedTribute?.token;
    if (!canPersistPreRevealResponses({
      isReplayMode,
      recipientViewMode,
      tributeToken,
      serial,
      token,
      preRevealMode: recipientPreRevealMode,
    })) {
      return;
    }

    const headers = {
      'Content-Type': 'application/json',
      'X-Tribute-Token': token,
    };
    try {
      const ownerKey = localStorage.getItem(OWNER_KEY_STORAGE);
      if (ownerKey) headers['X-Vault-Key'] = ownerKey;
    } catch {
      // The response can still be saved using the tribute token.
    }

    fetch(`${API_URL}/api/tribute/${encodeURIComponent(serial)}/responses`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ answers, mood, status }),
    })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.detail || `Could not save pre-reveal responses (${response.status}).`);
        }
        if (data.reason === 'sender_preview') setRecipientViewMode('sender');
      })
      .catch((error) => {
        console.warn('Pre-reveal response submission failed; continuing to the monument.', error);
      });
  }, [isReplayMode, recipientPreRevealMode, recipientViewMode, tributeToken, verifiedTribute]);

  useEffect(() => {
    const serial = verifiedTribute?.serial_id;
    const savedProgress = getPreRevealResumeState(
      verifiedTribute?.pre_reveal_status,
      verifiedTribute?.pre_reveal_responses,
      recipientPreRevealQuestions.length,
    );
    if (
      !tributeToken ||
      recipientViewMode !== 'recipient' ||
      isReplayMode ||
      !serial ||
      verifiedTribute?.locked ||
      recipientPreRevealMode === 'none' ||
      isApologyCard(verifiedTribute.occasion, verifiedTribute.secondary_occasion) ||
      savedProgress.dismissed ||
      preRevealOpenedForTokenRef.current === serial
    ) {
      return;
    }
    preRevealOpenedForTokenRef.current = serial;
    persistRecipientPreRevealResponses(savedProgress.answers, savedProgress.mood, 'opened');
  }, [
    persistRecipientPreRevealResponses,
    recipientPreRevealQuestions.length,
    recipientPreRevealMode,
    recipientViewMode,
    isReplayMode,
    tributeToken,
    verifiedTribute,
  ]);

  const startRecipientPreRevealReplay = () => {
    if (
      !recipientPreRevealProgress.dismissed ||
      recipientPreRevealMode === 'none' ||
      recipientPreRevealQuestions.length === 0 ||
      isApologyCard(verifiedTribute?.occasion, verifiedTribute?.secondary_occasion)
    ) {
      return;
    }
    if (preRevealTimerRef.current !== null) {
      clearTimeout(preRevealTimerRef.current);
      preRevealTimerRef.current = null;
    }
    const replay = createPreRevealReplayState();
    setIsReplayMode(true);
    setPreRevealQuestionIndex(replay.questionIndex);
    setPreRevealReaction(replay.reaction);
    setPreRevealAnswerLocked(replay.answerLocked);
    setPreRevealResponses(replay.responses);
    setPreRevealMoodOpen(replay.moodOpen);
    setPreRevealMood(replay.mood);
    setPreRevealDismissed(replay.dismissed);
  };

  const skipAllRecipientPreReveal = () => {
    persistRecipientPreRevealResponses(preRevealResponses, preRevealMood, 'skipped_all');
    dismissPreRevealGame();
  };

  const handlePreRevealAnswer = (selectedOption) => {
    if (
      !activePreRevealQuestion ||
      preRevealAnswerLocked ||
      preRevealMoodOpen ||
      preRevealResponses.length > preRevealQuestionIndex
    ) {
      return;
    }
    const nextResponses = [
      ...preRevealResponses,
      createPreRevealResponse(activePreRevealQuestion.question, selectedOption),
    ];
    setPreRevealResponses(nextResponses);
    persistRecipientPreRevealResponses(nextResponses, preRevealMood, 'in_progress');
    setPreRevealAnswerLocked(true);
    setPreRevealReaction(activePreRevealQuestion.reactionText);
    preRevealTimerRef.current = setTimeout(() => {
      preRevealTimerRef.current = null;
      setPreRevealAnswerLocked(false);
      setPreRevealReaction('');
      if (preRevealQuestionIndex + 1 >= activePreRevealQuestions.length) {
        setPreRevealMoodOpen(true);
      } else {
        setPreRevealQuestionIndex((index) => index + 1);
      }
    }, 1100);
  };

  const skipPreRevealQuestion = () => {
    if (
      !activePreRevealQuestion ||
      preRevealAnswerLocked ||
      preRevealMoodOpen ||
      preRevealResponses.length > preRevealQuestionIndex
    ) {
      return;
    }
    if (preRevealTimerRef.current !== null) {
      clearTimeout(preRevealTimerRef.current);
      preRevealTimerRef.current = null;
    }
    const nextResponses = [
      ...preRevealResponses,
      createPreRevealResponse(activePreRevealQuestion.question, null, true),
    ];
    setPreRevealResponses(nextResponses);
    persistRecipientPreRevealResponses(nextResponses, preRevealMood, 'in_progress');
    setPreRevealReaction('');
    if (preRevealQuestionIndex + 1 >= activePreRevealQuestions.length) {
      setPreRevealMoodOpen(true);
    } else {
      setPreRevealQuestionIndex((index) => index + 1);
    }
  };

  const handlePreRevealMood = (selectedOption, skipped = false) => {
    if (!preRevealMoodOpen || preRevealAnswerLocked || (!selectedOption && !skipped)) return;
    setPreRevealMood(skipped ? null : selectedOption);
    setPreRevealAnswerLocked(true);
    persistRecipientPreRevealResponses(preRevealResponses, skipped ? null : selectedOption, 'completed');
    preRevealTimerRef.current = setTimeout(() => {
      preRevealTimerRef.current = null;
      dismissPreRevealGame();
    }, 550);
  };

  const handleComposePoetic = async () => {
    setComposeBusy(true);
    setComposeMsg('');
    setComposeOptions([]);
    try {
      const res = await fetch(`${API_URL}/api/compose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasion,
          relationship,
          recipient_name: recipientName.trim(),
          sender_name: senderName.trim(),
          nickname: nicknameEdited ? nickname.trim() : '',
          memory_note: memoryNoteEdited ? memoryNote.trim() : '',
          situation: situation.trim(),
          locale: lang,
          count: 3,
          secondary_occasion: secondaryOccasion || '',
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(d.messages) || !d.messages.length) {
        throw new Error(d.detail || 'Letters abhi nahi ban paaye. Dobara koshish karein.');
      }
      setComposeSource(d.source === 'ai' ? 'ai' : 'fallback');
      setComposeOptions(d.messages);
      if (d.combo_status === 'combo_pending') {
        setComposeMsg(COMBO_PENDING_NOTE[lang] || COMBO_PENDING_NOTE.en);
      } else if (d.source === 'fallback') {
        setComposeMsg(COMPOSE_NOTICE[lang] || COMPOSE_NOTICE.en);
      } else if (d.source === 'ai' && d.messages.length < 3) {
        setComposeMsg(`${d.messages.length} letters ready hain. Naye letters ke liye dobara koshish karein.`);
      }
    } catch (err) {
      setComposeMsg(err.message || 'Could not create letters.');
    } finally {
      setComposeBusy(false);
    }
  };

  const handleComposePoeticLegacy = async () => {
    setComposeBusy(true);
    setComposeMsg('');
    setComposeOptions([]);
    try {
      const res = await fetch(`${API_URL}/api/compose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          occasion,
          relationship,
          recipient_name: recipientName.trim(),
          sender_name: senderName.trim(),
          nickname: nicknameEdited ? nickname.trim() : '',
          memory_note: memoryNoteEdited ? memoryNote.trim() : '',
          situation: situation.trim(),
          locale: lang,
          count: 3,
          secondary_occasion: secondaryOccasion || '',
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(d.messages) || d.messages.length < 1) {
        throw new Error(d.detail || 'Could not create letters. Please try again.');
      }
      setComposeOptions(d.messages);
      if (d.source === 'fallback') {
        setComposeMsg('AI letters abhi available nahi hain, isliye ye ready letters dikh rahe hain.');
      }
    } catch (err) {
      setComposeMsg(err.message || 'Could not create letters.');
    } finally {
      setComposeBusy(false);
    }
  };

  const chooseComposeOption = (text) => {
    if (composeSource === 'ai') {
      // AI letter mein memory pehle se bunti hai, isliye suffix nahi lagana
      setMessage(text);
      setMessageIsCustom(true);
      setComposeOptions([]);
      return;
    }
    const cleanNick = nickname.trim();
    const cleanMem = memoryNote.trim();
    const prefix = cleanNick ? `${cleanNick} — ` : '';
    const suffix = cleanMem
      ? ` ${MEMORY_PREFIX[lang] || MEMORY_PREFIX.en} ${cleanMem.charAt(0).toLowerCase() + cleanMem.slice(1)}.`
      : '';
    setMessage(`${prefix}${text}${suffix}`);
    setMessageIsCustom(true);
    setComposeOptions([]);
  };

  const chooseComposeOptionLegacy = (text) => {
    const cleanNick = nickname.trim();
    const cleanMem = memoryNote.trim();
    const prefix = cleanNick ? `${cleanNick} — ` : '';
    const suffix = cleanMem
      ? ` ${MEMORY_PREFIX[lang] || MEMORY_PREFIX.en} ${cleanMem.charAt(0).toLowerCase() + cleanMem.slice(1)}.`
      : '';
    setMessage(`${prefix}${text}${suffix}`);
    setMessageIsCustom(true);
    setComposeOptions([]);
  };

  const handleComposePoeticOld = () => {
    const list = getTributeMessages(occasion, relationship, lang) || POETIC_TRIBUTES[relationship] || POETIC_TRIBUTES['Lover / Soulmate'];
    const nextIdx = (tributeIdx + 1) % list.length;
    setTributeIdx(nextIdx);
    const baseText = list[nextIdx];
    const cleanNick = nickname.trim();
    const cleanMem = memoryNote.trim();
    const prefix = cleanNick ? `${cleanNick} — ` : '';
    const suffix = cleanMem
      ? ` ${MEMORY_PREFIX[lang] || MEMORY_PREFIX.en} ${cleanMem.charAt(0).toLowerCase() + cleanMem.slice(1)}.`
      : '';
    setMessage(`${prefix}${baseText}${suffix}`);
  };

  const handleCardMouseMove = (e) => {
    if (window.innerWidth < 768) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setCardTilt({
      rx: (0.5 - y) * 7,
      ry: (x - 0.5) * 7,
      gx: Math.round(x * 100),
      gy: Math.round(y * 100),
    });
  };

  const handleCardMouseLeave = () => {
    setCardTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const finalizeSettledMonument = useCallback(
    (verifyData, enforcedUsd, isLiveTest = false) => {
      const finalShareUrl = `${window.location.origin}${window.location.pathname}?tribute=${verifyData.token}`;
      const record = {
        verified: true,
        token: verifyData.token,
        serial_id: verifyData.serial_id,
        share_url: finalShareUrl,
        recipient_name: recipientName.trim(),
        sender_name: senderName.trim(),
        relationship,
        nickname: nickname.trim(),
        dedication_date: dedicationDate.trim() || NEW_YEAR_DEFAULT_DATE,
        star_alignment: starAlignment.trim() || 'Lyra • Vega Zenith',
        symphony_id: symphonyId,
        memory_note: memoryNote.trim(),
        message: normalizeMessageQuotes(message),
        amount_usd: enforcedUsd,
        show_amount: showAmount,
        occasion,
        secondary_occasion: secondaryOccasion || null,
        birthday_config: hasBirthdayOccasion(occasion, secondaryOccasion)
          ? normalizeBirthdayConfig(verifyData.birthday_config || birthdayConfig)
          : null,
        birthday_interaction: {
          candles_blown_at: null,
          cake_cut_at: null,
          bite_sent_at: null,
          ...(verifyData.birthday_interaction || {}),
        },
        photo_url: verifyData.photo_url || null,
        audio_url: verifyData.audio_url || null,
        photos:
          Array.isArray(verifyData.photos) && verifyData.photos.length > 0
            ? verifyData.photos
            : verifyData.photo_url
              ? [{ url: verifyData.photo_url, caption: '' }]
              : [],
        video_url: verifyData.video_url || null,
        video_public_id: verifyData.video_public_id || null,
        video_duration: verifyData.video_duration || null,
        pre_reveal_mode: isApologyCard(occasion, secondaryOccasion) ? 'none' : preRevealMode,
        pre_reveal_responses: null,
        is_live_test: isLiveTest || Boolean(verifyData.is_live_test),
        minted_at: new Date().toISOString(),
      };
      setMediaUploadTargetToken(verifyData.token);
      if (
        mediaDraftRef.current.photos.length ||
        mediaDraftRef.current.video ||
        mediaDraftRef.current.voice
      ) {
        const targetOperation = mediaDraftWriteQueueRef.current.catch(() => {}).then(async () => {
          const currentDraft = mediaDraftRef.current;
          if (!currentDraft.photos.length && !currentDraft.video && !currentDraft.voice) return;
          const targetedDraft = { ...currentDraft, targetToken: verifyData.token };
          await writeMediaDraft(targetedDraft);
          mediaDraftRef.current = targetedDraft;
          setMediaDraft(targetedDraft);
        });
        mediaDraftWriteQueueRef.current = targetOperation;
        targetOperation.catch((error) => {
          setMediaDraftStorageAvailable(false);
          setMediaUploadError(error.message || 'Could not associate staged media with the paid tribute.');
        });
      }
      setSettledData(record);
      saveToLocalVault(record);
      setBurstTrigger((n) => n + 1);
    },
    [
      recipientName,
      senderName,
      relationship,
      nickname,
      dedicationDate,
      starAlignment,
      symphonyId,
      memoryNote,
      message,
      showAmount,
      occasion,
      secondaryOccasion,
      birthdayConfig,
      preRevealMode,
      saveToLocalVault,
    ]
  );

  const handleCashfreeCheckout = async (isLiveTest = false) => {
    const clientRequestId = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`).replace(/-/g, '').slice(0, 40);
    setPaymentError('');
    if (mediaStagingRef.current) {
      setPaymentError(T.media_staging_wait);
      return;
    }
    if (
      isMediaDraftForDifferentTribute(
        mediaDraftRef.current,
        settledData?.token || '',
        pendingCheckoutToken,
      )
    ) {
      setMediaPanelOpen(true);
      setPaymentError('');
      return;
    }
    if (HIGH_TIER_LOCKED && Number(amountUsd) > MAX_ACTIVE_TIER_USD) {
      setAmountUsd(MAX_ACTIVE_TIER_USD);
      return;
    }
    const enforcedUsd = clampUsd(amountUsd);
    setAmountUsd(enforcedUsd);

    if (!recipientName.trim() || !senderName.trim() || message.trim().length < 5) {
      setPaymentError('Please enter Recipient Name, Your Name, and a Tribute Message before settling.');
      return;
    }

    if (isLiveTest) {
      setProcessingLiveTest(true);
    } else {
      setProcessingPayment(true);
    }

    try {
      await mediaDraftWriteQueueRef.current;
      // Cold start ke liye ek warm-up ping pehle
      await fetch(`${API_URL}/api/ping`).catch(() => {});
      const orderPayload = {
          recipient_name: recipientName.trim(),
          sender_name: senderName.trim(),
          relationship,
          nickname: nickname.trim(),
          dedication_date: dedicationDate.trim() || NEW_YEAR_DEFAULT_DATE,
          star_alignment: starAlignment.trim() || 'Lyra • Vega Zenith',
          symphony_id: symphonyId,
          memory_note: memoryNote.trim(),
          message: normalizeMessageQuotes(message),
          amount_usd: enforcedUsd,
          show_amount: showAmount,
          is_live_test: isLiveTest,
          occasion,
          secondary_occasion: secondaryOccasion || '',
          locale: lang,
          pre_reveal_mode: isApologyCard(occasion, secondaryOccasion) ? 'none' : preRevealMode,
          unlock_at: unlockDate,
          birthday_config: hasBirthdayOccasion(occasion, secondaryOccasion) ? normalizeBirthdayConfig(birthdayConfig) : undefined,
          owner_key: getOwnerKey(),
          client_request_id: clientRequestId,
      };
      const orderFingerprint = JSON.stringify({ ...orderPayload, client_request_id: '' });
      if (
        pendingCheckoutRef.current &&
        pendingCheckoutRef.current.fingerprint !== orderFingerprint
      ) {
        pendingCheckoutRef.current = null;
        setPendingCheckoutToken('');
        await updateMediaDraft((current) => ({
          ...current,
          targetToken: '',
          pendingOrder: null,
          photos: current.photos.map((photo) => ({ ...photo, uploaded: null, status: 'queued' })),
          video: current.video ? { ...current.video, uploaded: null, status: 'queued' } : null,
          voice: current.voice ? { ...current.voice, uploaded: null, status: 'queued' } : null,
        }));
      }
      let orderData = pendingCheckoutRef.current?.fingerprint === orderFingerprint
        ? pendingCheckoutRef.current.order
        : null;
      if (!orderData) {
        const orderRes = await fetch(`${API_URL}/api/tributes/create-order`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload),
        });

        orderData = await orderRes.json();
        if (orderRes.status === 409) {
          throw new Error(orderData.detail || 'Ek payment already chal rahi hai. Thoda ruk kar refresh karein.');
        }
        if (!orderRes.ok) {
          throw new Error(orderData.detail || 'Could not initialize Cashfree payment order.');
        }
        pendingCheckoutRef.current = { order: orderData, fingerprint: orderFingerprint };
        setPendingCheckoutToken(orderData.token);
        if (
          mediaDraftRef.current.photos.length ||
          mediaDraftRef.current.video ||
          mediaDraftRef.current.voice
        ) {
          await updateMediaDraft((current) => ({
            ...current,
            targetToken: orderData.token,
            pendingOrder: pendingCheckoutRef.current,
          }));
        }
      }

      const stagedDraft = mediaDraftRef.current;
      if (stagedDraft.photos.length || stagedDraft.video || stagedDraft.voice) {
        setMediaUploadTargetToken(orderData.token);
        setMediaPanelOpen(true);
        const uploaded = await uploadStagedMedia(orderData.token);
        await mediaDraftWriteQueueRef.current;
        const issues = getMediaReadinessIssues({
          photos: mediaDraftRef.current.photos,
          video: mediaDraftRef.current.video,
          voice: mediaDraftRef.current.voice,
          labels: {
            photo: makeT(lang).media_photo_label,
            video: makeT(lang).media_video_label,
            voice: makeT(lang).media_voice_label,
          },
        });
        if (!uploaded || issues.length) {
          const names = issues.map((item) => item.label).join(', ');
          const warning = makeT(lang).media_checkout_blocked.replace('{items}', names);
          setPaymentError(warning);
          if (uploaded) setMediaUploadError(warning);
          return;
        }
      }

      if (!window.Cashfree) {
        throw new Error('Cashfree SDK failed to load. Please check your internet connection and refresh.');
      }

      const cashfree = window.Cashfree({
        mode: orderData.cashfree_env || gatewayConfig.cashfree_env || 'production',
      });

      const result = await cashfree.checkout({
        paymentSessionId: orderData.payment_session_id,
        redirectTarget: '_modal',
      });

      if (result && result.error) {
        pendingCheckoutRef.current = null;
        setPendingCheckoutToken('');
        // Order ko FAILED mark karne ke liye backend ko batao (best effort)
        fetch(`${API_URL}/api/tributes/${encodeURIComponent(orderData.token)}/mark-failed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key: getOwnerKey() }),
        }).catch(() => {});
        await updateMediaDraft((current) => ({
          ...current,
          targetToken: '',
          pendingOrder: null,
          photos: current.photos.map((photo) => ({ ...photo, uploaded: null, status: 'queued' })),
          video: current.video ? { ...current.video, uploaded: null, status: 'queued' } : null,
          voice: current.voice ? { ...current.voice, uploaded: null, status: 'queued' } : null,
        }));
        setMediaUploadTargetToken('');
        throw new Error(result.error.message || 'Cashfree payment cancelled or failed.');
      }

      const verifyRes = await fetch(`${API_URL}/api/tributes/verify-payment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token: orderData.token,
          cashfree_order_id: orderData.order_id,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.verified) {
        throw new Error(verifyData.detail || 'Cashfree payment verification failed.');
      }

      pendingCheckoutRef.current = null;
      setPendingCheckoutToken('');
      try {
        await updateMediaDraft((current) => ({
          ...current,
          photos: [],
          video: null,
          voice: null,
          targetToken: '',
          pendingOrder: null,
        }));
      } catch (error) {
        console.error('Could not clear the completed media checkout draft.', error);
        setMediaUploadError(error.message || 'The completed media draft could not be cleared.');
      }
      const tributeRes = await fetch(`${API_URL}/api/tributes/${encodeURIComponent(orderData.token)}`);
      const tributeData = tributeRes.ok ? await tributeRes.json() : {};
      finalizeSettledMonument({ ...verifyData, ...tributeData }, enforcedUsd, isLiveTest);
    } catch (err) {
      setPaymentError(err.message || 'Unable to complete Cashfree payment.');
    } finally {
      setProcessingPayment(false);
      setProcessingLiveTest(false);
    }
  };

  const handleLocalhostSimulate = async () => {
    setPaymentError('');
    if (HIGH_TIER_LOCKED && Number(amountUsd) > MAX_ACTIVE_TIER_USD) {
      setAmountUsd(MAX_ACTIVE_TIER_USD);
      return;
    }
    const enforcedUsd = clampUsd(amountUsd);
    setAmountUsd(enforcedUsd);

    if (!recipientName.trim() || !senderName.trim() || message.trim().length < 5) {
      setPaymentError('Please enter Recipient Name, Your Name, and a Tribute Message before simulating.');
      return;
    }

    setSimulatingLocal(true);
    try {
      const res = await fetch(`${API_URL}/api/tributes/dev-simulate-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient_name: recipientName.trim(),
          sender_name: senderName.trim(),
          relationship,
          nickname: nickname.trim(),
          dedication_date: dedicationDate.trim() || NEW_YEAR_DEFAULT_DATE,
          star_alignment: starAlignment.trim() || 'Lyra • Vega Zenith',
          symphony_id: symphonyId,
          memory_note: memoryNote.trim(),
          message: normalizeMessageQuotes(message),
          amount_usd: enforcedUsd,
          show_amount: showAmount,
          pre_reveal_mode: isApologyCard(occasion, secondaryOccasion) ? 'none' : preRevealMode,
          locale: lang,
          occasion,
          secondary_occasion: secondaryOccasion || '',
          unlock_at: unlockDate,
          birthday_config: hasBirthdayOccasion(occasion, secondaryOccasion) ? normalizeBirthdayConfig(birthdayConfig) : undefined,
          owner_key: getOwnerKey(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        throw new Error(data.detail || 'Localhost simulation failed.');
      }
      finalizeSettledMonument(data, enforcedUsd);
    } catch (err) {
      setPaymentError(err.message || 'Could not simulate localhost settlement. Is FastAPI running on port 8000?');
    } finally {
      setSimulatingLocal(false);
    }
  };

  const handleDownloadKeepsake = async (dataObj, format = 'certificate') => {
    if (!dataObj || (!dataObj.verified && !dataObj.token)) return;
    const tInfo = getTierConfig(dataObj.amount_usd);
    const rTheme = getRelationshipTheme(dataObj.relationship, dataObj.occasion || occasion);
    const isStory = format === 'story';

    const W = 1080;
    const H = isStory ? 1920 : 1350;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(W / 2, H * 0.28, 60, W / 2, H * 0.5, H * 0.72);
    grad.addColorStop(0, rTheme.skyCenter);
    grad.addColorStop(0.62, rTheme.skyMid);
    grad.addColorStop(1, '#040406');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = 'rgba(253, 230, 138, 0.35)';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 257) % (W - 160)) + 80;
      const sy = ((i * 389) % (H - 160)) + 80;
      const sr = (i % 3) + 1.2;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 4;
    ctx.strokeRect(44, 44, W - 88, H - 88);
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(62, 62, W - 124, H - 124);

    const topY = isStory ? 145 : 112;
    drawCrestOnCanvas(ctx, W / 2, topY, isStory ? 1.15 : 0.95);

    ctx.fillStyle = '#D4AF37';
    ctx.font = '600 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(T.poster_monument_label, W / 2, topY + 76);

    ctx.fillStyle = tInfo.accent;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(`${tInfo.code}  •  SERIAL #${dataObj.serial_id}`, W / 2, topY + 110);

    const dateLine = `${dataObj.dedication_date || NEW_YEAR_DEFAULT_DATE}  •  ${
      dataObj.star_alignment || 'Lyra • Vega Zenith'
    }`;
    ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
    ctx.font = '500 16px system-ui, sans-serif';
    ctx.fillText(dateLine, W / 2, topY + 142);

    ctx.fillStyle = '#FEF3C7';
    ctx.font = 'italic 52px Georgia, serif';
    ctx.fillText(getInitials(dataObj.recipient_name, dataObj.sender_name), W / 2, topY + 210);

    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.beginPath();
    ctx.moveTo(240, topY + 242);
    ctx.lineTo(840, topY + 242);
    ctx.stroke();

    const bodyStartY = topY + 295;
    ctx.fillStyle = 'rgba(250, 246, 238, 0.65)';
    ctx.font = '500 18px system-ui, sans-serif';
    ctx.fillText('COMMISSIONED EXCLUSIVELY FOR', W / 2, bodyStartY);

    ctx.fillStyle = '#FAF6EE';
    ctx.font = '700 62px Georgia, serif';
    ctx.fillText(dataObj.recipient_name, W / 2, bodyStartY + 72);

    if (dataObj.nickname) {
      ctx.fillStyle = '#D4AF37';
      ctx.font = 'italic 26px Georgia, serif';
      ctx.fillText(`“${dataObj.nickname}”`, W / 2, bodyStartY + 118);
    }

    ctx.fillStyle = '#F5EFE2';
    ctx.font = isStory ? 'italic 31px Georgia, serif' : 'italic 27px Georgia, serif';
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

    let y = bodyStartY + (isStory ? 210 : 185);
    const maxLines = isStory ? 13 : 8;
    const lineGap = isStory ? 50 : 42;
    lines.slice(0, maxLines).forEach((line) => {
      ctx.fillText(line, W / 2, y);
      y += lineGap;
    });

    const footerBaseY = isStory ? 1480 : 1035;

    if (dataObj.show_amount) {
      ctx.fillStyle = 'rgba(212, 175, 55, 0.14)';
      ctx.fillRect(285, footerBaseY, 510, 52);
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(285, footerBaseY, 510, 52);
      ctx.fillStyle = '#FDE68A';
      ctx.font = '700 20px system-ui, sans-serif';
      const badgeLabel = dataObj.is_live_test
        ? 'VERIFIED ₹1.00 COMMUNITY BLESSING EDITION'
        : T.poster_tribute_label.replace('{amount}', formatUsd(dataObj.amount_usd));
      ctx.fillText(badgeLabel, W / 2, footerBaseY + 33);
    }

    ctx.fillStyle = '#FAF6EE';
    ctx.font = 'italic 32px Georgia, serif';
    ctx.fillText(`${makeT(lang).devotion_signoff} ${dataObj.sender_name}`, W / 2, footerBaseY + 105);

    const liveVaultUrl =
      dataObj.share_url ||
      `${window.location.origin}${window.location.pathname}?tribute=${encodeURIComponent(dataObj.token)}`;

    try {
      const qrCanvas = document.createElement('canvas');
      await QRCode.toCanvas(qrCanvas, liveVaultUrl, {
        width: 124,
        margin: 1,
        color: {
          dark: '#090A0F',
          light: '#FDE68A',
        },
      });
      const qrX = W / 2 - 62;
      const qrY = footerBaseY + 128;
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 2;
      ctx.strokeRect(qrX - 6, qrY - 6, 136, 136);
      ctx.drawImage(qrCanvas, qrX, qrY, 124, 124);

      ctx.fillStyle = 'rgba(212, 175, 55, 0.85)';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.fillText('SCAN TO UNVEIL LIVE INTERACTIVE MONUMENT & SYMPHONY', W / 2, qrY + 154);
    } catch {
      ctx.fillStyle = 'rgba(212, 175, 55, 0.72)';
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillText('CRYPTOGRAPHICALLY VERIFIED & MINTED BY ÉTOILE PRIVÉE ATELIER', W / 2, footerBaseY + 170);
    }

    const link = document.createElement('a');
    link.download = isStory
      ? `Etoile-Privee-Story-${dataObj.serial_id || 'Keepsake'}.png`
      : `Etoile-Privee-24K-${dataObj.serial_id || 'Keepsake'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Canvas se re-encode: EXIF (location, camera data) hat jaata hai, size bhi kam hota hai
const stripAndCompressImage = (file) =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const maxSide = 1600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(url);
            if (!blob) return reject(new Error('Image could not be processed.'));
            resolve(new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
          },
          'image/jpeg',
          0.85
        );
      } catch (e) {
        URL.revokeObjectURL(url);
        reject(e);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This image could not be read. Try another file.'));
    };
    img.src = url;
  });

  const savedMediaPhotos = useMemo(
    () =>
      Array.isArray(settledData?.photos) && settledData.photos.length > 0
        ? settledData.photos
        : settledData?.photo_url
          ? [{ url: settledData.photo_url, caption: '' }]
          : [],
    [settledData],
  );
  const savedMediaPhotosRef = useRef(savedMediaPhotos);
  savedMediaPhotosRef.current = savedMediaPhotos;
  const mediaDraftBelongsToView = !isMediaDraftForDifferentTribute(
    mediaDraft,
    settledData?.token || '',
    pendingCheckoutToken,
  );
  const displayedMediaPhotos = useMemo(
    () => [
      ...savedMediaPhotos.map((photo) => ({
        ...photo,
        status: 'attached',
        source: 'saved',
        mediaKey: photo.public_id || `legacy:${photo.url}`,
      })),
      ...(mediaDraftBelongsToView ? mediaDraft.photos : []).map((photo) => ({
        ...photo,
        url: photo.uploaded?.url || '',
        source: 'staged',
        mediaKey: photo.id,
      })),
    ],
    [mediaDraft.photos, mediaDraftBelongsToView, savedMediaPhotos],
  );
  const creatorPreviewVideo = useMemo(() => {
    if (settledData?.video_url) {
      return {
        url: settledData.video_url,
        duration: settledData.video_duration,
        source: 'saved',
        status: 'attached',
      };
    }
    if (mediaDraft.video && mediaDraftBelongsToView) {
      return { ...mediaDraft.video, source: 'staged' };
    }
    return null;
  }, [mediaDraft.video, mediaDraftBelongsToView, settledData]);
  const creatorPreviewVoice = useMemo(() => {
    if (settledData?.audio_url) {
      return { url: settledData.audio_url, source: 'saved', status: 'attached' };
    }
    if (mediaDraft.voice && mediaDraftBelongsToView) {
      return { ...mediaDraft.voice, source: 'staged' };
    }
    return null;
  }, [mediaDraft.voice, mediaDraftBelongsToView, settledData]);

  const updateMediaDraft = useCallback((updater) => {
    const operation = mediaDraftWriteQueueRef.current.catch(() => {}).then(async () => {
      const current = mediaDraftRef.current;
      const next = typeof updater === 'function' ? updater(current) : updater;
      await writeMediaDraft(next);
      mediaDraftRef.current = next;
      setMediaDraft(next);
      setMediaDraftStorageAvailable(true);
      setMediaUploadError('');
      return next;
    });
    mediaDraftWriteQueueRef.current = operation;
    operation.catch((error) => {
      setMediaDraftStorageAvailable(false);
      setMediaUploadError(error.message || 'Could not save staged media in IndexedDB.');
    });
    return operation;
  }, []);

  const discardOldStagedMedia = async () => {
    if (mediaUploadBusy || mediaStagingBusy) return;
    const counts = getStagedMediaCounts(mediaDraftRef.current);
    const summary = counts.photos + counts.video + counts.voice > 0
      ? makeT(lang).media_staged_summary
          .replace('{photos}', String(counts.photos))
          .replace('{video}', String(counts.video))
          .replace('{voice}', String(counts.voice))
      : makeT(lang).media_staged_none;
    if (!window.confirm(makeT(lang).media_discard_confirm.replace('{summary}', summary))) return;
    try {
      await updateMediaDraft(createEmptyMediaDraft());
      pendingCheckoutRef.current = null;
      setPendingCheckoutToken('');
      setMediaUploadTargetToken('');
      setMediaUploadStatus('');
      setMediaUploadPercent(0);
      setMediaUploadProgressById({});
      setPaymentError('');
    } catch (error) {
      setMediaUploadError(error.message || makeT(lang).media_discard_error);
    }
  };

  const syncSettledMedia = useCallback((changes) => {
    const token = settledData?.token;
    setSettledData((current) => (current ? { ...current, ...changes } : current));
    if (!token) return;
    setMintedVault((current) => {
      const updated = current.map((item) => (item.token === token ? { ...item, ...changes } : item));
      try {
        localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Keep the in-memory vault current if local storage is full.
      }
      return updated;
    });
  }, [settledData?.token]);

  useEffect(() => {
   const token = settledData?.token;
   const file = birthdaySurprisePhotoFile;
   if (!token || !hasBirthdayOccasion(settledData?.occasion, settledData?.secondary_occasion) || !file || birthdayPhotoUploadTokenRef.current === token) {
     return undefined;
   }
   birthdayPhotoUploadTokenRef.current = token;
   let active = true;
   setBirthdayPhotoBusy(true);
   setBirthdayPhotoError('');
   uploadBirthdaySurprisePhoto(token, file)
     .then((config) => {
       if (!active) return;
       const normalized = normalizeBirthdayConfig(config);
       syncSettledMedia({ birthday_config: normalized });
       setBirthdayConfig(normalized);
       setBirthdaySurprisePhotoFile(null);
     })
     .catch((error) => {
       console.error('Birthday finale photo upload failed.', error);
       birthdayPhotoUploadTokenRef.current = '';
       if (active) setBirthdayPhotoError(birthdayText(lang, 'photo_upload_error'));
     })
     .finally(() => {
       if (active) setBirthdayPhotoBusy(false);
     });
   return () => {
     active = false;
   };
  }, [birthdaySurprisePhotoFile, lang, settledData?.occasion, settledData?.token, syncSettledMedia]);

  useEffect(() => {
    const token = settledData?.token;
    const blob = birthdayVoiceWishBlob;
    if (!token || !hasBirthdayOccasion(settledData?.occasion, settledData?.secondary_occasion) || !blob || birthdayVoiceUploadTokenRef.current === token) {
      return undefined;
    }
    birthdayVoiceUploadTokenRef.current = token;
    let active = true;
    setBirthdayVoiceBusy(true);
    setBirthdayVoiceError('');
    uploadBirthdayVoiceWish(token, blob)
      .then((config) => {
        if (!active) return;
        const normalized = normalizeBirthdayConfig(config);
        syncSettledMedia({ birthday_config: normalized });
        setBirthdayConfig(normalized);
        setBirthdayVoiceWishBlob(null);
      })
      .catch((error) => {
        console.error('Birthday voice wish upload failed.', error);
        birthdayVoiceUploadTokenRef.current = '';
        if (active) setBirthdayVoiceError(birthdayText(lang, 'voice_wish_upload_error'));
      })
      .finally(() => {
        if (active) setBirthdayVoiceBusy(false);
      });
    return () => {
      active = false;
    };
  }, [birthdayVoiceWishBlob, lang, settledData?.occasion, settledData?.token, syncSettledMedia]);

  const syncStagedPhotoOrder = useCallback(async (token, photos) => {
    if (!token || !photos.length || photos.some((photo) => photo.status !== 'attached')) return;
    const response = await fetch(`${API_URL}/api/tributes/${encodeURIComponent(token)}/photos`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: getOwnerKey(),
        photos: photos.map((photo) => ({
          public_id: photo.uploaded?.public_id,
          caption: photo.caption || '',
        })),
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.detail || 'Could not save photo order and captions.');
    if (settledData?.token === token) syncSettledMedia({ photos: data.photos });
  }, [settledData, syncSettledMedia]);

  const handleStagePhoto = async (rawFile) => {
    if (!rawFile) return;
    if (!mediaDraftBelongsToView) {
      setMediaUploadError(T.media_draft_target_error);
      return;
    }
    if (!mediaDraftStorageAvailable) {
      setMediaUploadError(makeT(lang).media_storage_error);
      return;
    }
    if (savedMediaPhotos.length + mediaDraftRef.current.photos.length >= 5) {
      setMediaUploadError(T.media_photo_limit_error);
      return;
    }
    if (settledData?.token) setMediaUploadTargetToken(settledData.token);
    mediaStagingRef.current = true;
    setMediaStagingBusy(true);
    try {
      const file = await stripAndCompressImage(rawFile);
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        throw new Error(T.media_photo_size_error);
      }
      await updateMediaDraft((current) => ({
        ...current,
        targetToken: settledData?.token || current.targetToken,
        photos: [
          ...current.photos,
          {
            id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
            file,
            caption: '',
            status: 'queued',
          },
        ],
      }));
    } catch (error) {
      setMediaUploadError(error.message || 'Photo could not be staged.');
    } finally {
      mediaStagingRef.current = false;
      setMediaStagingBusy(false);
    }
  };

  const handleStageVideo = async (file) => {
    if (!file) return;
    if (!mediaDraftBelongsToView) {
      setMediaUploadError(T.media_draft_target_error);
      return;
    }
    if (!mediaDraftStorageAvailable) {
      setMediaUploadError(T.media_storage_error);
      return;
    }
    const extension = file.name.split('.').pop()?.toLowerCase();
    const allowed = ['video/mp4', 'video/webm', 'video/quicktime'].includes(file.type) ||
      ['mp4', 'webm', 'mov'].includes(extension);
    if (!allowed) {
      setMediaUploadError(T.media_video_type_error);
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setMediaUploadError(T.media_video_size_error);
      return;
    }
    if (settledData?.token) setMediaUploadTargetToken(settledData.token);
    mediaStagingRef.current = true;
    setMediaStagingBusy(true);
    try {
      const metadata = await readVideoMetadata(file);
      if (!Number.isFinite(metadata.duration) || metadata.duration < 0) {
        throw new Error(T.media_video_read_error);
      }
      if (metadata.duration > 60) {
        throw new Error(T.media_video_duration_error);
      }
      await updateMediaDraft((current) => ({
        ...current,
        targetToken: settledData?.token || current.targetToken,
        video: {
          id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
          file,
          duration: metadata.duration,
          status: 'queued',
        },
      }));
    } catch (error) {
      setMediaUploadError(error.message || T.media_video_read_error);
    } finally {
      mediaStagingRef.current = false;
      setMediaStagingBusy(false);
    }
  };

  const handleStageVoice = async (blob) => {
    if (!blob) {
      const currentVoice = mediaDraftRef.current.voice;
      const token = mediaUploadTargetToken || settledData?.token;
      if (currentVoice?.status === 'attached' && token) {
        const response = await fetch(
          `${API_URL}/api/tributes/${encodeURIComponent(token)}/audio/delete`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: getOwnerKey() }),
          }
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || 'Could not remove the uploaded voice note.');
      }
      await updateMediaDraft((draft) => ({ ...draft, voice: null }));
      setMediaUploadError('');
      setPaymentError('');
      return;
    }
    if (!mediaDraftStorageAvailable) {
      setMediaUploadError(T.media_storage_error);
      throw new Error(T.media_storage_error);
    }
    if (blob.size > 3 * 1024 * 1024) {
      setMediaUploadError(T.media_voice_size_error);
      throw new Error(T.media_voice_size_error);
    }
    try {
      await updateMediaDraft((draft) => ({
        ...draft,
        targetToken: settledData?.token || draft.targetToken,
        voice: {
          id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
          file: blob,
          status: 'queued',
        },
      }));
      setMediaUploadError('');
      setPaymentError('');
    } catch (error) {
      setMediaUploadError(error.message || T.media_storage_error);
      throw error;
    }
  };

  const updateSavedPhotoList = async (photos) => {
    if (!settledData?.token) return;
    const operation = photoMutationQueueRef.current.catch(() => {}).then(async () => {
      const current = savedMediaPhotosRef.current;
      const next = typeof photos === 'function' ? photos(current) : photos;
      const response = await fetch(`${API_URL}/api/tributes/${encodeURIComponent(settledData.token)}/photos`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: getOwnerKey(),
          photos: next.map(({ public_id, url, caption }) => ({ public_id: public_id || null, url, caption })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || 'Could not update the photo order or caption.');
      savedMediaPhotosRef.current = data.photos;
      syncSettledMedia({ photos: data.photos });
      return data.photos;
    });
    photoMutationQueueRef.current = operation;
    return operation;
  };

  const moveMediaPhoto = async (index, direction) => {
    const targetIndex = index + direction;
    const current = displayedMediaPhotos;
    if (targetIndex < 0 || targetIndex >= current.length || current[targetIndex].source !== current[index].source) {
      return;
    }
    try {
      if (current[index].source === 'staged') {
        const updated = await updateMediaDraft((draft) => {
          const photos = [...draft.photos];
          const stagedIndex = photos.findIndex((photo) => photo.id === current[index].id);
          const stagedTarget = photos.findIndex((photo) => photo.id === current[targetIndex].id);
          if (stagedIndex < 0 || stagedTarget < 0) return draft;
          [photos[stagedIndex], photos[stagedTarget]] = [photos[stagedTarget], photos[stagedIndex]];
          return { ...draft, photos };
        });
        await syncStagedPhotoOrder(mediaUploadTargetToken || settledData?.token, updated.photos);
      } else {
        const firstKey = current[index].mediaKey;
        const secondKey = current[targetIndex].mediaKey;
        await updateSavedPhotoList((photos) => {
          const currentKeys = photos.map((photo) => photo.public_id || `legacy:${photo.url}`);
          const firstIndex = currentKeys.indexOf(firstKey);
          const secondIndex = currentKeys.indexOf(secondKey);
          if (firstIndex < 0 || secondIndex < 0) return photos;
          const reordered = [...photos];
          [reordered[firstIndex], reordered[secondIndex]] = [reordered[secondIndex], reordered[firstIndex]];
          return reordered;
        });
      }
    } catch (error) {
      setMediaUploadError(error.message || 'Could not reorder photos.');
    }
  };

  const saveMediaCaption = async (photo, caption) => {
    const cleanCaption = caption.slice(0, 120);
    try {
      if (photo.source === 'staged') {
        const updated = await updateMediaDraft((draft) => ({
          ...draft,
          photos: draft.photos.map((item) => (item.id === photo.id ? { ...item, caption: cleanCaption } : item)),
        }));
        if (photo.status === 'attached') {
          await syncStagedPhotoOrder(mediaUploadTargetToken || settledData?.token, updated.photos);
        }
      } else {
        await updateSavedPhotoList((photos) =>
          photos.map((item) =>
            (item.public_id || `legacy:${item.url}`) === photo.mediaKey
              ? { ...item, caption: cleanCaption }
              : item
          )
        );
      }
    } catch (error) {
      setMediaUploadError(error.message || 'Could not save the photo caption.');
    }
  };

  const removeMediaPhoto = async (photo) => {
    try {
      if (photo.source === 'staged') {
        if (photo.status === 'attached' && mediaUploadTargetToken) {
          const response = await fetch(
            `${API_URL}/api/tributes/${encodeURIComponent(mediaUploadTargetToken)}/photos/delete`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ key: getOwnerKey(), public_id: photo.uploaded?.public_id }),
            }
          );
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.detail || 'Could not remove this uploaded photo.');
        }
        await updateMediaDraft((draft) => ({
          ...draft,
          photos: draft.photos.filter((item) => item.id !== photo.id),
        }));
        setMediaUploadProgressById((current) => {
          const next = { ...current };
          delete next[photo.id];
          return next;
        });
        return;
      }
      const response = await fetch(`${API_URL}/api/tributes/${encodeURIComponent(settledData.token)}/photos/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          key: getOwnerKey(),
          public_id: photo.public_id || null,
          legacy: !photo.public_id,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || 'Could not remove this photo.');
      syncSettledMedia({ photos: data.photos, photo_url: photo.public_id ? settledData.photo_url : null });
    } catch (error) {
      setMediaUploadError(error.message || 'Could not remove this photo.');
    }
  };

  const removeFirstPendingMedia = async () => {
    const pendingPhoto =
      mediaDraftRef.current.photos.find((photo) => photo.status !== 'attached') ||
      mediaDraftRef.current.photos[0];
    if (pendingPhoto) {
      await removeMediaPhoto({ ...pendingPhoto, source: 'staged' });
      setPaymentError('');
      setMediaUploadError('');
      return;
    }
    if (mediaDraftRef.current.video) {
      if (mediaDraftRef.current.video.status === 'attached' && mediaUploadTargetToken) {
        const response = await fetch(
          `${API_URL}/api/tributes/${encodeURIComponent(mediaUploadTargetToken)}/video`,
          {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: getOwnerKey() }),
          }
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.detail || 'Could not remove the uploaded video.');
      }
      await updateMediaDraft((draft) => ({ ...draft, video: null }));
      setPaymentError('');
      setMediaUploadError('');
      return;
    }
    if (mediaDraftRef.current.voice) {
      await handleStageVoice(null);
    }
  };

  const uploadStagedMedia = useCallback(async (token) => {
    if (!token || mediaUploadLockRef.current) return false;
    const draft = mediaDraftRef.current;
    if (!draft.photos.length && !draft.video && !draft.voice) return true;
    if (!mediaDraftStorageAvailable) {
      setMediaUploadError(makeT(lang).media_storage_error);
      return false;
    }
    mediaUploadLockRef.current = true;
    setMediaUploadBusy(true);
    setMediaUploadIsVideo(false);
    setMediaUploadError('');
    const encToken = encodeURIComponent(token);
    const key = getOwnerKey();
    const strings = makeT(lang);
    let photoNumber = 0;
    const photoTotal = draft.photos.length;
    try {
      if (mediaDraftRef.current.targetToken !== token) {
        await updateMediaDraft((current) => ({ ...current, targetToken: token }));
      }
      while (mediaDraftRef.current.photos.some((photo) => photo.status !== 'attached')) {
        const photo = mediaDraftRef.current.photos.find((item) => item.status !== 'attached');
        photoNumber = mediaDraftRef.current.photos.indexOf(photo) + 1;
        const initialProgress = photo.uploaded?.public_id ? 100 : 0;
        setMediaUploadProgressById((current) => ({ ...current, [photo.id]: initialProgress }));
        setMediaUploadPercent(initialProgress);
        mediaUploadItemRef.current = { kind: 'photo', id: photo.id };
        await updateMediaDraft((current) => ({
          ...current,
          photos: current.photos.map((item) =>
            item.id === photo.id ? { ...item, status: 'uploading' } : item
          ),
        }));
        const photoUploadLabel = strings.media_uploading_photo
          .replace('{current}', String(photoNumber))
          .replace('{total}', String(photoTotal));
        setMediaUploadStatus(
          `${photoUploadLabel} · ${strings.media_upload_progress_percent
            .replace('{uploaded}', String(initialProgress))
            .replace('{remaining}', String(100 - initialProgress))}`
        );
        let uploadedAsset = photo.uploaded || null;
        if (!uploadedAsset?.public_id) {
          const signResponse = await fetch(`${API_URL}/api/tributes/${encToken}/photos/sign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key }),
          });
          const sign = await signResponse.json().catch(() => ({}));
          if (!signResponse.ok) throw new Error(sign.detail || 'Could not sign the photo upload.');

          const form = new FormData();
          form.append('file', photo.file, photo.file.name || 'photo.jpg');
          appendCloudinarySignedParams(form, sign);
          const uploaded = await uploadCloudinaryFile(
            `https://api.cloudinary.com/v1_1/${sign.cloud_name}/image/upload`,
            form,
            (progress) => {
              setMediaUploadProgressById((current) => ({
                ...current,
                [photo.id]: progress.uploaded,
              }));
              setMediaUploadPercent(progress.uploaded);
              setMediaUploadStatus(
                `${photoUploadLabel} · ${strings.media_upload_progress_percent
                  .replace('{uploaded}', String(progress.uploaded))
                  .replace('{remaining}', String(progress.remaining))}`
              );
            },
            45000
          );
          uploadedAsset = {
            url: uploaded.secure_url,
            public_id: uploaded.public_id || sign.signed_params.public_id,
            resource_type: uploaded.resource_type || 'image',
          };
          await updateMediaDraft((current) => ({
            ...current,
            photos: current.photos.map((item) =>
              item.id === photo.id ? { ...item, uploaded: uploadedAsset, status: 'uploaded' } : item
            ),
          }));
        } else {
          await updateMediaDraft((current) => ({
            ...current,
            photos: current.photos.map((item) =>
              item.id === photo.id ? { ...item, status: 'uploading' } : item
            ),
          }));
        }
        const saveResponse = await fetch(`${API_URL}/api/tributes/${encToken}/photos`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key,
            public_id: normalizeCloudinaryPublicId(uploadedAsset.public_id),
            caption: photo.caption || '',
          }),
        });
        const saved = await saveResponse.json().catch(() => ({}));
        if (!saveResponse.ok) throw new Error(saved.detail || 'Photo uploaded but could not be attached.');
        syncSettledMedia({ photos: saved.photos });
        mediaUploadItemRef.current = null;
        await updateMediaDraft((current) => ({
          ...current,
          photos:
            settledData?.token === token
              ? current.photos.filter((item) => item.id !== photo.id)
              : current.photos.map((item) =>
                  item.id === photo.id ? { ...item, status: 'attached' } : item
                ),
        }));
      }

      const videoDraft = mediaDraftRef.current.video;
      if (videoDraft && videoDraft.status !== 'attached') {
        const initialProgress = videoDraft.uploaded?.public_id ? 100 : 0;
        setMediaUploadProgressById((current) => ({ ...current, [videoDraft.id]: initialProgress }));
        mediaUploadItemRef.current = { kind: 'video', id: videoDraft.id };
        await updateMediaDraft((current) => ({
          ...current,
          video: current.video ? { ...current.video, status: 'uploading' } : current.video,
        }));
        setMediaUploadIsVideo(true);
        setMediaUploadPercent(initialProgress);
        setMediaUploadStatus(strings.media_uploading_video.replace('{percent}', String(initialProgress)));
        let uploadedAsset = videoDraft.uploaded || null;
        if (!uploadedAsset?.public_id) {
          const signResponse = await fetch(`${API_URL}/api/tributes/${encToken}/video/sign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key }),
          });
          const sign = await signResponse.json().catch(() => ({}));
          if (!signResponse.ok) throw new Error(sign.detail || 'Could not sign the video upload.');
          const form = new FormData();
          form.append('file', videoDraft.file, videoDraft.file.name);
          appendCloudinarySignedParams(form, sign);
          const uploaded = await uploadCloudinaryFile(
            `https://api.cloudinary.com/v1_1/${sign.cloud_name}/video/upload`,
            form,
            (progress) => {
              setMediaUploadProgressById((current) => ({
                ...current,
                [videoDraft.id]: progress.uploaded,
              }));
              setMediaUploadPercent(progress.uploaded);
              setMediaUploadStatus(
                strings.media_uploading_video.replace('{percent}', String(progress.uploaded))
              );
            },
            300000
          );
          uploadedAsset = {
            url: uploaded.secure_url,
            public_id: sign.signed_params.public_id,
            resource_type: uploaded.resource_type || 'video',
          };
          await updateMediaDraft((current) => ({
            ...current,
            video: current.video
              ? { ...current.video, uploaded: uploadedAsset, status: 'uploaded' }
              : current.video,
          }));
        } else {
          await updateMediaDraft((current) => ({
            ...current,
            video: current.video ? { ...current.video, status: 'uploading' } : current.video,
          }));
        }
        const saveResponse = await fetch(`${API_URL}/api/tributes/${encToken}/video`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, public_id: normalizeCloudinaryPublicId(uploadedAsset.public_id) }),
        });
        const saved = await saveResponse.json().catch(() => ({}));
        if (!saveResponse.ok) throw new Error(saved.detail || 'Video could not be attached.');
        syncSettledMedia({
          video_url: saved.video_url,
          video_public_id: saved.video_public_id,
          video_duration: saved.video_duration,
        });
        mediaUploadItemRef.current = null;
        await updateMediaDraft((current) => ({
          ...current,
          video:
            settledData?.token === token
              ? null
              : current.video
                ? { ...current.video, status: 'attached' }
                : null,
        }));
      }
      const voiceDraft = mediaDraftRef.current.voice;
      if (voiceDraft && voiceDraft.status !== 'attached') {
        mediaUploadItemRef.current = { kind: 'voice', id: voiceDraft.id };
        await updateMediaDraft((current) => ({
          ...current,
          voice: current.voice ? { ...current.voice, status: 'uploading' } : current.voice,
        }));
        setMediaUploadIsVideo(true);
        setMediaUploadPercent(0);
        setMediaUploadStatus(strings.media_uploading_voice.replace('{percent}', '0'));
        let uploadedAsset = voiceDraft.uploaded || null;
        if (!uploadedAsset?.url) {
          const signResponse = await fetch(`${API_URL}/api/tributes/${encToken}/audio-sign`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key }),
          });
          const sign = await signResponse.json().catch(() => ({}));
          if (!signResponse.ok) throw new Error(sign.detail || 'Could not sign the voice-note upload.');
          const extension = voiceDraft.file.type.includes('mp4') ? 'mp4' : 'webm';
          const form = new FormData();
          form.append('file', voiceDraft.file, `voice.${extension}`);
          appendCloudinarySignedParams(form, sign);
          const uploaded = await uploadCloudinaryFile(
            `https://api.cloudinary.com/v1_1/${sign.cloud_name}/video/upload`,
            form,
            (progress) => {
              setMediaUploadPercent(progress.uploaded);
              setMediaUploadStatus(
                strings.media_uploading_voice.replace('{percent}', String(progress.uploaded))
              );
            },
            45000
          );
          uploadedAsset = {
            url: uploaded.secure_url,
            public_id: uploaded.public_id || sign.signed_params.public_id,
            resource_type: uploaded.resource_type || 'video',
          };
          await updateMediaDraft((current) => ({
            ...current,
            voice: current.voice
              ? { ...current.voice, uploaded: uploadedAsset, status: 'uploaded' }
              : current.voice,
          }));
        }
        const saveResponse = await fetch(`${API_URL}/api/tributes/${encToken}/audio`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, url: uploadedAsset.url }),
        });
        const saved = await saveResponse.json().catch(() => ({}));
        if (!saveResponse.ok) throw new Error(saved.detail || 'Voice note uploaded but could not be attached.');
        syncSettledMedia({ audio_url: uploadedAsset.url });
        mediaUploadItemRef.current = null;
        await updateMediaDraft((current) => ({
          ...current,
          voice:
            settledData?.token === token
              ? null
              : current.voice
                ? { ...current.voice, status: 'attached' }
                : null,
        }));
      }
      if (settledData?.token !== token) {
        await syncStagedPhotoOrder(token, mediaDraftRef.current.photos);
      }
      setMediaUploadStatus(strings.media_upload_complete);
      return true;
    } catch (error) {
      const failedItem = mediaUploadItemRef.current;
      if (failedItem) {
        await updateMediaDraft((current) => ({
          ...current,
          photos:
            failedItem.kind === 'photo'
              ? current.photos.map((item) =>
                  item.id === failedItem.id ? { ...item, status: 'failed' } : item
                )
              : current.photos,
          video:
            failedItem.kind === 'video' && current.video?.id === failedItem.id
              ? { ...current.video, status: 'failed' }
              : current.video,
          voice:
            failedItem.kind === 'voice' && current.voice?.id === failedItem.id
              ? { ...current.voice, status: 'failed' }
              : current.voice,
        }));
      }
      mediaUploadItemRef.current = null;
      setMediaUploadStatus(strings.media_upload_failed);
      setMediaUploadError(error.message || strings.media_upload_failed);
      return false;
    } finally {
      mediaUploadLockRef.current = false;
      setMediaUploadBusy(false);
    }
  }, [lang, mediaDraftStorageAvailable, settledData?.token, syncSettledMedia, syncStagedPhotoOrder, updateMediaDraft]);

  useEffect(() => {
    if (
      !settledData?.token ||
      settledData.token !== mediaUploadTargetToken ||
      !mediaDraftReady ||
      mediaUploadLockRef.current
    ) return;
    if (!mediaDraft.photos.length && !mediaDraft.video?.id && !mediaDraft.voice?.id) return;
    setMediaPanelOpen(true);
    uploadStagedMedia(settledData.token);
  }, [
    mediaDraft.photos.length,
    mediaDraft.video?.id,
    mediaDraft.voice?.id,
    mediaDraftReady,
    mediaUploadTargetToken,
    settledData?.token,
    uploadStagedMedia,
  ]);

  const deleteSavedVideo = async () => {
    if (!settledData?.token) return;
    try {
      const response = await fetch(`${API_URL}/api/tributes/${encodeURIComponent(settledData.token)}/video`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: getOwnerKey() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || 'Could not remove the video.');
      syncSettledMedia({ video_url: null, video_public_id: null, video_duration: null });
    } catch (error) {
      setMediaUploadError(error.message || 'Could not remove the video.');
    }
  };

  const renderMediaManager = () => {
    const stagedTribute = !mediaDraftBelongsToView && mediaDraft.targetToken
      ? mintedVault.find((item) => item.token === mediaDraft.targetToken)
      : null;
    const stagedCounts = getStagedMediaCounts(mediaDraft);
    const stagedSummary = stagedCounts.photos + stagedCounts.video + stagedCounts.voice > 0
      ? T.media_staged_summary
          .replace('{photos}', String(stagedCounts.photos))
          .replace('{video}', String(stagedCounts.video))
          .replace('{voice}', String(stagedCounts.voice))
      : T.media_staged_none;
    const savedVideo = settledData?.video_url
      ? {
          url: settledData.video_url,
          duration: settledData.video_duration,
          saved: true,
        }
      : null;
    const stagedVideo = mediaDraft.video && mediaDraftBelongsToView
      ? {
          id: mediaDraft.video.id,
          file: mediaDraft.video.file,
          duration: mediaDraft.video.duration,
          status: mediaDraft.video.status,
          uploaded: mediaDraft.video.uploaded,
          saved: false,
        }
      : null;
    const visibleVideo = stagedVideo || savedVideo;

    return (
      <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0D12] p-3.5 sm:p-4">
        <button
          type="button"
          aria-expanded={mediaPanelOpen}
          onClick={() => setMediaPanelOpen((open) => !open)}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span>
            <span className="block text-xs font-semibold tracking-wide text-[#FDE68A]">
              {T.media_optional}
            </span>
            <span className="mt-1 block text-[10px] leading-relaxed text-[#FAF6EE]/50">
              {T.media_description}
            </span>
          </span>
          <span className="text-xl leading-none text-[#D4AF37]" aria-hidden="true">
            {mediaPanelOpen ? '−' : '+'}
          </span>
        </button>

        {mediaPanelOpen && (
          <div className="mt-4 border-t border-[#D4AF37]/15 pt-4">
            {!mediaDraftReady && <p className="mb-3 text-xs text-[#FDE68A]/75">{T.media_restoring}</p>}
            {!mediaDraftBelongsToView && (
              <div className="mb-3 rounded-lg border border-[#D4AF37]/25 bg-[#D4AF37]/5 p-3" role="alert">
                <p className="text-xs leading-relaxed text-[#FDE68A]">
                  {T.media_draft_recovery.replace('{summary}', stagedSummary)}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {stagedTribute && (
                    <a
                      href={`${window.location.origin}${window.location.pathname}?tribute=${encodeURIComponent(mediaDraft.targetToken)}&sender_preview=1`}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-[#D4AF37]/35 px-3 py-1.5 text-[10px] font-semibold text-[#FDE68A]"
                    >
                      {T.media_open_target}
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={mediaUploadBusy || mediaStagingBusy}
                    onClick={() => discardOldStagedMedia()}
                    className="rounded-lg border border-rose-300/30 px-3 py-1.5 text-[10px] font-semibold text-rose-200 disabled:opacity-50"
                  >
                    {T.media_discard_old}
                  </button>
                </div>
              </div>
            )}
            {!mediaDraftStorageAvailable && (
              <p className="mb-3 rounded-lg border border-rose-400/25 bg-rose-500/5 p-2 text-xs text-rose-200">
                {mediaUploadError || T.media_storage_error}
              </p>
            )}

            <div className="mb-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11px] text-[#FAF6EE]/70">
                  {T.media_add_photo} · {displayedMediaPhotos.length}/5
                </p>
                <label className="cursor-pointer rounded-lg border border-[#D4AF37]/35 bg-[#08090D] px-3 py-1.5 text-[10px] font-semibold text-[#FDE68A] transition hover:border-[#D4AF37]">
                  {T.media_add_photo}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={
                      !mediaDraftBelongsToView ||
                      !mediaDraftReady ||
                      !mediaDraftStorageAvailable ||
                      mediaUploadBusy ||
                      mediaStagingBusy ||
                      displayedMediaPhotos.length >= 5
                    }
                    onChange={async (event) => {
                      const files = Array.from(event.target.files || []);
                      event.target.value = '';
                      for (const file of files) {
                        await handleStagePhoto(file);
                      }
                    }}
                    className="sr-only"
                  />
                </label>
              </div>
              {displayedMediaPhotos.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {displayedMediaPhotos.map((photo, index) => {
                    const canMoveLeft =
                      index > 0 && displayedMediaPhotos[index - 1].source === photo.source && !mediaUploadBusy;
                    const canMoveRight =
                      index < displayedMediaPhotos.length - 1 &&
                      displayedMediaPhotos[index + 1].source === photo.source &&
                      !mediaUploadBusy;
                    return (
                      <div
                        key={photo.mediaKey}
                        className="overflow-hidden rounded-xl border border-[#D4AF37]/25 bg-[#07080B]"
                      >
                        <div className="aspect-[4/3] overflow-hidden">
                          <MediaPhotoPreview file={photo.file} url={photo.url} alt={photo.caption || ''} />
                        </div>
                        <div className="space-y-2 p-2">
                          {photo.source === 'staged' && (
                            <MediaUploadIndicator
                              item={photo}
                              progress={mediaUploadProgressById[photo.id]}
                              translations={T}
                            />
                          )}
                          <input
                            type="text"
                            maxLength={120}
                            defaultValue={photo.caption || ''}
                            placeholder={T.media_caption}
                            aria-label={T.media_caption}
                            disabled={mediaUploadBusy}
                            onBlur={(event) => saveMediaCaption(photo, event.target.value)}
                            className="w-full rounded-md border border-[#D4AF37]/20 bg-[#050507] px-2 py-1.5 text-xs text-[#FAF6EE] outline-none placeholder:text-[#FAF6EE]/35 focus:border-[#D4AF37]/60"
                          />
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex gap-1">
                              <button
                                type="button"
                                disabled={!canMoveLeft}
                                title={T.media_move_left}
                                aria-label={T.media_move_left}
                                onClick={() => moveMediaPhoto(index, -1)}
                                className="rounded-md border border-[#D4AF37]/20 px-2 py-1 text-[10px] text-[#FDE68A] disabled:opacity-30"
                              >
                                ←
                              </button>
                              <button
                                type="button"
                                disabled={!canMoveRight}
                                title={T.media_move_right}
                                aria-label={T.media_move_right}
                                onClick={() => moveMediaPhoto(index, 1)}
                                className="rounded-md border border-[#D4AF37]/20 px-2 py-1 text-[10px] text-[#FDE68A] disabled:opacity-30"
                              >
                                →
                              </button>
                            </div>
                            <button
                              type="button"
                              disabled={mediaUploadBusy}
                              onClick={() => removeMediaPhoto(photo)}
                              className="rounded-md px-2 py-1 text-[10px] text-rose-200/75 hover:text-rose-100 disabled:opacity-40"
                            >
                              {T.media_remove}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[#D4AF37]/20 bg-[#07080B] p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11px] text-[#FAF6EE]/70">{T.media_film_title} · 1:00 max</p>
                {!visibleVideo && (
                  <label className="cursor-pointer rounded-lg border border-[#D4AF37]/35 px-3 py-1.5 text-[10px] font-semibold text-[#FDE68A] hover:border-[#D4AF37]">
                    {T.media_add_video}
                    <input
                      type="file"
                      accept="video/mp4,video/webm,video/quicktime,.mov"
                      disabled={
                        !mediaDraftBelongsToView ||
                        !mediaDraftStorageAvailable ||
                        mediaUploadBusy ||
                        mediaStagingBusy
                      }
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        event.target.value = '';
                        handleStageVideo(file);
                      }}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
              {visibleVideo && (
                <div className="flex items-center gap-3">
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-[#D4AF37]/30 bg-[#050507]">
                    <MediaVideoPreview file={visibleVideo.file} url={visibleVideo.url} />
                    <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1.5 py-0.5 text-[9px] text-[#FDE68A]">
                      {formatVideoDuration(visibleVideo.duration)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 text-[10px] text-[#FAF6EE]/55">
                    <p className="truncate">{visibleVideo.file?.name || T.media_film_title}</p>
                    <p>{formatVideoDuration(visibleVideo.duration)} / 1:00</p>
                    {!visibleVideo.saved && (
                      <MediaUploadIndicator
                        item={visibleVideo}
                        progress={mediaUploadProgressById[visibleVideo.id]}
                        translations={T}
                      />
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={mediaUploadBusy}
                    onClick={async () => {
                      if (visibleVideo.saved) deleteSavedVideo();
                      else {
                        try {
                          if (visibleVideo.status === 'attached' && mediaUploadTargetToken) {
                            const response = await fetch(
                              `${API_URL}/api/tributes/${encodeURIComponent(mediaUploadTargetToken)}/video`,
                              {
                                method: 'DELETE',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ key: getOwnerKey() }),
                              }
                            );
                            const data = await response.json().catch(() => ({}));
                            if (!response.ok) throw new Error(data.detail || 'Could not remove the uploaded video.');
                          }
                          await updateMediaDraft((draft) => ({ ...draft, video: null }));
                          setMediaUploadProgressById((current) => {
                            const next = { ...current };
                            delete next[visibleVideo.id];
                            return next;
                          });
                        } catch (error) {
                          setMediaUploadError(error.message || 'Could not remove the staged video.');
                        }
                      }
                    }}
                    className="rounded-md px-2 py-1 text-[10px] text-rose-200/75 hover:text-rose-100 disabled:opacity-40"
                  >
                    {T.media_remove}
                  </button>
                </div>
              )}
            </div>

            {!settledData?.token && (
              <div className="mt-3 rounded-xl border border-[#D4AF37]/20 bg-[#07080B] p-3">
                <p className="mb-2 text-[11px] text-[#FAF6EE]/70">
                  {T.media_voice_note} · {T.media_voice_limit}
                </p>
                <VoiceNoteRecorder
                  key={mediaDraft.voice?.id || 'voice-empty'}
                  stageOnly
                  disabled={!mediaDraftBelongsToView}
                  initialBlob={mediaDraft.voice?.file || null}
                  translations={T}
                  onStage={handleStageVoice}
                />
                {mediaDraft.voice && (
                  <p className={`mt-2 text-[10px] ${mediaDraft.voice.status === 'failed' ? 'text-rose-200' : 'text-[#FDE68A]'}`}>
                    {({
                      queued: T.media_status_queued,
                      uploading: T.media_status_uploading,
                      uploaded: T.media_status_uploaded,
                      failed: T.media_status_failed,
                    })[getMediaUploadStatus(mediaDraft.voice)] || T.media_status_queued}
                  </p>
                )}
              </div>
            )}

            {(mediaUploadBusy || mediaUploadStatus) && (
              <div className="mt-3 rounded-lg border border-[#D4AF37]/20 bg-[#050507]/70 p-2.5">
                <p className="text-[11px] text-[#FDE68A]">{mediaUploadStatus}</p>
                {mediaUploadBusy && mediaUploadIsVideo && (
                  <progress value={mediaUploadPercent} max="100" className="mt-2 h-1.5 w-full accent-[#D4AF37]" />
                )}
              </div>
            )}
            {mediaUploadError && mediaDraftBelongsToView && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-400/25 bg-rose-500/5 p-2.5">
                <p className="text-[11px] text-rose-200">{mediaUploadError}</p>
                {(settledData?.token === mediaUploadTargetToken ||
                  pendingCheckoutToken === mediaUploadTargetToken) &&
                  (mediaDraft.photos.length > 0 || mediaDraft.video || mediaDraft.voice) && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={mediaUploadBusy}
                        onClick={() => uploadStagedMedia(mediaUploadTargetToken)}
                        className="rounded-lg border border-[#D4AF37]/35 px-3 py-1.5 text-[10px] font-semibold text-[#FDE68A] disabled:opacity-50"
                      >
                        {T.media_retry_failed}
                      </button>
                      <button
                        type="button"
                        disabled={mediaUploadBusy}
                        onClick={() => removeFirstPendingMedia().catch((error) =>
                          setMediaUploadError(error.message || 'Could not remove the failed item.')
                        )}
                        className="rounded-lg border border-rose-300/25 px-3 py-1.5 text-[10px] font-semibold text-rose-200 disabled:opacity-50"
                      >
                        {T.media_remove_failed}
                      </button>
                    </div>
                  )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const submitReply = async (index, label) => {
    if (!verifiedTribute?.token) return;
    setReplyError('');
    try {
      const res = await fetch(`${API_URL}/api/tributes/${encodeURIComponent(verifiedTribute.token)}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choice_index: index }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.detail || 'Reply could not be saved. Please try again.');
      setRecipientReply(label);
    } catch (err) {
      setReplyError(err.message || 'Reply could not be saved. Please try again.');
    }
  };

  const submitBirthdayAction = async (action, note) => {
    if (!verifiedTribute?.token) return;
    setBirthdayActionError('');
    setBirthdayActionBusy(true);
    try {
      const response = await fetch(
        `${API_URL}/api/tributes/${encodeURIComponent(verifiedTribute.token)}/birthday-action`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(note ? { action, note } : { action }),
        },
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.birthday_interaction) {
        throw new Error(data.detail || birthdayText(activeLang, 'action_error'));
      }
      setVerifiedTribute((current) =>
        current ? { ...current, birthday_interaction: data.birthday_interaction } : current,
      );
      return true;
    } catch (error) {
      setBirthdayActionError(error.message || birthdayText(activeLang, 'action_error'));
      return false;
    } finally {
      setBirthdayActionBusy(false);
    }
  };

  const handleCopyText = (text, setFlag) => {
    navigator.clipboard.writeText(text);
    setFlag(true);
    setTimeout(() => setFlag(false), 3000);
  };

  // =========================================================================
  // RECIPIENT VAULT & UNBOXING VIEW (?tribute=TOKEN)
  // =========================================================================
  if (tributeToken) {
    if (verifying || recipientViewMode === 'checking') {
      return (
        <div className="min-h-[100dvh] bg-[#050507] text-[#FAF6EE] flex flex-col items-center justify-center p-6 text-center">
          <EtoileBrandLogo size={64} className="mb-5 animate-pulse" />
          <p className="text-xs tracking-[0.28em] text-[#D4AF37] uppercase mb-2">{T.vault_brand}</p>
          <h1 className="text-2xl font-serif text-[#FAF6EE]">{T.verifying}</h1>
          <p className="text-sm text-[#FAF6EE]/60 mt-2 max-w-md">
            {T.verifying_sub}
          </p>
        </div>
      );
    }

    if (verifyError || !verifiedTribute) {
      return (
        <div className="min-h-[100dvh] bg-[#050507] text-[#FAF6EE] flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full rounded-2xl border border-rose-500/40 bg-[#0C0D12] p-8 shadow-2xl">
            <div className="w-14 h-14 rounded-full bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-7 h-7 text-rose-400" />
            </div>
            <p className="text-xs tracking-[0.25em] text-rose-400 uppercase mb-1">Access Denied • Unpaid Link</p>
            <h1 className="text-2xl font-serif text-[#FAF6EE] mb-3">{T.locked_title}</h1>
            <p className="text-sm text-[#FAF6EE]/70 leading-relaxed mb-6">
              {verifyError || 'This tribute link has not been settled yet and cannot be opened or downloaded.'}
            </p>
            <a
              href={window.location.pathname}
              className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl bg-[#D4AF37] text-[#050507] font-semibold text-sm hover:bg-[#E5C158] transition"
            >
              <Crown className="w-4 h-4" />
              {T.back_home}
            </a>
          </div>
        </div>
      );
    }

    const verifiedTheme = getRelationshipTheme(verifiedTribute.relationship, verifiedTribute.occasion);
    const revealCfg = getRevealConfig(verifiedTribute.relationship, activeLang);

    if (verifiedTribute.locked) {
      const dateText = new Date(`${verifiedTribute.unlock_at}T00:00:00+05:30`).toLocaleDateString(activeLang === 'hi' ? 'hi-IN' : activeLang === 'hi-Latn' ? 'en-IN' : activeLang, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
      return (
        <div className="min-h-[100dvh] bg-[#050507] text-[#FAF6EE] flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full rounded-2xl border border-[#D4AF37]/45 bg-[#0C0D12] p-8">
            <EtoileBrandLogo size={54} className="mx-auto mb-4" />
            <p className="text-xs tracking-[0.25em] text-[#D4AF37] uppercase mb-2">{T.sealed_until}</p>
            <h1 className="text-2xl font-serif text-[#FAF6EE] mb-3">{dateText}</h1>
            <p className="text-sm text-[#FAF6EE]/70 leading-relaxed mb-6">
              {T.sealed_body.replace('{sender}', verifiedTribute.sender_name).replace('{recipient}', verifiedTribute.recipient_name)}
            </p>
            <a
              href={window.location.pathname}
              className="inline-flex items-center justify-center gap-2 w-full py-3 px-5 rounded-xl border border-[#D4AF37]/40 text-[#FDE68A] text-sm"
            >
              {T.back_home}
            </a>
          </div>
        </div>
      );
    }
    const verifiedSymphony = getSymphonyConfig(verifiedTribute.symphony_id);

    const sliceInteraction = verifiedTribute.birthday_interaction;
    const sliceLinkOpened = new URLSearchParams(window.location.search).get('slice') === '1';
    if (
      hasBirthdayOccasion(verifiedTribute.occasion, verifiedTribute.secondary_occasion) &&
      sliceInteraction?.bite_sent_at &&
      !sliceCardDismissed &&
      (sliceLinkOpened || recipientViewMode === 'sender')
    ) {
      return (
        <BirthdaySliceCard
          recipientName={
            (verifiedTribute.birthday_config?.cake_name || '').trim() || verifiedTribute.recipient_name
          }
          cakeStyle={verifiedTribute.birthday_config?.cake_style}
          note={sliceInteraction.bite_note || ''}
          locale={activeLang}
          onContinue={() => setSliceCardDismissed(true)}
          continueLabel={birthdayText(activeLang, 'slice_view_tribute')}
        />
      );
    }

    if (!vaultOpened && showRecipientPreReveal) {
      return (
        <div className="min-h-[100dvh] bg-[#050507] text-[#FAF6EE] relative overflow-x-hidden overflow-y-auto flex items-start justify-center p-4 sm:p-6">
          {recipientViewMode === 'sender' && (
            <div className="absolute top-4 right-4">
              <SenderPreviewBadge label={recipientPreRevealT.sender_preview_badge} />
            </div>
          )}
          <CelestialStageCanvas
            tier={tierInfo.tier}
            relationship={verifiedTribute.relationship}
            occasionId={verifiedTribute.occasion}
            skyTitle={T.sky_tap_hint}
            recipientName={verifiedTribute.recipient_name}
            senderName={verifiedTribute.sender_name}
            burstTrigger={0}
            showMonogram={false}
          />
          <PreRevealExperience            questions={recipientPreRevealQuestions}
            questionIndex={preRevealQuestionIndex}
            reaction={preRevealReaction}
            answerLocked={preRevealAnswerLocked}
            responses={preRevealResponses}
            moodOpen={preRevealMoodOpen}
            mood={preRevealMood}
            translations={recipientPreRevealT}
            onAnswer={handlePreRevealAnswer}
            onSkipQuestion={skipPreRevealQuestion}
            onSkipAll={skipAllRecipientPreReveal}
            onMood={handlePreRevealMood}
          />
        </div>
      );
    }

    if (!vaultOpened) {
      return (
        <div className="min-h-[100dvh] bg-[#050507] text-[#FAF6EE] relative overflow-x-hidden overflow-y-auto flex items-start justify-center p-4 sm:p-6">
          <CelestialStageCanvas
            tier={tierInfo.tier}
            relationship={verifiedTribute.relationship}
            occasionId={verifiedTribute.occasion}
            skyTitle={T.sky_tap_hint}
            recipientName={verifiedTribute.recipient_name}
            senderName={verifiedTribute.sender_name}
            burstTrigger={0}
            showMonogram={false}
          />
          <div className="relative z-10 max-w-lg w-full rounded-3xl border border-[#D4AF37]/45 bg-[#0A0B0F]/36 backdrop-blur-[6px] p-6 sm:p-10 text-center shadow-[0_0_80px_rgba(212,175,55,0.2)]">
            {recipientViewMode === 'sender' && (
              <div className="mb-4 flex justify-center">
                <SenderPreviewBadge label={recipientPreRevealT.sender_preview_badge} />
              </div>
            )}
            <EtoileBrandLogo size={54} className="mx-auto mb-3" />
            {verifiedTribute.occasion === 'new_year' && (
              <p className="ny-year ny-year-sm" aria-hidden="true">{NEW_YEAR_YEAR}</p>
            )}

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[#D4AF37]/45 bg-[#050507]/55 text-[#FDE68A] text-[10px] sm:text-[11px] tracking-[0.18em] uppercase mb-4">
              <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{newYearClock.badgeText}</span>
            </div>

            <p className="text-xs tracking-[0.25em] text-[#FAF6EE]/85 uppercase mb-2 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
              {T.devoted_to}
            </p>
            <h1 className="text-3xl sm:text-5xl font-serif text-[#FAF6EE] mb-2 [text-shadow:0_2px_14px_rgba(0,0,0,0.98)]">
              {verifiedTribute.recipient_name}
            </h1>
            {verifiedTribute.nickname && (
              <p className="text-base italic font-serif text-[#FDE68A] mb-4 [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
                “{verifiedTribute.nickname}”
              </p>
            )}

            {newYearClock.isBefore && (
              <div className="mb-4 px-4 py-3 rounded-2xl border border-[#D4AF37]/35 bg-[#050507]/50 text-xs italic font-serif text-[#FDE68A] leading-relaxed">
                “{isApologyCard(verifiedTribute.occasion, verifiedTribute.secondary_occasion) ? T.sorry_early_note : T.ny_early_note}”
              </div>
            )}

            <button
              onClick={() => {
                setVaultOpened(true);
                if (revealCfg.burstOnOpen || verifiedTribute.occasion === 'new_year') setBurstTrigger((n) => n + 1);
                if (revealCfg.flourishOnOpen) playSealFlourish();
                startSymphony(tierInfo.tier, verifiedTribute.symphony_id || 'celesta');
              }}
              className="group relative mx-auto my-4 w-32 h-32 sm:w-36 sm:h-36 rounded-full bg-gradient-to-br from-[#FDE68A] via-[#D4AF37] to-[#926F14] p-1 shadow-[0_0_50px_rgba(212,175,55,0.45)] active:scale-95 hover:scale-105 transition-transform cursor-pointer touch-manipulation"
            >
              <div className="w-full h-full rounded-full bg-[#120E07] border-2 border-[#FDE68A]/70 flex flex-col items-center justify-center px-3">
                <Gem className="w-7 h-7 sm:w-8 sm:h-8 text-[#FDE68A] mb-1.5 group-hover:rotate-12 transition-transform" />
                <span className="text-[10px] font-bold tracking-[0.18em] text-[#FDE68A] uppercase leading-tight">
                  {revealCfg.sealLabel}
                </span>
              </div>
            </button>

            {recipientPreRevealMode !== 'none' &&
              recipientPreRevealQuestions.length > 0 &&
              !isApologyCard(verifiedTribute.occasion, verifiedTribute.secondary_occasion) &&
              recipientPreRevealProgress.dismissed && (
                <button
                  type="button"
                  onClick={startRecipientPreRevealReplay}
                  className="mx-auto mb-3 inline-flex items-center rounded-full border border-[#D4AF37]/45 bg-[#D4AF37]/5 px-4 py-2 text-[11px] tracking-wide text-[#FDE68A] transition hover:border-[#D4AF37] hover:bg-[#D4AF37]/10"
                >
                  {recipientPreRevealT.pre_reveal_replay}
                </button>
              )}

            {verifiedTribute.secondary_occasion && (
              <p className="text-[11px] text-[#FDE68A]/80 mb-2 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                {occasionLabel(verifiedTribute.occasion, activeLang)} + {occasionLabel(verifiedTribute.secondary_occasion, activeLang)}
              </p>
            )}
            <p className="text-xs text-[#FAF6EE]/85 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
              Sent by <span className="text-[#FAF6EE] font-medium">{verifiedTribute.sender_name}</span> •{' '}
              {verifiedSymphony.name} • Serial #{verifiedTribute.serial_id}
            </p>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-[100dvh] bg-[#050507] text-[#FAF6EE] relative overflow-x-hidden flex flex-col justify-between p-4 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <CelestialStageCanvas
          tier={tierInfo.tier}
          relationship={verifiedTribute.relationship}
          occasionId={verifiedTribute.occasion}
          skyTitle={T.sky_tap_hint}
          recipientName={verifiedTribute.recipient_name}
          senderName={verifiedTribute.sender_name}
          burstTrigger={burstTrigger}
          wishTrigger={wishTrigger}
        />

        <div className="relative z-10 max-w-4xl w-full mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#090A0F]/60 backdrop-blur-md border border-[#D4AF37]/45 text-xs text-[#FDE68A]">
            <EtoileBrandLogo size={20} />
            <span>Serial #{verifiedTribute.serial_id}</span>
            <select
              value={activeLang}
              onChange={(e) => setRecipientLangPick(e.target.value)}
              aria-label="Language"
              className="ml-1 bg-transparent text-[#FDE68A] text-[11px] outline-none cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-[#07080B]">
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleTriggerWish}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#D4AF37]/20 backdrop-blur-md border border-[#D4AF37]/60 text-xs text-[#FDE68A] hover:bg-[#D4AF37]/30 transition cursor-pointer touch-manipulation"
            >
              <Star className="w-3.5 h-3.5 text-[#FDE68A]" />
              <span>{T.make_wish}</span>
            </button>
            <button
              onClick={() => setBurstTrigger((n) => n + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#090A0F]/60 backdrop-blur-md border border-[#D4AF37]/40 text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Fireworks</span>
            </button>
            <button
              onClick={toggleSymphony}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#090A0F]/60 backdrop-blur-md border border-[#D4AF37]/40 text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              {isPlayingAudio ? (
                <Volume2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#FAF6EE]/70" />
              )}
              <span>{isPlayingAudio ? `${verifiedSymphony.name} On` : 'Play Symphony'}</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 max-w-2xl w-full mx-auto my-6 sm:my-8 rounded-3xl border border-[#D4AF37]/45 bg-[#07080C]/28 backdrop-blur-[5px] p-6 sm:p-10 text-center shadow-[0_0_80px_rgba(0,0,0,0.6)]">
          {recipientViewMode === 'sender' && (
            <div className="mb-4 flex justify-center">
              <SenderPreviewBadge label={recipientPreRevealT.sender_preview_badge} />
            </div>
          )}
          <EtoileBrandLogo size={44} className="mx-auto mb-3" />

          <p className="text-[10px] tracking-[0.24em] text-[#FDE68A] uppercase mb-1.5 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
            {verifiedTribute.dedication_date || NEW_YEAR_DEFAULT_DATE} •{' '}
            {verifiedTribute.star_alignment || 'Lyra • Vega Zenith'}
          </p>

          <h1 className="text-2xl sm:text-5xl font-serif text-[#FAF6EE] mb-2 [text-shadow:0_2px_14px_rgba(0,0,0,0.98)]">
            {softGreeting(activeLang, verifiedTribute.occasion, verifiedTribute.secondary_occasion) || greetingFor(verifiedTribute.occasion, activeLang)}, {verifiedTribute.recipient_name}
          </h1>
          {verifiedTribute.nickname && (
            <p className="text-base italic font-serif text-[#FDE68A] mb-3 [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
              “{verifiedTribute.nickname}”
            </p>
          )}
          {verifiedTribute.memory_note && (
            <p className="text-[11px] tracking-wider uppercase text-[#FDE68A]/90 mb-4 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
              {verifiedTribute.memory_note}
            </p>
          )}

          {newYearClock.isBefore && (
            <div className="max-w-lg mx-auto mb-5 px-4 py-2.5 rounded-xl border border-[#D4AF37]/35 bg-[#050507]/45 text-xs italic font-serif text-[#FDE68A] [text-shadow:0_1px_6px_rgba(0,0,0,0.95)]">
              “{isApologyCard(verifiedTribute.occasion, verifiedTribute.secondary_occasion) ? T.sorry_early_note : T.ny_early_note}”
            </div>
          )}

          {wishGranted && (
            <div className="max-w-md mx-auto mb-4 px-4 py-2 rounded-full border border-emerald-400/50 bg-emerald-500/20 text-xs text-emerald-200 animate-pulse">
              ✦ {T.wish_cast} {verifiedTheme.atmosphereName}
            </div>
          )}

          <div className="h-px w-36 bg-gradient-to-r from-transparent via-[#D4AF37]/75 to-transparent mx-auto my-4" />

          <p
            style={{ animation: revealCfg.messageAnim }}
            className="text-base sm:text-xl font-serif italic leading-relaxed text-[#FAF6EE] mb-7 [text-shadow:0_2px_14px_rgba(0,0,0,0.98)]"
          >
            “{normalizeMessageQuotes(verifiedTribute.message)}”
          </p>

          {verifiedTribute.show_amount && (
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#D4AF37]/55 bg-[#050507]/55 text-[#FDE68A] text-xs font-semibold tracking-wider uppercase mb-5">
              <Crown className="w-4 h-4 text-[#D4AF37]" />
              {verifiedTribute.is_live_test
                ? 'Verified ₹1.00 Community Blessing Edition'
                : `${T.verified_tribute} ${formatUsd(verifiedTribute.amount_usd)}`}
            </div>
          )}

          <p className="text-base sm:text-lg font-serif text-[#FAF6EE] [text-shadow:0_2px_12px_rgba(0,0,0,0.98)]">
            {T.devotion_signoff} <span className="text-[#FDE68A] font-semibold">{verifiedTribute.sender_name}</span>
          </p>

          {(verifiedTribute.photos?.length || verifiedTribute.photo_url || verifiedTribute.video_url) && (
            <div className="mt-7">
              <VelvetMemoryGallery
                photos={
                  Array.isArray(verifiedTribute.photos) && verifiedTribute.photos.length > 0
                    ? verifiedTribute.photos
                    : verifiedTribute.photo_url
                      ? [{ url: verifiedTribute.photo_url, caption: '' }]
                      : []
                }
                translations={makeT(activeLang)}
              />
              <PrivateFilmCard
                url={verifiedTribute.video_url}
                duration={verifiedTribute.video_duration}
                translations={makeT(activeLang)}
                onPlay={pauseSymphonyForFilm}
                onPause={resumeSymphonyAfterFilm}
                onEnded={resumeSymphonyAfterFilm}
              />
            </div>
          )}

          {revealCfg.cta && (
            <div className="mb-6 max-w-md mx-auto">
              <p className="text-xs text-[#FAF6EE]/85 mb-3 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                {revealCfg.cta.question}
                {replyError && <span className="block text-rose-300 mt-1">{replyError}</span>}
              </p>
              {(recipientReply || verifiedTribute.reply) ? (
                <p className="text-sm font-serif italic text-[#FDE68A] [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                  {revealCfg.cta.after}
                </p>
              ) : (
                <div className="flex flex-wrap justify-center gap-2">
                  {revealCfg.cta.options.map((opt, i) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => submitReply(i, opt)}
                      className="px-4 py-2 rounded-xl border border-[#D4AF37]/50 bg-[#050507]/60 text-[#FDE68A] text-xs font-semibold hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {verifiedTribute.audio_url && (
            <div className="mb-6 max-w-md mx-auto">
              <p className="text-xs text-[#FAF6EE]/85 mb-2 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                A voice note from {verifiedTribute.sender_name}
              </p>
              <audio controls preload="none" src={verifiedTribute.audio_url} className="w-full h-10" />
            </div>
          )}

          {hasBirthdayOccasion(verifiedTribute.occasion, verifiedTribute.secondary_occasion) && (
            <div className="mt-7">
              <BirthdayExperience
                config={verifiedTribute.birthday_config}
                recipientName={verifiedTribute.recipient_name}
                senderName={verifiedTribute.sender_name}
                interaction={verifiedTribute.birthday_interaction}
                onAction={recipientViewMode === 'recipient' ? submitBirthdayAction : undefined}
                previewMode={recipientViewMode === 'sender'}
                sliceShareUrl={`${window.location.origin}${window.location.pathname}?tribute=${encodeURIComponent(verifiedTribute.token)}&view=sender&slice=1`}
                actionBusy={birthdayActionBusy}
                actionError={birthdayActionError}
                locale={activeLang}
              />
            </div>
          )}

          <div className="mt-7 pt-5 border-t border-[#D4AF37]/30 flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={() => handleDownloadKeepsake({ ...verifiedTribute, verified: true }, 'certificate')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#D4AF37] text-[#050507] font-semibold text-xs sm:text-sm hover:bg-[#E5C158] transition cursor-pointer touch-manipulation"
            >
              <Download className="w-4 h-4" />
              24K Keepsake + QR (.PNG)
            </button>
            <button
              onClick={() => handleDownloadKeepsake({ ...verifiedTribute, verified: true }, 'story')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#D4AF37]/55 bg-[#12100A]/80 text-[#FDE68A] font-semibold text-xs sm:text-sm hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              <Smartphone className="w-4 h-4 text-[#D4AF37]" />
              9:16 Story Card (.PNG)
            </button>
            <a
              href={window.location.pathname}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#D4AF37]/40 bg-[#090A0F]/75 text-[#FAF6EE] text-xs sm:text-sm hover:border-[#D4AF37] transition"
            >
              <Gift className="w-4 h-4 text-[#D4AF37]" />
              {T.commission_own}
            </a>
          </div>
        </div>

        <div className="relative z-10 text-center text-[11px] text-[#FAF6EE]/70 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
          Étoile Privée • {T.footer_verified}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN ATELIER CREATOR & CHECKOUT VIEW
  // =========================================================================
  const settledInvitationMessage = settledData
    ? buildLuxuryInvitationText({
        recipientName: settledData.recipient_name,
        senderName: settledData.sender_name,
        starAlignment: settledData.star_alignment,
        serialId: settledData.serial_id,
        shareUrl: settledData.share_url,
        isBeforeNewYear: newYearClock.isBefore,
        occasionId: settledData.occasion || 'new_year',
        locale: 'en',
      })
    : '';

  return (
    <div className="lux-light min-h-[100dvh] bg-[#050507] text-[#FAF6EE] flex flex-col overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/25 bg-[#050507]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <EtoileBrandLogo size={38} className="shrink-0" />
            <div className="truncate">
              <span className="font-serif text-base sm:text-lg tracking-wide text-[#FAF6EE] block leading-none">
                Étoile Privée
              </span>
              <span className="text-[9px] sm:text-[10px] tracking-[0.2em] text-[#D4AF37] uppercase block truncate mt-1">
                {T.header_subtitle}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={lang}
              onChange={(e) => changeLang(e.target.value)}
              aria-label="Language"
              className="px-2 py-1.5 rounded-full bg-[#0C0D12] border border-[#D4AF37]/40 text-[#FDE68A] text-xs cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setVaultDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D4AF37]/40 bg-[#0C0D12] text-[#FDE68A] text-xs hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              <Archive className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{T.my_vault}</span>
              {mintedVault.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#D4AF37] text-[#050507] font-bold text-[10px]">
                  {mintedVault.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                if (preRevealTimerRef.current !== null) {
                  clearTimeout(preRevealTimerRef.current);
                  preRevealTimerRef.current = null;
                }
                setPreRevealQuestionIndex(0);
                setPreRevealReaction('');
                setPreRevealAnswerLocked(false);
                setPreRevealResponses([]);
                setPreRevealMoodOpen(false);
                setPreRevealMood(null);
                setPreRevealDismissed(false);
                setPreviewSealBroken(false);
                setPreviewUnboxingOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/12 text-[#FDE68A] text-xs hover:bg-[#D4AF37]/20 transition cursor-pointer touch-manipulation"
            >
              <Gem className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span className="hidden sm:inline">{T.preview_unboxing}</span>
              <span className="sm:hidden">Unbox</span>
            </button>

            <button
              onClick={toggleSymphony}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#D4AF37]/35 bg-[#0C0D12] text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              {isPlayingAudio ? (
                <Pause className="w-3.5 h-3.5 text-[#D4AF37]" />
              ) : (
                <Play className="w-3.5 h-3.5 text-[#D4AF37]" />
              )}
              <span className="hidden md:inline">{isPlayingAudio ? 'Pause Symphony' : 'Preview Symphony'}</span>
            </button>
          </div>
        </div>
      </header>

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-5 sm:py-6">
        {occasion === 'new_year' && <NewYearHero clock={newYearClock} T={T} />}
        <div
          className={`mb-5 sm:mb-6 rounded-2xl border border-[#D4AF37]/25 bg-gradient-to-r from-[#0C0D12] via-[#13100A] to-[#0C0D12] px-4 sm:px-5 py-3.5 sm:py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3${
            occasion === 'new_year' ? ' ny-strip-hidden' : ''
          }`}
        >
          <div>
            <p className="text-[10px] tracking-[0.24em] text-[#D4AF37] uppercase font-semibold flex items-center gap-1.5">
              <Clock className="w-3 h-3" />
              <span>{newYearClock.badgeText}</span>
            </p>
            <h1 className="text-base sm:text-xl font-serif text-[#FAF6EE] mt-0.5">
              {T.hero_title}
            </h1>
          </div>
          <span className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 text-amber-200 text-[11px] sm:text-xs">
            <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
            Rich Invite, QR Keepsake &amp; Story Card Unlock on Settlement
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-7 flex flex-col gap-4">
            <div className="lux-keep relative rounded-3xl border border-[#D4AF37]/35 bg-[#090A0F] overflow-hidden min-h-[550px] sm:min-h-[650px] flex flex-col justify-between p-4 sm:p-8 shadow-[0_0_70px_rgba(212,175,55,0.12)]">
              <CelestialStageCanvas
                tier={tierInfo.tier}
                relationship={relationship}
                occasionId={occasion}
                skyTitle={T.sky_tap_hint}
                recipientName={recipientName}
                senderName={senderName}
                burstTrigger={burstTrigger}
                wishTrigger={wishTrigger}
              />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-semibold tracking-wider uppercase border backdrop-blur-sm"
                    style={{
                      color: tierInfo.accent,
                      backgroundColor: tierInfo.badgeBg,
                      borderColor: tierInfo.borderColor,
                    }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {tierInfo.code}
                  </span>
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium tracking-wide border backdrop-blur-sm bg-[#090A0F]/60"
                    style={{
                      color: activeRelTheme.glowHex,
                      borderColor: 'rgba(255,255,255,0.15)',
                    }}
                  >
                    {activeRelTheme.atmosphereName}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleTriggerWish}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D4AF37]/20 backdrop-blur-sm border border-[#D4AF37]/50 text-xs text-[#FDE68A] hover:bg-[#D4AF37]/30 transition cursor-pointer touch-manipulation"
                  >
                    <Star className="w-3 h-3 text-[#FDE68A]" />
                    <span>Wish Star</span>
                  </button>
                  <button
                    onClick={() => setBurstTrigger((n) => n + 1)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#0C0D12]/65 backdrop-blur-sm border border-[#D4AF37]/40 text-xs text-[#FAF6EE] hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
                  >
                    <Flame className="w-3.5 h-3.5 text-[#D4AF37]" />
                    <span>Fireworks</span>
                  </button>
                </div>
              </div>

              <div
                className="relative z-10 my-auto py-8 sm:py-10"
                style={{ perspective: '1000px' }}
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
              >
                <div
                  style={{
                    transform: `rotateX(${cardTilt.rx}deg) rotateY(${cardTilt.ry}deg)`,
                    backgroundImage: `radial-gradient(circle at ${cardTilt.gx}% ${cardTilt.gy}%, rgba(253, 230, 138, 0.14), transparent 55%)`,
                  }}
                  className="max-w-lg mx-auto rounded-2xl border border-[#D4AF37]/45 bg-[#07080C]/28 backdrop-blur-[5px] p-5 sm:p-8 text-center transition-transform duration-150 shadow-[0_18px_50px_rgba(0,0,0,0.55)]"
                >
                  <EtoileBrandLogo size={36} className="mx-auto mb-2.5" />
                  <p className="text-[10px] tracking-[0.24em] text-[#FDE68A] uppercase mb-1 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                    {dedicationDate || NEW_YEAR_DEFAULT_DATE} • {starAlignment}
                  </p>
                  <h2 className="text-2xl sm:text-4xl font-serif text-[#FAF6EE] mb-1 [text-shadow:0_2px_12px_rgba(0,0,0,0.98)]">
                    {(secondaryOccasion
                      ? [occasion, secondaryOccasion]
                          .map((id) => (id === 'sorry' ? secUi(lang).sorryGreeting : greetingFor(id, lang)))
                          .join(' • ')
                      : softGreeting(lang, occasion, secondaryOccasion) || greetingFor(occasion, lang))}, {recipientName || 'Recipient'}
                  </h2>
                  {nickname && (
                    <p className="text-sm italic font-serif text-[#FDE68A] mb-3 [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
                      “{nickname}”
                    </p>
                  )}

                  {newYearClock.isBefore && (
                    <p className="text-[11px] italic font-serif text-[#FDE68A]/95 bg-[#050507]/45 border border-[#D4AF37]/30 rounded-xl px-3 py-2 my-3 [text-shadow:0_1px_6px_rgba(0,0,0,0.95)]">
                      “{isApologyCard(occasion, secondaryOccasion)
                        ? T.sorry_early_note
                        : secondaryOccasion
                        ? dualOccasionCopy(lang, occasion, secondaryOccasion).early
                        : T.ny_early_note}”
                    </p>
                  )}

                  <p className="text-sm sm:text-base font-serif italic text-[#FAF6EE] leading-relaxed my-4 [text-shadow:0_2px_12px_rgba(0,0,0,0.98)]">
                    “{normalizeMessageQuotes(message)}”
                  </p>
                  {secondaryOccasion && (
                    <p className="text-xs font-serif italic text-[#FAF6EE]/70 leading-relaxed -mt-2 mb-4">
                      {dualOccasionCopy(lang, occasion, secondaryOccasion).letter}
                    </p>
                  )}

                  {showAmount ? (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#D4AF37]/50 bg-[#050507]/55 text-[#FDE68A] text-xs font-semibold uppercase tracking-wider mb-4">
                      <Crown className="w-3.5 h-3.5 text-[#D4AF37]" />
                      {formatUsd(amountUsd)} {T.monument_label}
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[#FAF6EE]/25 bg-[#050507]/45 text-[#FAF6EE]/85 text-xs uppercase tracking-wider mb-4">
                      Private Bespoke Commission
                    </div>
                  )}

                  <p className="text-sm font-serif text-[#FAF6EE] [text-shadow:0_2px_10px_rgba(0,0,0,0.98)]">
                    {T.devotion_signoff} <span className="text-[#FDE68A] font-semibold">{senderName || 'Sender'}</span>
                  </p>
                </div>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#D4AF37]/25 text-[11px] sm:text-xs [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
                <span className="text-[#FAF6EE]/85">{tierInfo.visualDesc}</span>
                <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
                  <Lock className="w-3.5 h-3.5" />
                  Unlocks After Cashfree Capture
                </span>
              </div>
            </div>
          </section>

          <section className="lg:col-span-5 flex flex-col gap-5">
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0D12] p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                  {T.act1}
                </span>
                <Feather className="w-4 h-4 text-[#D4AF37]" />
              </div>

              <label className="block text-xs text-[#FAF6EE]/70 mb-2">Occasion</label>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {VISIBLE_OCCASIONS.map((occ) => (
                  <button
                    key={occ.id}
                    type="button"
                    onClick={() => handleSelectOccasion(occ.id)}
                    className={`${occ.id === 'new_year' ? 'ny-chip ' : ''}px-3 py-1.5 rounded-lg text-xs border transition cursor-pointer touch-manipulation ${
                      occasion === occ.id
                        ? 'bg-[#D4AF37] text-[#050507] border-[#D4AF37] font-semibold'
                        : 'bg-[#07080B] text-[#FAF6EE]/80 border-[#D4AF37]/25 hover:border-[#D4AF37]/60'
                    }`}
                  >
                    {occasionLabel(occ.id, lang)}
                  </button>
                ))}
              </div>
              <div className="mb-4">
                <label className="block text-xs text-[#FAF6EE]/70 mb-1">
                  {secUi(lang).label}{' '}
                  <span className="text-[#FAF6EE]/45">{secUi(lang).opt}</span>
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {VISIBLE_OCCASIONS.filter((o) => o.id !== occasion).map((occ) => (
                    <button
                      key={`sec-${occ.id}`}
                      type="button"
                      onClick={() => handleSelectSecondary(occ.id)}
                      aria-pressed={secondaryOccasion === occ.id}
                      className={`px-3 py-1 rounded-lg text-[11px] border transition cursor-pointer touch-manipulation ${
                        secondaryOccasion === occ.id
                          ? 'bg-[#FDE68A]/20 text-[#FDE68A] border-[#FDE68A]/70 font-semibold'
                          : 'bg-transparent text-[#FAF6EE]/60 border-[#FAF6EE]/15 hover:border-[#FAF6EE]/40'
                      }`}
                    >
                      {occasionLabel(occ.id, lang)}
                    </button>
                  ))}
                </div>
                {secondaryOccasion && (
                  <p className="text-[10px] text-[#FAF6EE]/50 mt-1">
                    {secUi(lang).hint}
                  </p>
                )}
              </div>

              <label className="block text-xs text-[#FAF6EE]/70 mb-2">
                {T.who_for} <span className="text-[#D4AF37]">(Sets Sky &amp; Early-Send Note)</span>
              </label>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {ARCHETYPES.map((arch) => (
                  <button
                    key={arch.id}
                    type="button"
                    onClick={() => handleSelectRelationship(arch.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs border transition cursor-pointer touch-manipulation ${
                      relationship === arch.id
                        ? 'bg-[#D4AF37] text-[#050507] border-[#D4AF37] font-semibold'
                        : 'bg-[#07080B] text-[#FAF6EE]/80 border-[#D4AF37]/25 hover:border-[#D4AF37]/60'
                    }`}
                  >
                    {relationshipLabel(arch.id, lang)}
                  </button>
                ))}
              </div>

              <div className="mb-4">
                <button
                  type="button"
                  role="switch"
                  aria-checked={preRevealMode !== 'none'}
                  onClick={() =>
                    setPreRevealMode(preRevealMode !== 'none' ? 'none' : 'cute')
                  }
                  className={`flex min-h-[60px] w-full items-center justify-between gap-4 rounded-xl border p-4 text-left transition-colors duration-200 touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050507] ${
                    preRevealMode !== 'none'
                      ? 'border-[#D4AF37]/50 bg-[#D4AF37]/[0.06]'
                      : 'border-[#D4AF37]/30 bg-[#07080B]/70 hover:border-[#D4AF37]/45'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm text-[#FAF6EE]/90">
                    <span aria-hidden="true">✨</span>
                    <span>{T.pre_reveal_toggle}</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 ${
                      preRevealMode !== 'none'
                        ? 'border-[#D4AF37] bg-[#D4AF37]'
                        : 'border-[#FAF6EE]/15 bg-[#303238]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none absolute left-0.5 top-0.5 h-5 w-5 rounded-full shadow-sm transition-transform duration-200 ease-in-out ${
                        preRevealMode !== 'none'
                          ? 'translate-x-5 bg-[#050507]'
                          : 'translate-x-0 bg-[#FAF6EE]'
                      }`}
                    />
                  </span>
                </button>
                {preRevealMode !== 'none' && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-pressed={preRevealMode === 'cute'}
                      onClick={() => setPreRevealMode('cute')}
                      className={`rounded-lg border px-3 py-1.5 text-[11px] transition ${
                        preRevealMode === 'cute'
                          ? 'border-rose-300/70 bg-rose-300/10 text-rose-100'
                          : 'border-[#FAF6EE]/15 text-[#FAF6EE]/65'
                      }`}
                    >
                      {T.pre_reveal_cute}
                    </button>
                    <button
                      type="button"
                      aria-pressed={preRevealMode === 'minimal'}
                      onClick={() => setPreRevealMode('minimal')}
                      className={`rounded-lg border px-3 py-1.5 text-[11px] transition ${
                        preRevealMode === 'minimal'
                          ? 'border-[#D4AF37]/70 bg-[#D4AF37]/10 text-[#FDE68A]'
                          : 'border-[#FAF6EE]/15 text-[#FAF6EE]/65'
                      }`}
                    >
                      {T.pre_reveal_minimal}
                    </button>
                  </div>
                )}
                {preRevealUnavailable && (
                  <p className="mt-2 text-[10px] leading-relaxed text-[#FAF6EE]/50">
                    {T.pre_reveal_unavailable}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">{T.recipient_label}</label>
                  <input
                    type="text"
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="e.g. Elena"
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">{T.nickname_label}</label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      setNicknameEdited(true);
                    }}
                    placeholder="e.g. My Safe Harbor"
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">{T.your_name_label}</label>
                  <input
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g. Julian"
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-[#D4AF37]" />
                    {T.date_label}
                  </label>
                  <input
                    type="text"
                    value={dedicationDate}
                    onChange={(e) => setDedicationDate(e.target.value)}
                    placeholder={T.date_placeholder}
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              {hasBirthdayOccasion(occasion, secondaryOccasion) && (
                <section className="mb-4 rounded-2xl border border-pink-300/25 bg-gradient-to-br from-pink-950/25 to-[#08090D] p-3.5 sm:p-4">



                  <div className="mt-3">
                    <BirthdayExperience
                      config={birthdayConfig}
                      recipientName={recipientName}
                      senderName={senderName}
                      onConfigChange={(patch) =>
                        setBirthdayConfig((current) => ({ ...current, ...patch }))
                      }
                      onSurprisePhotoChange={setBirthdaySurprisePhotoFile}
                      surprisePhotoPreview={birthdayPhotoPreviewUrl}
                      photoBusy={birthdayPhotoBusy}
                      photoError={birthdayPhotoError}
                      voiceWishPreview={birthdayVoicePreviewUrl || birthdayConfig.voice_wish_url || ''}
                      onVoiceWishChange={(blob) => {
                        setBirthdayVoiceWishBlob(blob);
                        setBirthdayVoiceError('');
                        birthdayVoiceUploadTokenRef.current = '';
                      }}
                      voiceWishBusy={birthdayVoiceBusy}
                      voiceWishError={birthdayVoiceError}
                      locale={lang}
                      compact
                    />
                  </div>
                </section>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1 flex items-center gap-1">
                    <Compass className="w-3 h-3 text-[#D4AF37]" />
                    {T.star_label}
                  </label>
                  <select
                    value={starAlignment}
                    onChange={(e) => setStarAlignment(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  >
                    {STAR_DEDICATIONS.map((s) => (
                      <option key={s} value={s} className="bg-[#07080B]">
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">{T.memory_label}</label>
                  <input
                    type="text"
                    value={memoryNote}
                    onChange={(e) => {
                      setMemoryNote(e.target.value);
                      setMemoryNoteEdited(true);
                    }}
                    placeholder={T.memory_placeholder}
                    className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-[11px] text-[#FAF6EE]/65 mb-1.5 flex items-center gap-1">
                  <Music className="w-3 h-3 text-[#D4AF37]" />
                  {T.symphony_label}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {SYMPHONIES.map((sym) => (
                    <button
                      key={sym.id}
                      type="button"
                      onClick={() => handleSelectSymphony(sym.id)}
                      className={`px-2.5 py-2 rounded-xl text-[11px] border text-left transition cursor-pointer touch-manipulation ${
                        symphonyId === sym.id
                          ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FDE68A] font-semibold'
                          : 'bg-[#07080B] border-[#D4AF37]/20 text-[#FAF6EE]/75 hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <span className="block truncate">{sym.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-3">
                <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">
                  {T.reveal_date_label}
                </label>
                <input
                  type="date"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37]"
                />
              </div>

              <div className="mb-3">
                <label className="block text-[11px] text-[#FAF6EE]/65 mb-1">
                  {COMPOSE_LABEL[lang] || COMPOSE_LABEL.en}
                </label>
                <textarea
                  rows={3}
                  maxLength={1500}
                  value={situation}
                  onChange={(e) => setSituation(e.target.value)}
                  placeholder={COMPOSE_PLACEHOLDER[lang] || COMPOSE_PLACEHOLDER.en}
                  className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37] leading-relaxed"
                />
                <p className="text-[10px] text-right text-[#FAF6EE]/45">{situation.length}/1500</p>
                <button
                  type="button"
                  onClick={handleComposePoetic}
                  disabled={composeBusy}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#D4AF37] to-[#B8860B] text-[#050507] font-bold text-sm tracking-wide shadow-[0_0_24px_rgba(212,175,55,0.3)] hover:brightness-105 transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed touch-manipulation"
                >
                  {composeBusy ? (
                    <>
                      <span className="w-4 h-4 rounded-full border-2 border-[#050507]/40 border-t-[#050507] animate-spin" />
                      {COMPOSE_BUTTON_BUSY[lang] || COMPOSE_BUTTON_BUSY.en}
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4" />
                      {COMPOSE_BUTTON[lang] || COMPOSE_BUTTON.en}
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[11px] text-[#FAF6EE]/65">{T.letter_label}</label>
              </div>
              {(composeBusy || composeOptions.length > 0 || composeMsg) && (
                <div className="mb-3 p-3 rounded-xl border border-[#D4AF37]/30 bg-[#07080B] space-y-2">
                  {composeBusy && <p className="text-xs text-[#FDE68A]">Aapke liye letters likhe ja rahe hain...</p>}
                  {composeMsg && <p className="text-[11px] text-[#FAF6EE]/70">{composeMsg}</p>}
                  {composeOptions.map((opt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => chooseComposeOption(opt)}
                      className="w-full text-left p-3 rounded-lg border border-[#D4AF37]/25 bg-[#0C0D12] text-xs text-[#FAF6EE]/90 leading-relaxed hover:border-[#D4AF37] cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
              <textarea
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setMessageIsCustom(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-base sm:text-sm text-[#FAF6EE] focus:outline-none focus:border-[#D4AF37] leading-relaxed"
              />
            </div>

            {!settledData && renderMediaManager()}

            <div className="rounded-2xl border border-[#D4AF37]/30 bg-[#0C0D12] p-4 sm:p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                  {T.act2}
                </span>
                <span className="text-xs font-semibold text-[#FDE68A]">{tierInfo.name}</span>
              </div>

              <div className="flex items-center gap-3 mb-3">
                <div className="relative flex-1">
                  <DollarSign className="w-4 h-4 text-[#D4AF37] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={MIN_USD}
                    max={EDITABLE_MAX_USD}
                    step={100}
                    value={amountUsd}
                    onChange={(e) => {
                      const nextAmount = e.target.value;
                      setAmountUsd(Number(nextAmount) > EDITABLE_MAX_USD ? EDITABLE_MAX_USD : nextAmount);
                    }}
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
                max={EDITABLE_MAX_USD}
                step={100}
                value={clampUsd(amountUsd)}
                onChange={(e) => setAmountUsd(Number(e.target.value))}
                className="w-full accent-[#D4AF37] cursor-pointer mb-3"
              />

              <div className="grid grid-cols-4 gap-2">
                {[
                  { val: 1000, label: '$1K' },
                  { val: 2000, label: '$2K' },
                  { val: 3500, label: '$3.5K' },
                  { val: 5000, label: '$5K' },
                ].map((preset) => {
                  const locked = HIGH_TIER_LOCKED && preset.val > MAX_ACTIVE_TIER_USD;
                  return (
                    <button
                      key={preset.val}
                      type="button"
                      disabled={locked}
                      aria-disabled={locked}
                      onClick={() => setAmountUsd(preset.val)}
                      className={`py-2 rounded-lg text-xs border transition touch-manipulation ${
                        locked
                          ? 'bg-[#07080B] border-[#D4AF37]/20 text-[#FAF6EE]/50 opacity-60 cursor-not-allowed'
                          : Number(amountUsd) === preset.val
                            ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#FDE68A] font-semibold cursor-pointer'
                            : 'bg-[#07080B] border-[#D4AF37]/20 text-[#FAF6EE]/75 hover:border-[#D4AF37]/50 cursor-pointer'
                      }`}
                    >
                      <span className="inline-flex items-center justify-center gap-1.5">
                        {preset.label}
                        {locked && <Lock className="w-3 h-3" aria-hidden="true" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              {HIGH_TIER_LOCKED && (
                <p className="mt-2.5 text-center text-[11px] leading-relaxed text-[#FAF6EE]/55">
                  {T.tier_lock_note}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#D4AF37]/40 bg-[#0C0D12] p-4 sm:p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] tracking-[0.22em] text-[#D4AF37] uppercase font-semibold">
                  {T.act3}
                </span>
                <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              </div>

              <button
                type="button"
                onClick={() => setShowAmount((v) => !v)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#07080B] border border-[#D4AF37]/25 text-xs text-[#FAF6EE]/85 mb-4 cursor-pointer hover:border-[#D4AF37]/50 touch-manipulation"
              >
                <span className="flex items-center gap-2 text-left">
                  {showAmount ? (
                    <Eye className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-[#FAF6EE]/60 shrink-0" />
                  )}
                  <span>
                    {showAmount
                      ? `Display Verified Amount ("${formatUsd(clampUsd(amountUsd))} Tribute")`
                      : 'Discreet Private Edition (Hide Dollar Amount)'}
                  </span>
                </span>
                <span className="text-[#D4AF37] font-medium shrink-0 ml-2">Switch</span>
              </button>

              {paymentError && (
                <div className="mb-4 p-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs text-rose-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{paymentError}</span>
                </div>
              )}

              <button
                type="button"
                disabled={processingPayment || processingLiveTest || mediaStagingBusy}
                onClick={() => handleCashfreeCheckout(false)}
                className={`${occasion === 'new_year' ? 'ny-cta ' : ''}w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#D4AF37] to-[#B8860B] text-[#050507] font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-[0_0_30px_rgba(212,175,55,0.3)] hover:brightness-105 transition cursor-pointer disabled:opacity-60 touch-manipulation`}
              >
                {processingPayment ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" />
                    Connecting to Cashfree Vault...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4" />
                    {T.settle} {formatUsd(clampUsd(amountUsd))} {T.settle_tail}
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={processingPayment || processingLiveTest || mediaStagingBusy}
                onClick={() => handleCashfreeCheckout(true)}
                className="w-full mt-2.5 py-2.5 px-4 rounded-xl border border-sky-400/45 bg-sky-500/10 text-sky-200 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-sky-500/20 transition cursor-pointer disabled:opacity-60 touch-manipulation"
              >
                <Zap className="w-3.5 h-3.5 text-sky-300" />
                {processingLiveTest
                  ? 'Opening ₹1 Blessing Edition Checkout...'
                  : 'Commission ₹1 Community Blessing Edition'}
              </button>

              {isLocalhost && (
                <button
                  type="button"
                  disabled={simulatingLocal}
                  onClick={handleLocalhostSimulate}
                  className="w-full mt-2.5 py-2.5 px-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 font-semibold text-xs flex items-center justify-center gap-2 hover:bg-emerald-500/20 transition cursor-pointer touch-manipulation"
                >
                  <FlaskConical className="w-3.5 h-3.5 text-emerald-400" />
                  {simulatingLocal
                    ? 'Minting Localhost Test Monument...'
                    : 'Simulate Settlement (Localhost Sandbox Test)'}
                </button>
              )}

              <p className="text-[11px] text-center text-[#FAF6EE]/55 mt-2.5">
                Payment Indian Rupees (INR) mein hoga, approx. ₹{Math.round(clampUsd(amountUsd) * 85).toLocaleString('en-IN')} (live rate par thoda fark ho sakta hai).{' '}
                Bespoke invitation, recipient vault link, QR 24K PNG &amp; Story Card unlock upon capture.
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
            <h2 className="text-2xl sm:text-3xl font-serif text-[#FAF6EE]">
              Every Monument Includes Four Bespoke Collector Deliverables
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {[
              {
                icon: Send,
                num: '01',
                title: T.ny_feature1_title,
                desc: T.ny_feature1_desc,
              },
              {
                icon: Sparkles,
                num: '02',
                title: T.ny_feature2_title,
                desc: T.ny_feature2_desc,
              },
              {
                icon: Volume2,
                num: '03',
                title: 'Spatial Celesta Symphony',
                desc: 'Custom harmonic score chosen by you and synthesized live the moment your recipient breaks the 24K wax seal.',
              },
              {
                icon: Award,
                num: '04',
                title: '24K QR PNG & Story Card',
                desc: 'High-resolution collector certificate and 9:16 Story Card embossed with our sovereign crest and scannable QR code.',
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
                perks: [T.ny_perk_stardust, 'Embossed Gold Wax Seal', 'Solo Celesta Chimes', '24K QR Collector PNG'],
              },
              {
                price: '$2,000',
                val: 2000,
                title: 'Imperial Aurora',
                color: '#10B981',
                perks: ['Silk Aurora Ribbons', 'Astrolabe Star Rings', 'Celesta + Warm String Pad', 'Emerald Crest Deed'],
              },
              {
                price: '$3,500',
                val: 3500,
                title: 'Celestial Diamond',
                color: '#38BDF8',
                perks: ['Prismatic Light Rays', 'Auto + Tap Fireworks', 'Full Harmonic Chime Trio', 'Platinum Crown Crest'],
              },
              {
                price: '$5,000+',
                val: 5000,
                title: 'Eternity Bespoke',
                color: '#FDE68A',
                perks: ['Initials Star Constellation', 'Golden Meteor Showers', 'Full Spatial Symphony', 'One-of-One Patron Seal'],
              },
            ].map((t) => {
              const locked = HIGH_TIER_LOCKED && t.val > MAX_ACTIVE_TIER_USD;
              return (
                <button
                  key={t.title}
                  type="button"
                  disabled={locked}
                  aria-disabled={locked}
                  onClick={() => setAmountUsd(t.val)}
                  className={`text-left rounded-2xl border p-5 transition touch-manipulation ${
                    locked
                      ? 'border-[#D4AF37]/15 bg-[#07080B] opacity-60 cursor-not-allowed'
                      : tierInfo.name === t.title
                                                ? `border-[#D4AF37] bg-[#12100A] shadow-[0_0_30px_rgba(212,175,55,0.15)]${occasion === 'new_year' ? ' ny-tier-active' : ''}`
                        : 'border-[#D4AF37]/20 bg-[#090A0F] hover:border-[#D4AF37]/45 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: t.color }}>
                      {t.title}
                    </span>
                    {locked ? (
                      <Lock className="w-3.5 h-3.5 text-[#FAF6EE]/55" aria-hidden="true" />
                    ) : (
                      <Star className="w-3.5 h-3.5" style={{ color: t.color }} />
                    )}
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
              );
            })}
          </div>
        </section>
      </main>

      {/* My Minted Vault Drawer / Modal (localStorage Receipt Recovery) */}
      {vaultDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full max-h-[88dvh] flex flex-col rounded-3xl border border-[#D4AF37]/50 bg-[#0B0C11] p-6 relative shadow-[0_0_80px_rgba(212,175,55,0.22)]">
            <button
              type="button"
              onClick={() => setVaultDrawerOpen(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-[#FAF6EE]/60 hover:text-[#FAF6EE] cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-1">
              <Archive className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="text-xl font-serif text-[#FAF6EE]">My Minted Monuments Vault</h3>
            </div>
            <p className="text-xs text-[#FAF6EE]/65 mb-3">
              Your monuments are tied to a private vault key on this device. Save the recovery link (send it to yourself on WhatsApp) to open your vault on any phone. Do not share it publicly.
            </p>
            <button
              type="button"
              onClick={() =>
                handleCopyText(
                  `${window.location.origin}${window.location.pathname}?vault=${getOwnerKey()}`,
                  setCopiedVault
                )
              }
              className="w-full mb-4 py-2.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#12141C] text-[#FDE68A] text-xs font-semibold hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              {copiedVault ? T.recovery_copied : T.copy_recovery}
            </button>
            <div className="flex justify-end mb-3">
              <button
                type="button"
                onClick={refreshVaultWithFeedback}
                disabled={vaultRefreshing}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/25 bg-[#07080B] px-2.5 py-1.5 text-[11px] text-[#FAF6EE]/70 transition hover:border-[#D4AF37]/50 hover:text-[#FDE68A] disabled:cursor-wait disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${vaultRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
                {vaultRefreshing ? T.refreshing : T.refresh}
              </button>
            </div>

            {mintedVault.length === 0 ? (
              <div className="py-10 text-center rounded-2xl border border-[#D4AF37]/20 bg-[#07080B]">
                <Gem className="w-8 h-8 text-[#D4AF37]/60 mx-auto mb-2" />
                <p className="text-sm font-serif text-[#FAF6EE]/80">No Settled Monuments Yet</p>
                <p className="text-xs text-[#FAF6EE]/55 mt-1">
                  Once you settle a tribute, your private link and QR keepsakes appear here automatically.
                </p>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {mintedVault.map((item) => {
                  const preRevealData = item.pre_reveal_responses;
                  const preRevealAnswers = Array.isArray(preRevealData?.answers)
                    ? preRevealData.answers
                    : [];
                  const hasPreRevealReplies =
                    preRevealAnswers.length > 0 ||
                    (typeof preRevealData?.mood === 'string' && preRevealData.mood.length > 0);
                  let preRevealStatus = item.pre_reveal_status || 'not_opened';
                  if (preRevealStatus === 'not_opened' && hasPreRevealReplies) {
                    preRevealStatus = preRevealData?.mood ? 'completed' : 'in_progress';
                  }
                  const questionTotal =
                    getPreRevealQuestions(item.relationship, item.locale || 'en', item.pre_reveal_mode).length ||
                    Math.max(preRevealAnswers.length, 4);
                  const preRevealStatusLabel =
                    preRevealStatus === 'opened'
                      ? T.pre_reveal_status_opened
                      : preRevealStatus === 'in_progress'
                        ? T.pre_reveal_status_answering
                            .replace('{current}', String(preRevealAnswers.length))
                            .replace('{total}', String(questionTotal))
                        : preRevealStatus === 'skipped_all'
                          ? T.pre_reveal_status_skipped_all
                          : preRevealStatus === 'completed'
                            ? T.pre_reveal_status_completed.replace(
                                '{mood}',
                                preRevealData?.mood || T.skipped,
                              )
                            : T.pre_reveal_status_not_opened;

                  return (
                    <div
                      key={item.token}
                      className="rounded-2xl border border-[#D4AF37]/30 bg-[#07080B] p-4 flex flex-col gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] tracking-[0.2em] text-[#D4AF37] uppercase font-semibold">
                            Serial #{item.serial_id} • {formatUsd(item.amount_usd)}
                          </span>
                          <h4 className="text-base font-serif text-[#FAF6EE]">
                            For {item.recipient_name}{' '}
                            <span className="text-xs text-[#FAF6EE]/60 font-sans">({item.relationship})</span>
                          </h4>
                        </div>
                        <a
                          href={`${item.share_url}${item.share_url.includes('?') ? '&' : '?'}sender_preview=1`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#050507] text-xs font-bold hover:bg-[#E5C158] transition shrink-0"
                        >
                          Open Vault
                        </a>
                      </div>

                      {item.reply && <p className="text-xs text-emerald-300">Recipient replied: {item.reply}</p>}
                      {hasBirthdayOccasion(item.occasion, item.secondary_occasion) && (
                        <p className="text-xs text-pink-200">
                          {item.birthday_interaction?.bite_sent_at
                            ? birthdayText(item.locale, 'sender_received')
                            : item.birthday_interaction?.cake_cut_at
                              ? birthdayText(item.locale, 'cake_cut')
                              : item.birthday_interaction?.candles_blown_at
                                ? birthdayText(item.locale, 'candles_blown')
                              : birthdayText(item.locale, 'waiting_birthday')}
                        </p>
                      )}
                      {hasBirthdayOccasion(item.occasion, item.secondary_occasion) && item.birthday_interaction?.bite_note && (
                        <p className="text-xs italic text-[#FDE68A]">
                          “{item.birthday_interaction.bite_note}”
                        </p>
                      )}
                      {(item.pre_reveal_mode || 'none') !== 'none' && (
                        <>
                          <span
                            className={`inline-flex w-fit rounded-full border px-2.5 py-1 text-[10px] ${
                              preRevealStatus === 'completed'
                                ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                                : preRevealStatus === 'skipped_all'
                                  ? 'border-[#D4AF37]/20 bg-[#D4AF37]/5 text-[#FAF6EE]/65'
                                  : 'border-[#D4AF37]/25 bg-[#D4AF37]/5 text-[#FDE68A]/85'
                            }`}
                          >
                            {preRevealStatusLabel}
                          </span>
                          <details className="rounded-xl border border-[#D4AF37]/20 bg-[#050507]/55 px-3 py-2">
                            <summary className="cursor-pointer text-xs font-medium text-[#FDE68A] marker:text-[#D4AF37]">
                              {T.their_replies}
                            </summary>
                            <div className="mt-3 space-y-2 border-t border-[#D4AF37]/15 pt-2.5">
                              {hasPreRevealReplies ? (
                                <>
                                  {preRevealAnswers.map((answer, index) => (
                                    <div key={`${index}-${answer.question}`} className="text-xs">
                                      <p className="text-[#FAF6EE]/75">{answer.question}</p>
                                      <p className="mt-0.5 text-[#FDE68A]">
                                        {answer.skipped ? T.skipped : answer.selectedOption || T.skipped}
                                      </p>
                                    </div>
                                  ))}
                                  {preRevealData?.mood && (
                                    <p className="text-xs text-[#FAF6EE]/80">
                                      <span className="text-[#D4AF37]">{T.final_mood}: </span>
                                      {preRevealData.mood}
                                    </p>
                                  )}
                                </>
                              ) : preRevealStatus === 'skipped_all' ? (
                                <p className="text-xs text-[#FAF6EE]/50">
                                  {T.pre_reveal_status_skipped_all}
                                </p>
                              ) : (
                                <p className="text-xs text-[#FAF6EE]/50">{T.waiting_for_replies}</p>
                              )}
                            </div>
                          </details>
                        </>
                      )}
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#D4AF37]/15">
                        <button
                          type="button"
                          onClick={() => {
                            setSettledData(item);
                            setVaultDrawerOpen(false);
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D4AF37]/35 bg-[#11131B] text-[#FDE68A] text-[11px] font-medium hover:border-[#D4AF37] cursor-pointer"
                        >
                          View Invite &amp; Share
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadKeepsake({ ...item, verified: true }, 'certificate')}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#0C0D12] text-[#FAF6EE]/85 text-[11px] hover:border-[#D4AF37] cursor-pointer"
                        >
                          24K QR PNG
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadKeepsake({ ...item, verified: true }, 'story')}
                          className="px-2.5 py-1.5 rounded-lg border border-[#D4AF37]/30 bg-[#0C0D12] text-[#FAF6EE]/85 text-[11px] hover:border-[#D4AF37] cursor-pointer"
                        >
                          9:16 Story PNG
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Unpaid Unboxing Preview Modal */}
      {previewUnboxingOpen && (
        <div
          className="lux-keep fixed inset-0 z-50 overflow-y-auto backdrop-blur-md flex items-start justify-center p-3 sm:p-4"
          style={{
            background: `radial-gradient(circle at center, ${activeRelTheme.skyCenter}CC 0%, rgba(2,2,4,0.92) 100%)`,
          }}
        >
          <div className="my-auto max-w-xl w-full max-h-[92dvh] flex flex-col rounded-3xl border border-[#D4AF37]/50 bg-[#08090D] overflow-hidden relative shadow-[0_0_100px_rgba(212,175,55,0.25)]">
            <div className="px-4 sm:px-5 py-3 border-b border-[#D4AF37]/25 bg-[#0D0E14] flex items-center justify-between shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[10px] sm:text-[11px] font-semibold tracking-wider text-amber-300 uppercase">
                <Lock className="w-3.5 h-3.5 text-[#D4AF37]" />
                Unboxing Preview • {activeRelTheme.atmosphereName}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleSymphony}
                  className="p-1.5 rounded-full text-[#FDE68A]/80 hover:text-[#FDE68A] cursor-pointer touch-manipulation"
                  title={isPlayingAudio ? 'Mute Symphony' : 'Play Symphony'}
                >
                  {isPlayingAudio ? <Volume2 className="w-4 h-4 text-[#D4AF37]" /> : <VolumeX className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSymphony();
                    dismissPreRevealGame();
                    setPreviewUnboxingOpen(false);
                  }}
                  className="p-1.5 rounded-full text-[#FAF6EE]/70 hover:text-[#FAF6EE] cursor-pointer touch-manipulation"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="relative flex-1 min-h-0 overflow-y-auto flex items-start justify-center p-4 sm:p-6 text-center">
              <CelestialStageCanvas
                tier={tierInfo.tier}
                relationship={relationship}
                occasionId={occasion}
                skyTitle={T.sky_tap_hint}
                recipientName={recipientName}
                senderName={senderName}
                burstTrigger={burstTrigger}
                wishTrigger={wishTrigger}
                showMonogram={false}
              />

              {!previewSealBroken ? (
                showPreRevealGame ? (
                  <PreRevealExperience
                    questions={preRevealQuestions}
                    questionIndex={preRevealQuestionIndex}
                    reaction={preRevealReaction}
                    answerLocked={preRevealAnswerLocked}
                    responses={preRevealResponses}
                    moodOpen={preRevealMoodOpen}
                    mood={preRevealMood}
                    translations={T}
                    onAnswer={handlePreRevealAnswer}
                    onSkipQuestion={skipPreRevealQuestion}
                    onSkipAll={dismissPreRevealGame}
                    onMood={handlePreRevealMood}
                  />
                ) : (
                <div className="relative z-10 max-w-md w-full rounded-2xl border border-[#D4AF37]/45 bg-[#0A0B0F]/34 backdrop-blur-[5px] p-5 sm:p-7">
                  <EtoileBrandLogo size={46} className="mx-auto mb-3" />
                  <p className="text-[10px] tracking-[0.2em] text-[#FDE68A] uppercase mb-1 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                    {newYearClock.badgeText}
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-serif text-[#FAF6EE] mb-1 [text-shadow:0_2px_12px_rgba(0,0,0,0.98)]">
                    {recipientName || 'Recipient'}
                  </h3>
                  {nickname && (
                    <p className="text-sm italic font-serif text-[#FDE68A] mb-3 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                      “{nickname}”
                    </p>
                  )}

                  {newYearClock.isBefore && (
                    <p className="text-xs italic font-serif text-[#FDE68A] bg-[#050507]/45 border border-[#D4AF37]/30 rounded-xl px-3 py-2 mb-3">
                      “{T.ny_early_note}”
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setPreviewSealBroken(true);
                      setBurstTrigger((n) => n + 1);
                      playSealFlourish();
                      startSymphony(tierInfo.tier, symphonyId);
                    }}
                    className="mx-auto my-3 w-28 h-28 rounded-full bg-gradient-to-br from-[#FDE68A] via-[#D4AF37] to-[#926F14] p-1 shadow-[0_0_40px_rgba(212,175,55,0.45)] active:scale-95 hover:scale-105 transition-transform cursor-pointer touch-manipulation"
                  >
                    <div className="w-full h-full rounded-full bg-[#120E07] border border-[#FDE68A]/70 flex flex-col items-center justify-center px-2">
                      <Gem className="w-6 h-6 text-[#FDE68A] mb-1" />
                      <span className="text-[9px] font-bold tracking-[0.15em] text-[#FDE68A] uppercase">
                        Tap to Test Seal
                      </span>
                    </div>
                  </button>
                  <p className="text-xs text-[#FAF6EE]/85 mt-2 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                    {T.test_seal_note.replace('{name}', recipientName || 'your recipient')}
                  </p>
                </div>
                )
              ) : (
                <div className="relative z-10 max-w-md w-full rounded-2xl border border-[#D4AF37]/45 bg-[#07080C]/28 backdrop-blur-[5px] p-5 sm:p-7">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <span className="text-[10px] tracking-[0.22em] text-[#FDE68A] uppercase [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                      {tierInfo.code}
                    </span>
                    <button
                      type="button"
                      onClick={handleTriggerWish}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D4AF37]/25 border border-[#D4AF37]/50 text-[10px] text-[#FDE68A] cursor-pointer"
                    >
                      <Star className="w-2.5 h-2.5" />
                      Wish Star
                    </button>
                  </div>
                  <EtoileBrandLogo size={36} className="mx-auto mb-2.5" />
                  <p className="text-[10px] tracking-[0.24em] text-[#FDE68A] uppercase mb-1 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                    {dedicationDate || NEW_YEAR_DEFAULT_DATE} • {starAlignment || 'Lyra • Vega Zenith'}
                  </p>
                  <h3 className="text-2xl sm:text-3xl font-serif text-[#FAF6EE] mb-3 [text-shadow:0_2px_12px_rgba(0,0,0,0.98)]">
                    {(secondaryOccasion
                      ? [occasion, secondaryOccasion]
                          .map((id) => (id === 'sorry' ? secUi(lang).sorryGreeting : greetingFor(id, lang)))
                          .join(' • ')
                      : softGreeting(lang, occasion, secondaryOccasion) || greetingFor(occasion, lang))}, {recipientName || 'Recipient'}
                  </h3>
                  {nickname && (
                    <p className="text-sm italic font-serif text-[#FDE68A] mb-3 [text-shadow:0_2px_8px_rgba(0,0,0,0.95)]">
                      “{nickname}”
                    </p>
                  )}
                  {newYearClock.isBefore && (
                    <p className="text-xs italic font-serif text-[#FDE68A] bg-[#050507]/45 border border-[#D4AF37]/30 rounded-xl px-3 py-2 mb-3">
                      “{isApologyCard(occasion, secondaryOccasion)
                        ? T.sorry_early_note
                        : secondaryOccasion
                          ? dualOccasionCopy(lang, occasion, secondaryOccasion).early
                          : T.ny_early_note}”
                    </p>
                  )}
                  <p className="text-sm sm:text-base font-serif italic text-[#FAF6EE] leading-relaxed mb-4 [text-shadow:0_2px_12px_rgba(0,0,0,0.98)]">
                    “{normalizeMessageQuotes(message)}”
                  </p>
                  <p className="text-sm font-serif text-[#FDE68A] mb-5 [text-shadow:0_2px_10px_rgba(0,0,0,0.98)]">
                    {T.devotion_signoff} {senderName || 'Sender'}
                  </p>
                  <CreatorMediaPreview
                    photos={displayedMediaPhotos}
                    video={creatorPreviewVideo}
                    voice={creatorPreviewVoice}
                    audioUrl={settledData?.audio_url}
                    translations={T}
                    onPlay={pauseSymphonyForFilm}
                    onPause={resumeSymphonyAfterFilm}
                    onEnded={resumeSymphonyAfterFilm}
                  />
                  {hasBirthdayOccasion(occasion, secondaryOccasion) && (
                    <div className="mb-5">
                      <BirthdayExperience
                        config={birthdayConfig}
                        recipientName={recipientName}
                        senderName={senderName}
                        surprisePhotoPreview={birthdayPhotoPreviewUrl}
                        voiceWishPreview={birthdayVoicePreviewUrl}
                        previewMode
                        locale={lang}
                        compact
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      stopSymphony();
                      setPreviewUnboxingOpen(false);
                      handleCashfreeCheckout(false);
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#D4AF37] to-[#B8860B] text-[#050507] font-bold text-xs uppercase tracking-wider cursor-pointer touch-manipulation"
                  >
                    Settle {formatUsd(clampUsd(amountUsd))} via Cashfree
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Post-Payment Rich Invitation & Share Modal */}
      {settledData && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="max-w-lg w-full max-h-[92dvh] overflow-y-auto rounded-3xl border border-[#D4AF37]/60 bg-[#0B0C11] p-6 sm:p-8 text-center shadow-[0_0_90px_rgba(212,175,55,0.28)] relative">
            <button
              onClick={() => setSettledData(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-[#FAF6EE]/60 hover:text-[#FAF6EE] cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>

            <EtoileBrandLogo size={54} className="mx-auto mb-3" />

            <p className="text-xs tracking-[0.24em] text-emerald-400 uppercase mb-1 flex items-center justify-center gap-1.5">
              <Unlock className="w-3.5 h-3.5" />
              Payment Verified • Serial #{settledData.serial_id}
            </p>
            <h3 className="text-2xl font-serif text-[#FAF6EE] mb-1">
              {isApologyCard(occasion, secondaryOccasion) ? T.sorry_minted_for : T.minted_for} {settledData.recipient_name}
            </h3>
            <p className="text-xs text-[#FAF6EE]/70 mb-4">
              {isApologyCard(occasion, secondaryOccasion)
                ? secUi(lang).settledSorry
                : newYearClock.isBefore
                ? T.settled_pre
                : T.settled_ready}
            </p>

            <div className="text-left p-4 rounded-2xl bg-[#06070A] border border-[#D4AF37]/35 mb-4">
              <p className="text-[10px] tracking-[0.2em] text-[#D4AF37] uppercase mb-2 font-semibold">
                Bespoke Invitation Card (Ready to Send)
              </p>
              <pre className="whitespace-pre-wrap font-sans text-xs text-[#FAF6EE]/90 leading-relaxed">
                {settledInvitationMessage}
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
              <button
                type="button"
                onClick={() => handleCopyText(settledInvitationMessage, setCopiedInvite)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#D4AF37] to-[#B8860B] text-[#050507] text-xs font-bold cursor-pointer touch-manipulation"
              >
                {copiedInvite ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copiedInvite ? 'Full Invite Copied!' : 'Copy Full Invite + Link'}
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(settledInvitationMessage)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 transition"
              >
                <Share2 className="w-4 h-4" />
                Send Invite on WhatsApp
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
              <button
                type="button"
                onClick={() => handleCopyText(settledData.share_url, setCopiedLink)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl border border-[#D4AF37]/40 bg-[#12141C] text-[#FDE68A] text-xs font-semibold hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? 'Direct Link Copied' : 'Copy Direct Link Only'}
              </button>
              <a
                href={settledData.share_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#12141C] text-[#FDE68A] text-xs font-semibold hover:border-[#D4AF37] transition"
              >
                <Crown className="w-4 h-4 text-[#D4AF37]" />
                Open Recipient Vault
              </a>
            </div>

            <div className="mb-3">{renderMediaManager()}</div>

                <div className="mb-3 p-3 rounded-xl border border-[#D4AF37]/25 bg-[#07080B] text-left">
                  <p className="text-[11px] text-[#FAF6EE]/75 mb-2">{T.media_voice_note} · 20s</p>
                  <VoiceNoteRecorder
                    token={settledData.token}
                    hasAudio={Boolean(settledData.audio_url)}
                    onSaved={(url) => setSettledData((d) => (d ? { ...d, audio_url: url } : d))}
                    translations={T}
                  />
                </div>

            {typeof navigator !== 'undefined' && navigator.share && (
              <button
                type="button"
                onClick={() =>
                  navigator
                    .share({
                      title: T.share_title.replace('{name}', settledData.recipient_name),
                      text: settledInvitationMessage,
                      url: settledData.share_url,
                    })
                    .catch(() => {})
                }
                className="w-full mb-2.5 py-2.5 px-4 rounded-xl border border-[#D4AF37]/35 bg-[#0A0B10] text-[#FDE68A] text-xs font-medium flex items-center justify-center gap-2 hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
              >
                <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
                Share via iMessage / AirDrop / Instagram
              </button>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleDownloadKeepsake({ ...settledData, verified: true }, 'certificate')}
                className="py-2.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#07080B] text-[#FAF6EE] text-xs font-medium flex items-center justify-center gap-2 hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
              >
                <Download className="w-4 h-4 text-[#D4AF37]" />
                24K QR Keepsake (.PNG)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadKeepsake({ ...settledData, verified: true }, 'story')}
                className="py-2.5 px-4 rounded-xl border border-[#D4AF37]/45 bg-[#07080B] text-[#FDE68A] text-xs font-medium flex items-center justify-center gap-2 hover:border-[#D4AF37] transition cursor-pointer touch-manipulation"
              >
                <Smartphone className="w-4 h-4 text-[#D4AF37]" />
                9:16 Story Card (.PNG)
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="border-t border-[#D4AF37]/20 bg-[#07080B] py-7 px-4 md:px-8 mt-12 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-[#FAF6EE]/65">
          <div className="flex items-center gap-3 text-center md:text-left">
            <EtoileBrandLogo size={34} className="shrink-0" />
            <div>
              <p className="text-[#FAF6EE]/90 font-medium">
                Étoile Privée — Operated by Vikash Kumar
              </p>
              <p className="mt-0.5 flex flex-wrap items-center justify-center md:justify-start gap-1.5">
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
              className="hover:text-[#D4AF37] transition cursor-pointer inline-flex items-center gap-1 touch-manipulation"
            >
              <FileText className="w-3.5 h-3.5" />
              Terms &amp; Conditions
            </button>
            <button
              type="button"
              onClick={() => setActivePolicyModal('privacy')}
              className="hover:text-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setActivePolicyModal('refund')}
              className="hover:text-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              Cancellation &amp; Refund Policy
            </button>
            <button
              type="button"
              onClick={() => setActivePolicyModal('delivery')}
              className="hover:text-[#D4AF37] transition cursor-pointer touch-manipulation"
            >
              Digital Delivery &amp; Contact
            </button>
          </div>
        </div>
      </footer>

      {activePolicyModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-lg w-full max-h-[88dvh] overflow-y-auto rounded-2xl border border-[#D4AF37]/40 bg-[#0C0D12] p-6 text-left relative">
            <button
              onClick={() => setActivePolicyModal(null)}
              className="absolute top-4 right-4 text-[#FAF6EE]/60 hover:text-[#FAF6EE] cursor-pointer touch-manipulation"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-serif text-[#D4AF37] mb-3">
              {activePolicyModal === 'terms' && 'Terms & Conditions'}
              {activePolicyModal === 'privacy' && 'Privacy Policy'}
              {activePolicyModal === 'refund' && 'Cancellation & Refund Policy'}
              {activePolicyModal === 'delivery' && 'Digital Delivery & Contact Policy'}
            </h3>
            <div className="text-xs text-[#FAF6EE]/80 space-y-2.5 leading-relaxed">
              {activePolicyModal === 'terms' && (
                <>
                  <p>
                    Étoile Privée is a bespoke digital tribute and interactive monument studio operated by Vikash Kumar (Akorhi Gola, Rohtas, Bihar, India).
                  </p>
                  <p>
                    By commissioning a tribute starting at $1,000 USD, you confirm that your message contains lawful, respectful personal dedication content. Upon cryptographic payment capture, a unique private link and downloadable 24K digital keepsake are minted immediately.
                  </p>
                </>
              )}
              {activePolicyModal === 'privacy' && (
                <>
                  <p>
                    We collect only the recipient name, sender name, custom tribute text, and payment verification IDs required to generate and authenticate your private link.
                  </p>
                  <p>
                    All payments are processed securely by authorized payment gateways. We never store credit/debit card numbers or banking credentials on our servers. For data inquiries, contact vikashkumar47023@gmail.com.
                  </p>
                </>
              )}
              {activePolicyModal === 'refund' && (
                <>
                  <p>
                    Because every Étoile Privée tribute is custom-personalized, cryptographically minted, and delivered digitally immediately upon payment confirmation, orders cannot be cancelled or refunded once verified.
                  </p>
                  <p>
                    If an amount is debited due to a network interruption without generating a verified tribute token, contact vikashkumar47023@gmail.com with your Payment ID for priority resolution within 5–7 business days.
                  </p>
                </>
              )}
              {activePolicyModal === 'delivery' && (
                <>
                  <p>
                    <strong>100% Instant Digital Fulfillment:</strong> Étoile Privée delivers exclusively digital interactive monuments, private encrypted URLs, and downloadable 24K PNG keepsakes. No physical goods are shipped.
                  </p>
                  <p>
                    <strong>Delivery Timeline:</strong> Immediately upon cryptographic payment capture (within 2 seconds), your private recipient link and 24K PNG certificate unlock on screen.
                  </p>
                  <p>
                    <strong>Merchant &amp; Support Contact:</strong> Operated by Vikash Kumar, Akorhi Gola, Rohtas, Bihar, India. For any billing or technical assistance, write to <strong>vikashkumar47023@gmail.com</strong> (response within 24 hours).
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