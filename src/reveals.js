const DEFAULT_REVEAL = {
  sealLabel: { en: 'Tap Seal to Unveil', hi: 'खोलने के लिए मोहर दबाएँ', 'hi-Latn': 'Kholne ke liye seal dabayein', es: 'Toca el sello para revelar', fr: 'Touchez le sceau pour dévoiler' },
  messageAnim: 'etoile-fade 2s ease-out both',
  burstOnOpen: true,
  flourishOnOpen: true,
  cta: null,
};

const REVEALS = {
  'Lover / Soulmate': {
    sealLabel: { en: 'Open Your Letter', hi: 'अपना पत्र खोलें', 'hi-Latn': 'Apna letter kholein', es: 'Abre tu carta', fr: 'Ouvre ta lettre' },
    messageAnim: 'etoile-fade 3.2s ease-out both',
    burstOnOpen: false,
    flourishOnOpen: false,
    cta: null,
  },
  'Crush (Bold Confession)': {
    sealLabel: { en: 'Tap to Read Your Confession', hi: 'अपना इक़रार पढ़ने के लिए दबाएँ', 'hi-Latn': 'Confession padhne ke liye dabayein', es: 'Toca para leer tu confesión', fr: 'Touche pour lire ta confession' },
    messageAnim: 'etoile-fade 1s ease-out both',
    burstOnOpen: true,
    flourishOnOpen: true,
    cta: {
      question: {
        en: 'Would you like to talk about this?',
        hi: 'क्या आप इस पर बात करना चाहेंगे?',
        'hi-Latn': 'Kya aap is par baat karna chahenge?',
        es: '¿Te gustaría hablar de esto?',
        fr: 'Voulez-vous en parler ?',
      },
      options: {
        en: ['Yes', 'Not yet'],
        hi: ['हाँ', 'अभी नहीं'],
        'hi-Latn': ['Haan', 'Abhi nahi'],
        es: ['Sí', 'Todavía no'],
        fr: ['Oui', 'Pas encore'],
      },
      after: {
        en: 'Thank you for your honesty. Your answer has been noted.',
        hi: 'आपकी सच्चाई के लिए शुक्रिया। आपका जवाब दर्ज कर लिया गया है।',
        'hi-Latn': 'Aapki sachchai ke liye shukriya. Aapka jawab note kar liya gaya hai.',
        es: 'Gracias por tu sinceridad. Tu respuesta ha sido registrada.',
        fr: 'Merci pour ta franchise. Ta réponse a bien été notée.',
      },
    },
  },
  'Family / Parents': {
    sealLabel: { en: 'Open With Gratitude', hi: 'कृतज्ञता के साथ खोलें', 'hi-Latn': 'Shukriya ke saath kholein', es: 'Ábrelo con gratitud', fr: 'Ouvrez avec gratitude' },
    messageAnim: 'etoile-fade 2s ease-out both',
    burstOnOpen: false,
    flourishOnOpen: true,
    cta: {
      question: {
        en: 'Would you like to send a thank-you back?',
        hi: 'क्या आप धन्यवाद का जवाब भेजना चाहेंगे?',
        'hi-Latn': 'Kya aap shukriya ka jawab bhejna chahenge?',
        es: '¿Quieres enviar un agradecimiento de vuelta?',
        fr: 'Voulez-vous renvoyer un mot de remerciement ?',
      },
      options: {
        en: ['Send a thank-you', 'Maybe later'],
        hi: ['धन्यवाद भेजें', 'शायद बाद में'],
        'hi-Latn': ['Shukriya bhejein', 'Shayad baad mein'],
        es: ['Enviar agradecimiento', 'Quizás después'],
        fr: ['Envoyer un merci', 'Peut-être plus tard'],
      },
      after: {
        en: 'Thank you. Your reply has been noted with love.',
        hi: 'शुक्रिया। आपका जवाब प्यार के साथ दर्ज कर लिया गया है।',
        'hi-Latn': 'Shukriya. Aapka jawab pyaar ke saath note kar liya gaya hai.',
        es: 'Gracias. Tu respuesta ha sido registrada con cariño.',
        fr: 'Merci. Ta réponse a été notée avec affection.',
      },
    },
  },
  'Ride-or-Die Best Friend': {
    sealLabel: { en: 'Open It, Legend', hi: 'खोलो, लीजेंड', 'hi-Latn': 'Kholo, legend', es: 'Ábrelo, leyenda', fr: 'Ouvre-le, légende' },
    messageAnim: 'etoile-fade 0.6s ease-out both',
    burstOnOpen: true,
    flourishOnOpen: true,
    cta: {
      question: {
        en: 'Ready for the roast or the hug?',
        hi: 'रोस्ट चाहिए या गले लगना?',
        'hi-Latn': 'Roast chahiye ya hug?',
        es: '¿Listo para el roast o el abrazo?',
        fr: 'Prêt pour le roast ou le câlin ?',
      },
      options: {
        en: ['Hug', 'Roast me'],
        hi: ['गले लगाओ', 'रोस्ट करो'],
        'hi-Latn': ['Hug', 'Roast me'],
        es: ['Abrazo', 'Hazme el roast'],
        fr: ['Câlin', 'Roast-moi'],
      },
      after: {
        en: 'Legendary. Go tell them right now.',
        hi: 'लेजेंड! अभी जाकर उन्हें बताओ।',
        'hi-Latn': 'Legendary. Abhi jaake unhe batao.',
        es: 'Legendario. Ve y díselo ya.',
        fr: 'Légendaire. Va le leur dire tout de suite.',
      },
    },
  },
  'VIP / Mentor': {
    sealLabel: { en: 'Open With Respect', hi: 'सम्मान के साथ खोलें', 'hi-Latn': 'Samman ke saath kholein', es: 'Ábrelo con respeto', fr: 'Ouvrez avec respect' },
    messageAnim: 'etoile-fade 1.8s ease-out both',
    burstOnOpen: false,
    flourishOnOpen: false,
    cta: null,
  },
};

function pick(obj, locale) {
  if (!obj) return '';
  return obj[locale] ?? obj.en;
}

export function getRevealConfig(relationship, locale = 'en') {
  const cfg = REVEALS[relationship] || DEFAULT_REVEAL;
  return {
    messageAnim: cfg.messageAnim,
    burstOnOpen: cfg.burstOnOpen,
    flourishOnOpen: cfg.flourishOnOpen,
    sealLabel: pick(cfg.sealLabel, locale),
    cta: cfg.cta
      ? {
          question: pick(cfg.cta.question, locale),
          options: cfg.cta.options[locale] ?? cfg.cta.options.en,
          after: pick(cfg.cta.after, locale),
        }
      : null,
  };
}