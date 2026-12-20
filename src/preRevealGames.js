const question = (text, options, accentEmoji, reactionText) => ({
  question: text,
  options,
  accentEmoji,
  reactionText,
});

export const PRE_REVEAL_GAMES = {
  'Lover / Soulmate': {
    en: {
      cute: [
        question(
          'Can we make one more ordinary day feel special together?',
          ['Yes, always', 'Of course'],
          '🌹',
          'Then let’s make this little moment ours.',
        ),
        question(
          'May I save this little moment as one of my favorites?',
          ['I’d love that', 'Absolutely'],
          '✨',
          'A little joy shared is already a lovely memory.',
        ),
      ],
      minimal: [
        question(
          'Shall we keep choosing the quiet, beautiful moments?',
          ['Yes', 'With all my heart'],
          '✨',
          'Some moments say everything quietly.',
        ),
        question(
          'Can we let this small moment become a lasting memory?',
          ['Let’s do that', 'Of course'],
          '✨',
          'Then this moment is already something to treasure.',
        ),
      ],
    },
    hi: {
      cute: [
        question(
          'क्या हम साथ मिलकर एक और साधारण दिन को खास बना सकते हैं?',
          ['हाँ, बिल्कुल', 'ज़रूर'],
          '🌹',
          'तो चलिए, इस छोटे से पल को अपना बनाते हैं।',
        ),
        question(
          'क्या मैं इस छोटे से पल को अपनी प्यारी यादों में रख लूँ?',
          ['हाँ, रख लो', 'बिल्कुल'],
          '✨',
          'साथ बाँटी गई छोटी-सी खुशी भी प्यारी याद बन जाती है।',
        ),
      ],
      minimal: [
        question(
          'क्या हम साथ के इन शांत, खूबसूरत पलों को सहेजकर रखें?',
          ['हाँ', 'दिल से'],
          '✨',
          'कुछ पल बिना कहे ही सब कुछ कह जाते हैं।',
        ),
        question(
          'क्या इस छोटे से पल को हमेशा की याद बना लें?',
          ['चलो बनाएँ', 'ज़रूर'],
          '✨',
          'तो यह पल अभी से संजोने लायक है।',
        ),
      ],
    },
    'hi-Latn': {
      cute: [
        question(
          'Kya hum saath milkar ek aur aam din ko khaas bana sakte hain?',
          ['Haan, bilkul', 'Zaroor'],
          '🌹',
          'Toh chalo, is chhote se pal ko apna banate hain.',
        ),
        question(
          'Kya main is chhote se pal ko apni pyari yaadon mein rakh loon?',
          ['Haan, rakh lo', 'Bilkul'],
          '✨',
          'Saath baanti chhoti si khushi bhi pyari yaad ban jaati hai.',
        ),
      ],
      minimal: [
        question(
          'Kya hum saath ke in shaant, khoobsurat palon ko sambhaal kar rakhein?',
          ['Haan', 'Dil se'],
          '✨',
          'Kuch pal bina kahe hi sab kuch keh jaate hain.',
        ),
        question(
          'Is chhote se pal ko hamesha ki yaad bana lein?',
          ['Chalo banayein', 'Zaroor'],
          '✨',
          'Toh yeh pal abhi se sambhaalne layak hai.',
        ),
      ],
    },
    es: { cute: [], minimal: [] },
    fr: { cute: [], minimal: [] },
  },
  'Crush (Bold Confession)': {
    en: {
      cute: [
        question(
          'Would you be comfortable sharing one more happy moment with me?',
          ['Yes, I’d like that', 'Maybe, slowly'],
          '🌹',
          'Either way, I’m glad we shared this little moment.',
        ),
        question(
          'Can I save this little conversation as a bright spot in my day?',
          ['Of course', 'I’d be happy to'],
          '✨',
          'That’s already made my day a little brighter.',
        ),
      ],
      minimal: [
        question(
          'Would you like to share one honest thought with me?',
          ['Yes', 'Maybe, in time'],
          '✨',
          'Thank you for meeting this moment in your own way.',
        ),
        question(
          'May we leave this moment a little warmer than we found it?',
          ['I’d like that', 'Of course'],
          '✨',
          'A little honesty can make a moment feel special.',
        ),
      ],
    },
    hi: {
      cute: [
        question(
          'क्या मेरे साथ एक और खुशहाल पल साझा करना तुम्हें ठीक लगेगा?',
          ['हाँ, अच्छा लगेगा', 'धीरे-धीरे'],
          '🌹',
          'जैसा भी तुम्हें ठीक लगे, यह पल साथ बाँटकर अच्छा लगा।',
        ),
        question(
          'क्या मैं इस छोटी-सी बातचीत को अपनी प्यारी याद बना लूँ?',
          ['बिल्कुल', 'मुझे खुशी होगी'],
          '✨',
          'तुम्हारे जवाब ने आज का दिन थोड़ा और खुशनुमा कर दिया।',
        ),
      ],
      minimal: [
        question(
          'क्या मेरे साथ एक सच्ची बात साझा करना तुम्हें अच्छा लगेगा?',
          ['हाँ', 'शायद, फिर कभी'],
          '✨',
          'इस पल को अपने तरीके से अपनाने के लिए शुक्रिया।',
        ),
        question(
          'क्या इस पल को थोड़ा और खूबसूरत बना दें?',
          ['हाँ, अच्छा लगेगा', 'ज़रूर'],
          '✨',
          'थोड़ी-सी सच्चाई भी पल को खास बना देती है।',
        ),
      ],
    },
    'hi-Latn': {
      cute: [
        question(
          'Mere saath ek aur khushnuma pal share karna tumhe theek lagega?',
          ['Haan, achha lagega', 'Dheere-dheere'],
          '🌹',
          'Jaisa tumhe theek lage, yeh pal saath baantkar achha laga.',
        ),
        question(
          'Kya main is chhoti si baat ko apni pyari yaad bana loon?',
          ['Bilkul', 'Mujhe khushi hogi'],
          '✨',
          'Tumhare jawab ne aaj ka din thoda aur roshan kar diya.',
        ),
      ],
      minimal: [
        question(
          'Mere saath ek sachchi baat share karna tumhe achha lagega?',
          ['Haan', 'Shayad, phir kabhi'],
          '✨',
          'Is pal ko apne tareeke se apnane ke liye shukriya.',
        ),
        question(
          'Kya is pal ko thoda aur khoobsurat bana dein?',
          ['Haan, achha lagega', 'Zaroor'],
          '✨',
          'Thodi si sachchai bhi pal ko khaas bana deti hai.',
        ),
      ],
    },
    es: { cute: [], minimal: [] },
    fr: { cute: [], minimal: [] },
  },
};

export function getPreRevealQuestions(relationship, locale, style) {
  return PRE_REVEAL_GAMES[relationship]?.[locale]?.[style] ?? [];
}
