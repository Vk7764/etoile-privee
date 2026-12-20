const question = (text, options, accentEmoji, reactionText) => ({
  question: text,
  options,
  accentEmoji,
  reactionText,
});

export function createPreRevealResponse(question, selectedOption = null, skipped = false) {
  return {
    question,
    selectedOption: skipped ? null : selectedOption,
    skipped,
  };
}

export const PRE_REVEAL_GAMES = {
  'Lover / Soulmate': {
    en: {
      cute: [
        question('Tell me honestly... what does it feel like making your happiest memories with me?', ['Like peace for my heart', 'Like the most beautiful feeling'], '🌹', 'This little gift is here because of answers like yours.'),
        question('Shall we save a little time just for the two of us today?', ['Yes, absolutely', 'My heart is always ready'], '✨', 'Then let this evening belong to you.'),
        question('What if I told you that you are my favorite habit?', ['You’re smiling quietly, aren’t you?', 'You’re my favorite habit too'], '💫', 'Let’s keep choosing each other, always.'),
        question('Ready to open your favorite little gift?', ['Yes, I can’t wait', 'Let’s open it slowly'], '🤍', 'Here it is—take a breath and come a little closer.'),
      ],
      minimal: [
        question('Which quiet moment with us would you keep forever?', ['The simple ones together', 'Every one of them'], '✨', 'The quietest memories often stay the longest.'),
        question('May this evening be a small pause for just the two of us?', ['I would love that', 'Always'], '🤍', 'Then let the rest of the world wait a little.'),
        question('Do you feel how the ordinary becomes beautiful when we share it?', ['I do', 'You make it so'], '🌟', 'That is a kind of magic worth keeping.'),
        question('Shall we open this small promise, made only for you?', ['Yes, gently', 'I’m ready'], '✨', 'With all my heart, this moment is yours.'),
      ],
    },
    hi: {
      cute: [
        question('सच बताओ... मेरे साथ सबसे प्यारी यादें बनाना तुम्हें कैसा लगता है?', ['दिल को सुकून मिलता है', 'सबसे खूबसूरत एहसास'], '🌹', 'तुम्हारे ऐसे ही जवाब के लिए यह छोटा-सा तोहफ़ा है।'),
        question('आज थोड़ा समय सिर्फ़ हम दोनों के नाम कर दें?', ['हाँ, बिल्कुल', 'मेरा दिल तो हमेशा तैयार है'], '✨', 'तो आज की यह शाम सिर्फ़ तुम्हारी।'),
        question('अगर मैं कहूँ कि तुम मेरी सबसे प्यारी आदत हो?', ['चुपचाप मुस्कुरा रहे हो न?', 'तुम भी मेरी वही आदत हो'], '💫', 'ऐसे ही हमेशा साथ बने रहना।'),
        question('अपना पसंदीदा तोहफ़ा खोलने के लिए तैयार हो?', ['हाँ, अब इंतज़ार नहीं होता', 'धीरे से खोलते हैं'], '🤍', 'लो, अब दिल थामकर आगे बढ़ो।'),
      ],
      minimal: [
        question('हमारी कौन-सी शांत-सी याद तुम हमेशा सँभालकर रखना चाहोगे?', ['साथ बिताए साधारण पल', 'हमारी हर एक याद'], '✨', 'खामोश यादें अक्सर सबसे देर तक साथ रहती हैं।'),
        question('क्या आज की शाम थोड़ी देर सिर्फ़ हम दोनों की हो सकती है?', ['मुझे अच्छा लगेगा', 'हमेशा'], '🤍', 'तो दुनिया को थोड़ी देर इंतज़ार करने देते हैं।'),
        question('क्या तुम्हें भी लगता है कि साथ होने से साधारण पल खास बन जाते हैं?', ['हाँ, बिल्कुल', 'तुम उन्हें खास बनाते हो'], '🌟', 'यह ऐसी जादुई बात है जिसे सँजोकर रखना चाहिए।'),
        question('क्या तुम्हारे लिए बनाए इस छोटे-से वादे को खोलें?', ['हाँ, धीरे से', 'मैं तैयार हूँ'], '✨', 'दिल से, यह पल सिर्फ़ तुम्हारे नाम।'),
      ],
    },
    'hi-Latn': {
      cute: [
        question('Ek sach batao... mere saath ye sabse pyari yaadein banana kaisa lagta hai?', ['Dil ko sukoon milta hai', 'Sabse khoobsurat ehsaas'], '🌹', 'Bas tumhare isi jawab ke liye ye chhota sa tohfa hai.'),
        question('Aaj thoda waqt sirf hum dono ke naam kar dein?', ['Haan, bilkul', 'Mera dil to hamesha taiyaar hai'], '✨', 'To phir aaj ki ye shaam sirf tumhari.'),
        question('Agar main kahun ki tum meri sabse achi aadat ho?', ['Chup chap muskura rahe ho na?', 'Tum bhi meri wahi aadat ho'], '💫', 'Aise hi hamesha saath rehna.'),
        question('Apna favourite gift kholne ke liye taiyaar ho?', ['Haan, ab sabr nahi ho raha', 'Dheere se kholte hain'], '🤍', 'Lo, ab dil tham kar aage badho.'),
      ],
      minimal: [
        question('Humari kaunsi shaant si yaad tum hamesha sambhaal kar rakhoge?', ['Saath ke aam se pal', 'Humari har ek yaad'], '✨', 'Shaant yaadein aksar sabse der tak saath rehti hain.'),
        question('Kya aaj ki shaam kuch pal sirf hum dono ki ho sakti hai?', ['Mujhe achha lagega', 'Hamesha'], '🤍', 'Toh duniya ko kuch der intezaar karne dete hain.'),
        question('Saath hone se aam pal bhi khaas lagte hain, hai na?', ['Haan, bilkul', 'Tum unhe khaas banate ho'], '🌟', 'Yeh ek aisi khoobsurati hai jise sambhaal kar rakhna chahiye.'),
        question('Kya tumhare liye banaya yeh chhota sa waada kholein?', ['Haan, aaraam se', 'Main taiyaar hoon'], '✨', 'Dil se, yeh pal sirf tumhare naam.'),
      ],
    },
    es: { cute: [], minimal: [] },
    fr: { cute: [], minimal: [] },
  },
  'Crush (Bold Confession)': {
    en: {
      cute: [
        question('I’ve got a little courage to say something today... will you hear me out?', ['Yes, of course', 'I’m listening'], '🌸', 'Thank you for listening so kindly.'),
        question('Have you ever noticed how some people become special for no particular reason?', ['Yes, it happens', 'I might be figuring that out'], '✨', 'Some things are more beautiful than words can explain.'),
        question('No pressure at all—would you enjoy this little surprise?', ['Let me see first!', 'The thought is already so sweet'], '💌', 'I hope it brings a smile when you see it.'),
        question('Ready to read what I really wanted to say?', ['Yes, open it', 'A little nervous, but ready'], '💫', 'It’s simply something honest, meant just for you.'),
      ],
      minimal: [
        question('Would you be comfortable hearing one honest thought from me?', ['Yes, I’m listening', 'Maybe, gently'], '✨', 'Thank you for meeting this moment in your own way.'),
        question('Do you think a small kindness can stay with someone for a long time?', ['I do', 'It certainly can'], '🤍', 'That is all I hoped this little gesture might do.'),
        question('Would you like to see the thoughtful surprise I made for you?', ['Yes, please', 'When you’re ready'], '🌟', 'There is no expectation here—just a little care.'),
        question('Shall I share the words I have been carrying?', ['Go ahead', 'I’m ready'], '✨', 'They come with respect, warmth, and no pressure.'),
      ],
    },
    hi: {
      cute: [
        question('आज थोड़ी हिम्मत करके कुछ कहना है... क्या तुम सुनोगे?', ['हाँ, ज़रूर', 'दिल से सुनूँगा'], '🌸', 'इतने प्यार से सुनने के लिए शुक्रिया।'),
        question('क्या तुम्हें कभी लगा कि कुछ लोग बिना वजह खास लगने लगते हैं?', ['हाँ, ऐसा होता है', 'शायद अब समझ आ रहा है'], '✨', 'कुछ बातें सच में शब्दों से ज़्यादा खूबसूरत होती हैं।'),
        question('बिना किसी दबाव के—क्या तुम्हें यह छोटा-सा सरप्राइज़ पसंद आएगा?', ['पहले देखूँ तो सही!', 'सोच ही इतनी प्यारी है'], '💌', 'उम्मीद है इसे देखकर तुम्हारे चेहरे पर मुस्कान आएगी।'),
        question('अब दिल की असली बात पढ़ने के लिए तैयार हो?', ['हाँ, खोल दो', 'थोड़ी घबराहट है, पर तैयार हूँ'], '💫', 'बस दिल की एक सच्ची बात है, सिर्फ़ तुम्हारे लिए।'),
      ],
      minimal: [
        question('क्या मैं तुमसे एक सच्ची-सी बात साझा कर सकता हूँ?', ['हाँ, सुन रहा हूँ', 'धीरे से कहो'], '✨', 'इस पल को अपने तरीके से अपनाने के लिए शुक्रिया।'),
        question('क्या तुम्हें लगता है कि छोटी-सी नेकी भी लंबे समय तक याद रहती है?', ['हाँ, बिल्कुल', 'ज़रूर रहती है'], '🤍', 'बस यही उम्मीद थी कि यह छोटा-सा इशारा तुम्हें अच्छा लगे।'),
        question('क्या तुम अपने लिए बनाया यह प्यारा-सा सरप्राइज़ देखना चाहोगे?', ['हाँ, ज़रूर', 'जब तुम तैयार हो'], '🌟', 'कोई उम्मीद नहीं—बस तुम्हारे लिए थोड़ी-सी परवाह।'),
        question('क्या मैं वे शब्द साझा करूँ जो मन में थे?', ['हाँ, कहो', 'मैं तैयार हूँ'], '✨', 'इनमें सम्मान, अपनापन और कोई दबाव नहीं है।'),
      ],
    },
    'hi-Latn': {
      cute: [
        question('Aaj ek chhoti si himmat karke kuch kehna hai... sunoge?', ['Haan, zaroor', 'Dil se sununga'], '🌸', 'Shukriya itne pyaar se sunne ke liye.'),
        question('Kya tumhe kabhi laga ki kuch log bina kisi wajah ke khaas lagne lagte hain?', ['Haan, aisa hota hai', 'Shayad abhi samajh aa raha hai'], '✨', 'Kuch baatein sach mein lafzon se zyada khoobsurat hoti hain.'),
        question('Bina kisi pressure ke — bas ye jaanna tha, ye chhota sa surprise pasand aayega?', ['Pehle dekhoon to sahi!', 'Effort hi itna pyara hai'], '💌', 'Phir ye dekhkar zaroor muskurana.'),
        question('Ab asli baat padhne ke liye taiyaar ho?', ['Haan, khol do', 'Thoda nervous, par ready!'], '💫', 'Bas dil ki baat hai, seedhe tumhare liye.'),
      ],
      minimal: [
        question('Kya main tumse ek sachchi si baat share kar sakta hoon?', ['Haan, sun raha hoon', 'Aaraam se kaho'], '✨', 'Is pal ko apne tareeke se apnane ke liye shukriya.'),
        question('Kya tumhe lagta hai chhoti si kindness bhi yaad reh jaati hai?', ['Haan, bilkul', 'Zaroor rehti hai'], '🤍', 'Bas itni si umeed thi ki yeh chhota sa gesture achha lage.'),
        question('Kya apne liye banaya yeh chhota sa surprise dekhna chahoge?', ['Haan, zaroor', 'Jab tum taiyaar ho'], '🌟', 'Koi expectation nahi—bas tumhare liye thodi si parwah.'),
        question('Kya main woh baat keh doon jo dil mein thi?', ['Haan, kaho', 'Main taiyaar hoon'], '✨', 'Ismein izzat, apnapan aur koi pressure nahi hai.'),
      ],
    },
    es: { cute: [], minimal: [] },
    fr: { cute: [], minimal: [] },
  },
  'Family / Parents': {
    en: {
      cute: [
        question('You have given so much without ever asking for anything... may I offer a small thank-you today?', ['Of course, dear', 'Your love is enough'], '🙏', 'Your blessing is one of my greatest treasures.'),
        question('Shall we bring back a few of our favorite family memories today?', ['Yes, gladly', 'That would warm my heart'], '🌸', 'Every word in this tribute comes from the heart.'),
        question('Do you know how many of my happiest moments begin with you?', ['Why all this love?', 'May you always be happy'], '✨', 'May we always stay close and care for one another.'),
        question('Would you open this special gift I made for you?', ['Yes, show me', 'Of course'], '🤍', 'Made with gratitude and love, especially for you.'),
      ],
      minimal: [
        question('May I take a moment to thank you for all you have quietly given?', ['Of course', 'I’d be glad to hear it'], '✨', 'Your kindness has shaped more than words can say.'),
        question('Shall we remember the small moments that made our home feel warm?', ['Yes, let’s', 'Those are my favorites'], '🤍', 'Those memories remain close, wherever life takes us.'),
        question('Do you know how often your example guides me?', ['I hope it helps', 'That means a lot'], '🌟', 'I carry your lessons with deep gratitude.'),
        question('May I present this tribute, made with respect and thanks?', ['Please do', 'I’d be honored'], '✨', 'With sincere gratitude, this is for you.'),
      ],
    },
    hi: {
      cute: [
        question('आपने हमेशा बिना कहे इतना कुछ दिया... क्या आज मेरा छोटा-सा धन्यवाद स्वीकार करेंगे?', ['बिल्कुल, बेटा', 'तुम्हारा प्यार ही काफ़ी है'], '🙏', 'आपका आशीर्वाद ही मेरी सबसे बड़ी दौलत है।'),
        question('क्या आज घर की कुछ प्यारी यादें फिर से ताज़ा करें?', ['हाँ, ज़रूर', 'दिल खुश हो जाएगा'], '🌸', 'इस ट्रिब्यूट का हर शब्द दिल से लिखा है।'),
        question('क्या आप जानते हैं कि मेरी हर खुशी की वजह कहीं न कहीं आप हैं?', ['इतना प्यार क्यों?', 'हमेशा खुश रहो'], '✨', 'बस यूँ ही हमेशा साथ बने रहिए।'),
        question('क्या आपके लिए बनाया यह खास तोहफ़ा अब खोलें?', ['हाँ, दिखाओ', 'ज़रूर'], '🤍', 'दिल से समर्पित, सिर्फ़ आपके लिए।'),
      ],
      minimal: [
        question('क्या मैं आपके दिए हर शांत सहारे के लिए दिल से धन्यवाद कहूँ?', ['बिल्कुल', 'यह सुनकर अच्छा लगेगा'], '✨', 'आपकी सीख और स्नेह मेरे साथ हमेशा रहते हैं।'),
        question('क्या घर के उन छोटे पलों को याद करें जिनसे अपनापन बना?', ['हाँ, चलिए', 'वे मेरी प्यारी यादें हैं'], '🤍', 'वे यादें जीवन के हर मोड़ पर साथ चलती हैं।'),
        question('क्या आपको पता है कि आपका उदाहरण आज भी मेरा मार्गदर्शन करता है?', ['मुझे खुशी है', 'यह मेरे लिए बहुत मायने रखता है'], '🌟', 'आपकी सीख के लिए मैं सदा आभारी रहूँगा।'),
        question('क्या मैं सम्मान और कृतज्ञता से बना यह ट्रिब्यूट आपको समर्पित करूँ?', ['ज़रूर', 'मुझे खुशी होगी'], '✨', 'सच्चे आभार के साथ, यह सिर्फ़ आपके लिए।'),
      ],
    },
    'hi-Latn': {
      cute: [
        question('Aapne hamesha bina kuch kahe itna kuch diya... aaj ek chhota sa shukriya qubool karoge?', ['Bilkul beta', 'Tumhara pyar hi kaafi hai'], '🙏', 'Aapka aashirwad hi meri sabse badi daulat hai.'),
        question('Ghar ki sabse pyari yaadein aaj phir se taaza karein?', ['Haan, zaroor', 'Dil khush ho jayega'], '🌸', 'Is tribute ka har shabd dil se likha hai.'),
        question('Kya aap jaante ho ki meri har khushi ki wajah kahin na kahin aap ho?', ['Itna pyar kyun?', 'Hamesha khush raho'], '✨', 'Bas yun hi hamesha saath bane rehna.'),
        question('Aapke liye banaya ye khaas tohfa ab kholein?', ['Haan, dikhao', 'Zaroor'], '🤍', 'Dil se samarpit, sirf aapke liye.'),
      ],
      minimal: [
        question('Aapke diye har shaant sahare ke liye dil se shukriya keh sakta hoon?', ['Bilkul', 'Yeh sunkar achha lagega'], '✨', 'Aapki seekh aur sneh hamesha mere saath rehte hain.'),
        question('Ghar ke un chhote palon ko yaad karein jinhone apnapan diya?', ['Haan, chaliye', 'Woh meri pyari yaadein hain'], '🤍', 'Yeh yaadein zindagi ke har mod par saath chalti hain.'),
        question('Kya aap jaante hain ki aapka misaal aaj bhi raah dikhata hai?', ['Mujhe khushi hai', 'Yeh mere liye maayne rakhta hai'], '🌟', 'Aapki har seekh ke liye main dil se aabhari hoon.'),
        question('Izzat aur aabhar se bana yeh tribute aapko samarpit karoon?', ['Zaroor', 'Mujhe khushi hogi'], '✨', 'Sachche aabhar ke saath, yeh sirf aapke liye.'),
      ],
    },
    es: { cute: [], minimal: [] },
    fr: { cute: [], minimal: [] },
  },
  'Ride-or-Die Best Friend': {
    en: {
      cute: [
        question('Be honest... life gets a little boring without me, doesn’t it?', ['Painfully boring!', 'A little? Completely!'], '😂', 'See? I knew it!'),
        question('Did your most ridiculous memory with us just pop into your head?', ['Yes, I’m laughing!', 'There’s a whole list'], '✨', 'That kind of friendship is the real thing.'),
        question('Do we really need a special day to say thank you?', ['Not at all', 'Good, say it today!'], '🤍', 'Then this monument is for our one-of-a-kind friendship.'),
        question('Enough drama—ready for the actual surprise?', ['Been ready forever!', 'Show me already!'], '🌟', 'Go on, open it and enjoy!'),
      ],
      minimal: [
        question('Which shared adventure still makes you smile without warning?', ['The completely chaotic one', 'There are too many to choose'], '✨', 'Those are the memories that make friendship feel like home.'),
        question('Shall we keep making room for the laughter, even in busy seasons?', ['Always', 'Wouldn’t miss it'], '🤍', 'I’m grateful for every chapter we share.'),
        question('Does a small thank-you ever need a special occasion?', ['Never', 'Today works perfectly'], '🌟', 'Your friendship deserves to be appreciated every day.'),
        question('Ready for one more memory to add to our collection?', ['Absolutely', 'Show me'], '✨', 'Here’s to all the good stories still ahead.'),
      ],
    },
    hi: {
      cute: [
        question('सच बताना... मेरे बिना ज़िंदगी थोड़ी बोरिंग नहीं हो जाती?', ['बहुत ज़्यादा बोरिंग!', 'थोड़ी नहीं, पूरी बोरिंग!'], '😂', 'देखा, मुझे पता था!'),
        question('हमारी सबसे पागल-सी याद अभी दिमाग़ में आई?', ['हाँ, हँसी आ गई!', 'एक नहीं, पूरी लिस्ट है'], '✨', 'यही दोस्ती तो सबसे सच्ची होती है।'),
        question('धन्यवाद कहने के लिए कोई खास दिन चाहिए क्या?', ['नहीं, बिल्कुल नहीं', 'अच्छा, आज कह ही दो!'], '🤍', 'तो यह स्मारक हमारी यारी के नाम।'),
        question('चलो, अब ड्रामा छोड़ो—असली सरप्राइज़ देखने को तैयार?', ['कब से तैयार हूँ!', 'दिखाओ, जल्दी!'], '🌟', 'लो, आगे बढ़ो और मज़े करो!'),
      ],
      minimal: [
        question('हमारी कौन-सी साझा शरारत याद आते ही मुस्कान ले आती है?', ['वह सबसे मज़ेदार वाली', 'चुनने के लिए बहुत सारी हैं'], '✨', 'ऐसी यादें ही दोस्ती को घर जैसा बनाती हैं।'),
        question('व्यस्त दिनों में भी हँसी के लिए थोड़ी जगह रखें?', ['हमेशा', 'यह तो ज़रूरी है'], '🤍', 'हमारी हर साझा कहानी मेरे लिए खास है।'),
        question('क्या छोटा-सा धन्यवाद कहने के लिए खास मौका चाहिए?', ['कभी नहीं', 'आज बिल्कुल सही है'], '🌟', 'तुम्हारी दोस्ती हर दिन सराहे जाने लायक है।'),
        question('हमारी यादों की सूची में एक और पल जोड़ने को तैयार?', ['बिल्कुल', 'दिखाओ'], '✨', 'आने वाली अच्छी कहानियों के नाम।'),
      ],
    },
    'hi-Latn': {
      cute: [
        question('Ekdum sach batana... mere bina life thodi boring nahi hoti?', ['Bahut zyada boring!', 'Thodi si? Poori boring!'], '😂', 'Dekha, maine kaha tha na!'),
        question('Apni sabse pagal wali yaad dimaag mein aayi?', ['Haan, hasi aa gayi!', 'Ek nahi, poori list hai'], '✨', 'Wohi dosti to sabse asli hoti hai.'),
        question('Thank you bolne ke liye koi khaas din chahiye hota hai kya?', ['Nahi bilkul nahi', 'Acha, aaj bol hi de!'], '🤍', 'Phir ye monument sirf tumhari yaari ke naam.'),
        question('Chalo ab dramatics chhodo, asli surprise dekhne ke liye ready?', ['Kabse ready hoon!', 'Dikha bhai jaldi'], '🌟', 'Lo, aage badho aur enjoy karo!'),
      ],
      minimal: [
        question('Humari kaunsi saanjhi shararat yaad aate hi muskaan le aati hai?', ['Woh sabse mazedaar wali', 'Chun-ne ke liye bahut saari hain'], '✨', 'Aisi yaadein hi dosti ko ghar jaisa banati hain.'),
        question('Busy dinon mein bhi hasi ke liye thodi jagah rakhein?', ['Hamesha', 'Yeh toh zaroori hai'], '🤍', 'Humari har saanjhi kahaani mere liye khaas hai.'),
        question('Chhota sa thank you bolne ke liye koi khaas mauka chahiye?', ['Kabhi nahi', 'Aaj bilkul sahi hai'], '🌟', 'Tumhari dosti har din sarahi jaane layak hai.'),
        question('Humari yaadon ki list mein ek aur pal jodne ko ready?', ['Bilkul', 'Dikhao'], '✨', 'Aane wali achhi kahaaniyon ke naam.'),
      ],
    },
    es: { cute: [], minimal: [] },
    fr: { cute: [], minimal: [] },
  },
  'VIP / Mentor': {
    en: {
      cute: [
        question('May I offer a small expression of gratitude for your guidance?', ['Of course', 'Certainly, let’s see'], '✨', 'Your time and guidance mean a great deal to me.'),
        question('Shall we remember one lesson from you that still guides my path?', ['Yes, certainly', 'I’m glad you remember'], '🌟', 'A true mentor’s lessons stay with us.'),
        question('This tribute was created with sincerity and respect.', ['Thank you', 'Let’s continue'], '🤍', 'A special message for you is just ahead.'),
        question('May I present this monument in your honor?', ['Yes, please do', 'Go ahead'], '✨', 'Respectfully and gratefully, this is for you.'),
      ],
      minimal: [
        question('May I express my sincere appreciation for your guidance?', ['Certainly', 'I would be pleased'], '✨', 'Your mentorship continues to mean a great deal.'),
        question('Would you revisit a lesson that has stayed with me over time?', ['Of course', 'I’m glad it stayed with you'], '🌟', 'Wise guidance leaves a lasting mark.'),
        question('This tribute is offered with genuine respect and gratitude.', ['Thank you', 'Please continue'], '🤍', 'A considered message, prepared especially for you.'),
        question('May I present this monument in recognition of your influence?', ['Please do', 'I would be honored'], '✨', 'With lasting respect, this is dedicated to you.'),
      ],
    },
    hi: {
      cute: [
        question('क्या आपके मार्गदर्शन के लिए छोटा-सा आभार व्यक्त करूँ?', ['बिल्कुल', 'ज़रूर, देखते हैं'], '✨', 'आपका समय मेरे लिए बहुत मायने रखता है।'),
        question('आपकी वह सीख याद करें जो आज भी राह दिखाती है?', ['हाँ, अवश्य', 'यह पढ़कर अच्छा लगा'], '🌟', 'सच्चे मार्गदर्शक हमेशा याद रहते हैं।'),
        question('यह ट्रिब्यूट पूरी ईमानदारी और सम्मान से बनाया गया है।', ['धन्यवाद', 'आगे बढ़ते हैं'], '🤍', 'आपके लिए एक खास संदेश आगे है।'),
        question('क्या आपके नाम का यह स्मारक प्रस्तुत करूँ?', ['हाँ, प्रस्तुत कीजिए', 'खोलिए'], '✨', 'सम्मान और कृतज्ञता सहित समर्पित।'),
      ],
      minimal: [
        question('क्या आपके मार्गदर्शन के लिए हृदय से आभार व्यक्त करूँ?', ['अवश्य', 'मुझे प्रसन्नता होगी'], '✨', 'आपकी सीख आज भी मेरे लिए बहुत मूल्यवान है।'),
        question('क्या उस सीख को याद करें जो समय के साथ भी साथ रही?', ['ज़रूर', 'यह जानकर अच्छा लगा'], '🌟', 'सच्चा मार्गदर्शन जीवन भर राह दिखाता है।'),
        question('यह संदेश आपके प्रति सच्चे सम्मान और कृतज्ञता से लिखा गया है।', ['धन्यवाद', 'कृपया आगे कहें'], '🤍', 'यह सोच-समझकर आपके लिए तैयार किया गया है।'),
        question('क्या आपके योगदान के सम्मान में यह स्मारक प्रस्तुत करूँ?', ['ज़रूर', 'मुझे सम्मानित महसूस होगा'], '✨', 'स्थायी सम्मान के साथ, यह आपके नाम।'),
      ],
    },
    'hi-Latn': {
      cute: [
        question('Aapke maargdarshan ke liye ek chhota sa aabhar prakat kar sakta hoon?', ['Bilkul', 'Zaroor, dekhte hain'], '✨', 'Aapka samay mere liye bahut maayne rakhta hai.'),
        question('Aapki ek seekh jo aaj bhi raah dikhati hai — aaj usse yaad kar lein?', ['Haan, avashya', 'Yeh padh kar achha laga'], '🌟', 'Sache mentor hamesha yaad reh jaate hain.'),
        question('Yeh tribute poori imandaari aur sammaan ke saath banaya gaya hai.', ['Shukriya', 'Aage badhte hain'], '🤍', 'Aapke liye ek khaas sandesh aage hai.'),
        question('Ab aapke naam ka yeh monument pesh karein?', ['Haan, pesh karein', 'Kholiye'], '✨', 'Sammaan sahit samarpit.'),
      ],
      minimal: [
        question('Aapke maargdarshan ke liye dil se aabhar vyakt kar sakta hoon?', ['Avashya', 'Mujhe khushi hogi'], '✨', 'Aapki seekh aaj bhi mere liye bahut maayne rakhti hai.'),
        question('Us seekh ko yaad karein jo waqt ke saath bhi saath rahi?', ['Zaroor', 'Yeh sunkar achha laga'], '🌟', 'Sachcha maargdarshan hamesha raah dikhata hai.'),
        question('Yeh sandesh aapke prati sachche sammaan aur aabhar ke saath likha hai.', ['Shukriya', 'Kripya aage kahiye'], '🤍', 'Yeh khaas taur par aapke liye taiyaar kiya gaya hai.'),
        question('Kya aapke yogdaan ke sammaan mein yeh monument pesh karoon?', ['Zaroor', 'Mujhe sammaanit mehsoos hoga'], '✨', 'Sthaayi sammaan ke saath, yeh aapke naam.'),
      ],
    },
    es: { cute: [], minimal: [] },
    fr: { cute: [], minimal: [] },
  },
};

export function getPreRevealQuestions(relationship, locale, style) {
  return PRE_REVEAL_GAMES[relationship]?.[locale]?.[style] ?? [];
}
