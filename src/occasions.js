export const RELATIONSHIPS = [
  'Lover / Soulmate',
  'Crush (Bold Confession)',
  'Family / Parents',
  'Ride-or-Die Best Friend',
  'VIP / Mentor',
];

export const OCCASIONS = [
  {
    id: 'christmas',
    label: 'Christmas',
    greeting: 'Merry Christmas',
    messages: null, // Christmas ke messages App.jsx ke POETIC_TRIBUTES mein hain
  },
  {
    id: 'birthday',
    label: 'Birthday',
    greeting: 'Happy Birthday',
    messages: {
      'Lover / Soulmate': [
        'Another year of you, and I still feel the same wonder I felt the first day I met you. I wanted this to stay with you longer than a cake or a candle.',
        'You make growing older feel like a gift, because I get to grow beside you. Happy birthday to the one I would choose again in every lifetime.',
      ],
      'Crush (Bold Confession)': [
        'I have wanted to say this for a while, and your birthday felt like the right day to finally be brave. You deserve everything good this year, and I hope I get to be part of some of it.',
        'I hope this year brings you the same joy you bring to everyone around you. Someday I would love to celebrate with you in person.',
      ],
      'Family / Parents': [
        'Every birthday reminds me of the years you spent making sure I had everything I needed. Thank you for the love you gave before I even knew how to thank you.',
        'May your days ahead be as peaceful and warm as the home you built for all of us. Happy birthday.',
      ],
      'Ride-or-Die Best Friend': [
        'Another year older, same chaos, same loyalty, and I would not have it any other way. Happy birthday to the one who never lets me face a bad day alone.',
        'Thank you for every late night, every ridiculous plan, and every time you showed up. Here is to a year that matches how amazing you are, legend.',
      ],
      'VIP / Mentor': [
        'On your birthday, I want to recognize the lasting impact you have had on my path. Your guidance has shaped more than you know.',
        'Wishing you health, clarity, and a year of meaningful milestones. Happy birthday, with deepest respect.',
      ],
    },
  },
  {
    id: 'anniversary',
    label: 'Anniversary',
    greeting: 'Happy Anniversary',
    messages: {
      'Lover / Soulmate': [
        'Years ago we chose each other, and every year since has proven it was the right choice. Thank you for building a life with me that feels like home.',
        'Happy anniversary to my favorite person. Every day with you is a quiet promise I am grateful to keep.',
      ],
      'Crush (Bold Confession)': [
        'The day we met changed my world in a way I still think about every day. I wanted to mark it, and to tell you that you are part of my story.',
        'I wanted to mark the day we met, because it was the day my world got a little brighter. Thank you for being part of it, even in the small moments.',
      ],
      'Family / Parents': [
        'Your years together have shown me what patience, respect, and devotion look like. You are my example of lasting love.',
        'Thank you for a home built on strength and care. I am proud to be part of your story. Happy anniversary.',
      ],
      'Ride-or-Die Best Friend': [
        'Years of friendship and we are still going strong. Happy friendship anniversary to the person who never stopped believing in me.',
        'Here is to another year of us, of inside jokes and honest talks. You are the best thing I kept from every chapter of my life.',
      ],
      'VIP / Mentor': [
        'On this anniversary of our professional bond, I want to thank you for your trust and guidance. It has shaped how I work and who I become.',
        'Thank you for your patience, your wisdom, and the standard you set for everyone around you. Happy anniversary of our journey together.',
      ],
    },
  },
  {
    id: 'diwali',
    label: 'Diwali',
    greeting: 'Happy Diwali',
    messages: {
      'Lover / Soulmate': [
        'May the light of this Diwali fill your heart the way you fill mine every day. You are the light that makes every home feel warm.',
        'Happy Diwali, my love. I hope this festival brings you peace, prosperity, and a little of the magic you have always brought into my life.',
      ],
      'Crush (Bold Confession)': [
        'Diwali lamps are lit everywhere, and the brightest light I see tonight is the thought of you. I hope your festival is as bright as your smile.',
        'I wanted you to know you are on my mind tonight. I hope your celebration brings you everything you wish for.',
      ],
      'Family / Parents': [
        'On this Diwali, thank you for being the lamp that guided our family through every dark season. Your love is the light we always return to.',
        'May your home be filled with sweets, laughter, and the blessings you have so selflessly given to everyone. Happy Diwali.',
      ],
      'Ride-or-Die Best Friend': [
        'Diwali is about lights, and you are the one who lights up my worst days. Happy Diwali to my ride-or-die, the one who never lets the lamps go out.',
        'Let us celebrate loud, eat too many sweets, and remember how lucky I am to have you. Happy Diwali, legend.',
      ],
      'VIP / Mentor': [
        'On this Diwali, I wish you prosperity in every sense of the word. Your wisdom and integrity have been a light for many, including me.',
        'Wishing you a Diwali filled with peace, success, and the warm light of those who respect you deeply.',
      ],
    },
  },
  {
    id: 'sorry',
    label: 'Sorry',
    greeting: 'I Am Truly Sorry',
    messages: {
      'Lover / Soulmate': [
        'I know I hurt you, and I am sorry. You deserve honesty, care, and better from me than what I gave you. I am here, and I want to make it right.',
        'I am not asking you to forget. I am asking for a chance to show you, every day, that you are safe and loved with me.',
      ],
      'Crush (Bold Confession)': [
        'I was not honest with you, and that is on me. I should have told you how I felt sooner and with more respect. I am sorry.',
        'I am sorry for the awkwardness and for not being clearer. I still care, and I wanted you to know that without any pressure.',
      ],
      'Family / Parents': [
        'I am sorry for the words and the silence that hurt you. You have given me so much, and I wish I had shown more patience and gratitude. I love you.',
        'Please forgive me for the moments I was careless with your heart. You are my home and my greatest respect.',
      ],
      'Ride-or-Die Best Friend': [
        'I messed up, and I know it. You never let me down, and I let you down. I value our friendship more than my ego, and I am sorry.',
        'I owe you a real apology. You stood by me through everything, and I want to be the friend you deserve.',
      ],
      'VIP / Mentor': [
        'I want to sincerely apologize for an error on my part. Your trust is important to me, and I am committed to making this right.',
        'I respect your time and your judgment, and I am sorry for the disappointment. Thank you for your patience.',
      ],
    },
  },
  {
    id: 'miss_you',
    label: 'Miss You',
    greeting: 'I Miss You',
    messages: {
      'Lover / Soulmate': [
        'I miss you in the quiet moments, in every song that reminds me of us, and in every empty chair across the table. Come home to me soon.',
        'Missing you feels like missing a part of myself. Every day apart makes me more certain that you are my home.',
      ],
      'Crush (Bold Confession)': [
        'I have been thinking about you more than I should admit. I miss the way you make ordinary moments feel special.',
        'I miss you, and I wanted you to know that without any hidden agenda. If you miss me a little too, I would love to hear from you.',
      ],
      'Family / Parents': [
        'I miss our conversations, our family dinners, and the comfort of your presence. Distance cannot dim how much you mean to me.',
        'Thinking of you and missing you every day. Please take care of yourself, and know that you are always in my heart.',
      ],
      'Ride-or-Die Best Friend': [
        'I miss our late-night talks and the way you always make me laugh. Life feels quieter without you in it.',
        'Missing my favorite person. Let us plan a meetup soon, because you owe me a hundred stories and a few tea breaks.',
      ],
      'VIP / Mentor': [
        'I have been reflecting on the lessons you shared, and I miss our conversations. Your guidance is greatly missed.',
        'I miss our discussions and the clarity you bring. Wishing you well until we meet again.',
      ],
    },
  },
  {
    id: 'new_year',
    label: 'New Year',
    greeting: 'Happy New Year',
    messages: {
      'Lover / Soulmate': [
        'As this year closes, I am grateful for every moment we shared. Next year, I want to build even more memories with you.',
        'Happy New Year, my love. May the year ahead hold all the warmth, courage, and joy that you have given me.',
      ],
      'Crush (Bold Confession)': [
        'A new year is a good time to be brave. I hoped you would be part of my plans for the year ahead, and I wanted to say it clearly.',
        'Here is to new beginnings, and maybe something new between us. No pressure, just honesty. Happy New Year.',
      ],
      'Family / Parents': [
        'Thank you for another year of love, patience, and guidance. As we step into the new year, I pray for your health, peace, and happiness.',
        'Happy New Year to the people who taught me everything. May this year bring you the rest and joy you deserve.',
      ],
      'Ride-or-Die Best Friend': [
        'Another year, another round of chaos, and I am already excited for what comes next. Happy New Year to my forever partner in crime.',
        'New year, same loyalty. Here is to more adventures, more laughs, and more of you in my life.',
      ],
      'VIP / Mentor': [
        'As a new year begins, I want to thank you for your leadership and generosity. May this year bring you milestones worthy of your vision.',
        'Happy New Year. Wishing you clarity, strength, and remarkable achievements in the year ahead.',
      ],
    },
  },
];

export function getOccasion(id) {
  return OCCASIONS.find((o) => o.id === id) || OCCASIONS[0];
}

// Christmas ke liye null return karta hai, taaki App.jsx ka purana POETIC_TRIBUTES use ho
// Christmas ke Hinglish aur Hindi messages (har relationship ke 2 messages)
const CHRISTMAS_LOCALIZED = {
  'hi-Latn': {
    'Lover / Soulmate': [
      'Is Christmas mujhe ek aisi yaad chahiye thi jo kabhi purani na ho. Tumhare saath har sham ek kahani lagti hai, aur tum meri sabse khoobsurat kahani ho.',
      'Har December ki roshni mujhe tumhari yaad dilati hai. Ye monument mera wada hai: jahan bhi waqt hume le jaye, mera dil sirf tumhara rahega.',
    ],
    'Crush (Bold Confession)': [
      'Main ab aur chhupa nahi sakta ki tum mere liye kitni khaas ho. Is Christmas maine tumhare liye ek aisi yaad banayi hai jo sirf tumhari hai.',
      'Ek simple wish mere liye kaafi nahi thi. Ye meri himmat hai: tum mere sochne ka sabse pasandida hissa ho, aur main chahta hoon tum ye jaan lo.',
    ],
    'Family / Parents': [
      'Aapne jo sabr, pyaar aur mazboothi di hai, uska shukriya kaise ada karun. Ye Christmas monument aapke liye, izzat aur pyaar ke saath.',
      'Mere har sapne ki zameen aapne hi tayyar ki hai. Meri zindagi ki sabse badi daulat aap hain. Merry Christmas.',
    ],
    'Ride-or-Die Best Friend': [
      'Mushkil waqt ho ya jeet ki raat, tum hamesha mere saath khade rahe. Merry Christmas us dost ko jiski vafadari sone se bhi keemti hai.',
      'Dosti ka ye monument tumhare naam. Agle kai saal bhi aise hi saath rehna, tum legend ho.',
    ],
    'VIP / Mentor': [
      'Aapki soch aur imaandari ne mujhe bahut kuch sikhaya hai. Merry Christmas, ye monument aapke maargdarshan ke liye mera sammaan hai.',
      'Aapke saath bitaye pal aur aapki salaah mere liye anmol hain. Is saal ki badhai aur aage ki kamyabi ke liye shubhkamnayein.',
    ],
  },
  hi: {
    'Lover / Soulmate': [
      'इस क्रिसमस मैं तुम्हारे लिए एक ऐसी याद बनाना चाहता था जो कभी पुरानी न हो। तुम्हारे साथ हर शाम एक कहानी लगती है, और तुम मेरी सबसे खूबसूरत कहानी हो।',
      'हर दिसंबर की रोशनी मुझे तुम्हारी याद दिलाती है। ये स्मारक मेरा वादा है: जहाँ भी वक़्त हमें ले जाए, मेरा दिल सिर्फ़ तुम्हारा रहेगा।',
    ],
    'Crush (Bold Confession)': [
      'अब मैं और नहीं छिपा सकता कि तुम मेरे लिए कितनी खास हो। इस क्रिसमस मैंने तुम्हारे लिए एक ऐसी याद बनाई है जो सिर्फ़ तुम्हारी है।',
      'एक साधारण सी शुभकामना मेरे लिए काफ़ी नहीं थी। ये मेरी हिम्मत है: तुम मेरे सबसे पसंदीदा ख़यालों में हो, और मैं चाहता हूँ कि तुम ये जान लो।',
    ],
    'Family / Parents': [
      'आपने जो सब्र, प्यार और मज़बूती दी है, उसका शुक्रिया कैसे अदा करूँ। ये क्रिसमस स्मारक आपके लिए, इज़्ज़त और प्यार के साथ।',
      'मेरे हर सपने की ज़मीन आपने ही तैयार की है। मेरी ज़िंदगी की सबसे बड़ी दौलत आप हैं। क्रिसमस की ढेरों शुभकामनाएँ।',
    ],
    'Ride-or-Die Best Friend': [
      'मुश्किल वक़्त हो या जीत की रात, तुम हमेशा मेरे साथ खड़े रहे। क्रिसमस की शुभकामनाएँ उस दोस्त को जिसकी वफ़ादारी सोने से भी कीमती है।',
      'दोस्ती का ये स्मारक तुम्हारे नाम। आने वाले कई सालों तक ऐसे ही साथ रहना।',
    ],
    'VIP / Mentor': [
      'आपकी सोच और ईमानदारी ने मुझे बहुत कुछ सिखाया है। क्रिसमस की बधाई, ये स्मारक आपके मार्गदर्शन के लिए मेरा सम्मान है।',
      'आपके साथ बिताए पल और आपकी सलाह मेरे लिए अनमोल हैं। इस साल की बधाई और आगे की कामयाबी के लिए शुभकामनाएँ।',
    ],
  },
};

export function getTributeMessages(occasionId, relationship, locale = 'en') {
  if (occasionId === 'christmas') {
    // Christmas ke liye null ka matlab App.jsx ke English POETIC_TRIBUTES use honge
    const loc = CHRISTMAS_LOCALIZED[locale];
    return (loc && loc[relationship]) || null;
  }
  const otherLoc = OTHER_LOCALIZED[locale];
  if (otherLoc && otherLoc[occasionId] && otherLoc[occasionId][relationship]) {
    return otherLoc[occasionId][relationship];
  }
  const occ = getOccasion(occasionId);
  return (occ.messages && occ.messages[relationship]) || null;
}

const OTHER_LOCALIZED = {
  'hi-Latn': {
    birthday: {
      'Lover / Soulmate': [
        'Ek aur saal, aur tumhare liye wahi pehli si khushi. Ye monument tumhare saath ek yaad ban kar rahe.',
        'Tumhare saath har saal ek tohfa hai. Janmdin mubarak, mere pyaar.',
      ],
      'Crush (Bold Confession)': [
        'Is janmdin par himmat karke ek baat kehna chahta tha: tum bahut khaas ho. Tumhara din bahut accha ho.',
        'Umeed hai ye saal tumhe wo sab dega jo tum chahte ho. Kabhi saath mein celebrate karne ka mauka mile.',
      ],
      'Family / Parents': [
        'Aapne mere liye jo kuch kiya, uska shukriya. Janmdin mubarak.',
        'Aapka ghar hamesha sukoon se bhara rahe. Janmdin mubarak.',
      ],
      'Ride-or-Die Best Friend': [
        'Ek aur saal, wahi chaos aur wahi loyalty. Janmdin mubarak, legend.',
        'Har bure din mein tum saath the. Ye saal tumhare jaisa hi shaandaar ho.',
      ],
      'VIP / Mentor': [
        'Aapka margdarshan mere liye bahut keemti raha hai. Janmdin ki hardik shubhkamnayein.',
        'Aapki sehat, spashtata aur kamyabi ki shubhkamnayein. Sammaan ke saath.',
      ],
    },
    anniversary: {
      'Lover / Soulmate': [
        'Saal dar saal humne ek doosre ko chuna, aur har saal ye faisla sahi laga. Ghar banane ke liye shukriya.',
        'Mere sabse pyaare insaan, har din tumhare saath ek khoobsurat wada hai. Saalgirah mubarak.',
      ],
      'Crush (Bold Confession)': [
        'Jis din humari mulakat hui, uske baad meri duniya thodi roshan ho gayi. Us din ko yaad karte hue ye likha hai.',
        'Chhoti chhoti baaton mein bhi tum meri kahani ka hissa ho. Shukriya.',
      ],
      'Family / Parents': [
        'Aap dono ko saath dekh kar sikha ki pyaar aur izzat kya hoti hai. Saalgirah mubarak.',
        'Aapke ghar ki neev mazboot hai, aur main us par garv karta hoon.',
      ],
      'Ride-or-Die Best Friend': [
        'Saalon ki dosti aur ab bhi wahi josh. Dosti ki saalgirah mubarak.',
        'Har chapter mein tum mere saath the. Aage bhi aise hi.',
      ],
      'VIP / Mentor': [
        'Humari professional saajhedaari ki saalgirah par, aapke bharose aur margdarshan ke liye shukriya.',
        'Aapka dhairya aur soch hamesha mere liye misaal rahe hain. Shubhkamnayein.',
      ],
    },
    diwali: {
      'Lover / Soulmate': [
        'Is Diwali ki roshni tumhare dil ko bhi utni hi roshan kare jitna tum mera din karte ho.',
        'Shubh Diwali, mere pyaar. Ye tyohar tumhe shanti aur khushi de.',
      ],
      'Crush (Bold Confession)': [
        'Aaj raat har taraf diye jal rahe hain, aur sabse roshan khayal tumhara hai. Tumhara tyohar bhi itna hi roshan ho.',
        'Socha tumhe batana zaroori hai ki aaj raat tum mere khayalon mein ho.',
      ],
      'Family / Parents': [
        'Is Diwali, aap wo diya hain jo hamesha raah dikhata hai. Aapka pyaar hi humara ghar hai.',
        'Aapka ghar mithai, hansi aur aashirwad se bhara rahe. Shubh Diwali.',
      ],
      'Ride-or-Die Best Friend': [
        'Diwali roshni ka tyohar hai, aur tum mere bure dinon ki roshni ho. Shubh Diwali, legend.',
        'Dhamaal karenge, mithai bhi zyada khayenge. Shubh Diwali!',
      ],
      'VIP / Mentor': [
        'Is Diwali, aapke liye samriddhi aur shanti ki kamna karta hoon. Aapki imaandari bahuton ke liye roshni hai.',
        'Shubh Diwali. Aapke sammaan mein ye monument banaya hai.',
      ],
    },
    sorry: {
      'Lover / Soulmate': [
        'Maine tumhe dukh diya, aur uske liye main maafi maangta hoon. Tum sacchai aur pyaar ke haqdaar ho.',
        'Main bhool jaane ko nahi keh raha. Bas ek mauka chahiye, roz tumhe ye dikhane ka ki tum mere saath surakshit ho.',
      ],
      'Crush (Bold Confession)': [
        'Main sach chhupa raha tha, aur ye meri galti thi. Mujhe pehle aur izzat se kehna chahiye tha. Maafi.',
        'Jo ajeebgi hui uske liye maafi. Mujhe ab bhi tumhari fikar hai, bina kisi dabaav ke.',
      ],
      'Family / Parents': [
        'Mere shabdon aur khamoshi ne aapko dukh diya. Mujhe aur sabr aur shukriya dikhana chahiye tha. Main aapse pyaar karta hoon.',
        'Aap mera ghar ho. Meri laparwahi ke liye maafi.',
      ],
      'Ride-or-Die Best Friend': [
        'Maine galti ki, aur uska ehsaas hai. Tumne mujhe kabhi nahi chhoda, aur main tumhe dukh de baitha. Sorry yaar.',
        'Tum jaise dost ke layak banne ki koshish karunga. Sach mein sorry.',
      ],
      'VIP / Mentor': [
        'Apni ek galti ke liye main dil se maafi chahta hoon. Aapka bharosa mere liye bahut zaroori hai.',
        'Aapke samay aur faisle ka sammaan karta hoon. Nirasha ke liye maafi, aur aapke dhairya ke liye shukriya.',
      ],
    },
    miss_you: {
      'Lover / Soulmate': [
        'Main tumhe khamoshi ke pal mein, un gaanon mein jo hume yaad dilate hain, aur har khaali kursi mein miss karta hoon. Jaldi ghar aao.',
        'Tumse door hona apna ek hissa kho dene jaisa hai. Tum mera ghar ho.',
      ],
      'Crush (Bold Confession)': [
        'Tumhare baare mein utna sochta hoon jitna shayad mujhe maanna chahiye. Tumhari yaad aati hai.',
        'Miss kar raha hoon, bina kisi aur irade ke. Agar tum bhi kabhi yaad karo to bata dena.',
      ],
      'Family / Parents': [
        'Aapki baatein, parivaar ke khaane aur aapki maujoodgi bahut yaad aati hai. Doori aapki ahmiyat kam nahi kar sakti.',
        'Roz aapko yaad karta hoon. Apna khayal rakhein, aap hamesha mere dil mein ho.',
      ],
      'Ride-or-Die Best Friend': [
        'Raat ki lambi baatein aur tumhari hansi bahut miss kar raha hoon. Tumhare bina zindagi thodi khaali lagti hai.',
        'Mere favorite insaan, jaldi milne ka plan banao. Tumhari sau baaton ka hisaab baaki hai.',
      ],
      'VIP / Mentor': [
        'Aapke sikhaye sabak aur hamari baatein yaad aati hain. Aapka margdarshan bahut yaad aata hai.',
        'Aapki spashtata ki kami mehsoos hoti hai. Jab tak phir milte hain, shubhkamnayein.',
      ],
    },
    new_year: {
      'Lover / Soulmate': [
        'Ye saal khatam hote hue main har us pal ke liye shukrguzaar hoon jo humne saath bitaya. Agle saal aur yaadein banani hain.',
        'Naye saal ki shubhkamnayein, mere pyaar. Is saal ki garmahat aur khushi tumhare saath rahe.',
      ],
      'Crush (Bold Confession)': [
        'Naya saal himmat ka hota hai. Chahta tha ki tum mere plans mein ho, aur ye saaf kehna chahta tha.',
        'Nayi shuruat ke liye shubhkamnayein, aur shayad humare beech kuch naya. Koi dabaav nahi, bas sachchai.',
      ],
      'Family / Parents': [
        'Pyaar, sabr aur margdarshan ke ek aur saal ke liye shukriya. Naye saal mein aapki sehat aur khushi ki dua karta hoon.',
        'Naye saal ki shubhkamnayein un logon ko jinhone mujhe sab kuch sikhaya. Aapko aaram aur khushi mile.',
      ],
      'Ride-or-Die Best Friend': [
        'Ek aur saal, ek aur round hungame ka. Naye saal ki shubhkamnayein mere partner in crime ko.',
        'Naya saal, wahi vafadari. Aur naye adventures, aur hansi, aur tum.',
      ],
      'VIP / Mentor': [
        'Naye saal ki shuruaat par, aapke netritva aur udaarta ke liye shukriya. Ye saal aapki soch ke layak uplabdhiyan laaye.',
        'Naye saal ki shubhkamnayein. Aapko spashtata, mazboot irada aur shaandaar kamyabi mile.',
      ],
    },
  },
  hi: {
    birthday: {
      'Lover / Soulmate': [
        'एक और साल, और तुम्हारे लिए वही पहले दिन वाली खुशी। ये स्मारक तुम्हारे साथ एक याद बनकर रहे।',
        'तुम्हारे साथ हर साल एक तोहफ़ा है। जन्मदिन मुबारक, मेरे प्यार।',
      ],
      'Crush (Bold Confession)': [
        'इस जन्मदिन पर हिम्मत करके एक बात कहना चाहता था: तुम बहुत खास हो। तुम्हारा दिन बहुत अच्छा हो।',
        'उम्मीद है ये साल तुम्हें वो सब दे जो तुम चाहते हो। कभी साथ मिलकर जश्न मनाने का मौका मिले।',
      ],
      'Family / Parents': [
        'आपने मेरे लिए जो किया, उसका शुक्रिया। जन्मदिन मुबारक।',
        'आपका घर हमेशा सुकून से भरा रहे। जन्मदिन मुबारक।',
      ],
      'Ride-or-Die Best Friend': [
        'एक और साल, वही हंगामा और वही वफ़ादारी। जन्मदिन मुबारक, लीजेंड।',
        'हर बुरे दिन में तुम साथ थे। ये साल तुम्हारी तरह ही शानदार हो।',
      ],
      'VIP / Mentor': [
        'आपका मार्गदर्शन मेरे लिए बहुत कीमती रहा है। जन्मदिन की हार्दिक शुभकामनाएँ।',
        'आपकी सेहत, स्पष्टता और कामयाबी की शुभकामनाएँ। सम्मान के साथ।',
      ],
    },
    anniversary: {
      'Lover / Soulmate': [
        'साल दर साल हमने एक-दूसरे को चुना, और हर साल ये फ़ैसला सही लगा। घर बनाने के लिए शुक्रिया।',
        'मेरे सबसे प्यारे इंसान, हर दिन तुम्हारे साथ एक खूबसूरत वादा है। सालगिरह मुबारक।',
      ],
      'Crush (Bold Confession)': [
        'जिस दिन हमारी मुलाकात हुई, उसके बाद मेरी दुनिया थोड़ी रोशन हो गई। उस दिन को याद करते हुए ये लिखा है।',
        'छोटी-छोटी बातों में भी तुम मेरी कहानी का हिस्सा हो। शुक्रिया।',
      ],
      'Family / Parents': [
        'आप दोनों को साथ देखकर सीखा कि प्यार और इज़्ज़त क्या होती है। सालगिरह मुबारक।',
        'आपके घर की नींव मज़बूत है, और मुझे इस पर गर्व है।',
      ],
      'Ride-or-Die Best Friend': [
        'सालों की दोस्ती और अब भी वही जोश। दोस्ती की सालगिरह मुबारक।',
        'हर चैप्टर में तुम मेरे साथ थे। आगे भी ऐसे ही।',
      ],
      'VIP / Mentor': [
        'हमारी पेशेवर साझेदारी की सालगिरह पर, आपके भरोसे और मार्गदर्शन के लिए शुक्रिया।',
        'आपका धैर्य और सोच मेरे लिए हमेशा मिसाल रहे हैं। शुभकामनाएँ।',
      ],
    },
    diwali: {
      'Lover / Soulmate': [
        'इस दिवाली की रोशनी तुम्हारे दिल को भी उतना ही रोशन करे जितना तुम मेरा दिन करते हो।',
        'शुभ दिवाली, मेरे प्यार। ये त्योहार तुम्हें शांति और खुशी दे।',
      ],
      'Crush (Bold Confession)': [
        'आज रात हर तरफ़ दिए जल रहे हैं, और सबसे रोशन ख़याल तुम्हारा है। तुम्हारा त्योहार भी उतना ही रोशन हो।',
        'सोचा तुम्हें बताना ज़रूरी है कि आज रात तुम मेरे ख़यालों में हो।',
      ],
      'Family / Parents': [
        'इस दिवाली, आप वो दीया हैं जो हमेशा रास्ता दिखाता है। आपका प्यार ही हमारा घर है।',
        'आपका घर मिठाई, हँसी और आशीर्वाद से भरा रहे। शुभ दिवाली।',
      ],
      'Ride-or-Die Best Friend': [
        'दिवाली रोशनी का त्योहार है, और तुम मेरे बुरे दिनों की रोशनी हो। शुभ दिवाली, लीजेंड।',
        'धूम मचाएँगे, मिठाई भी ज़्यादा खाएँगे। शुभ दिवाली!',
      ],
      'VIP / Mentor': [
        'इस दिवाली, आपके लिए समृद्धि और शांति की कामना करता हूँ। आपकी ईमानदारी कई लोगों के लिए रोशनी है।',
        'शुभ दिवाली। आपके सम्मान में ये स्मारक बनाया है।',
      ],
    },
    sorry: {
      'Lover / Soulmate': [
        'मैंने तुम्हें दुख दिया, और उसके लिए माफ़ी माँगता हूँ। तुम सच्चाई और प्यार के हक़दार हो।',
        'मैं भूल जाने को नहीं कह रहा। बस एक मौका चाहिए, रोज़ तुम्हें ये दिखाने का कि तुम मेरे साथ सुरक्षित हो।',
      ],
      'Crush (Bold Confession)': [
        'मैं सच छुपा रहा था, और ये मेरी गलती थी। मुझे पहले और इज़्ज़त से कहना चाहिए था। माफ़ी।',
        'जो अजीबगी हुई उसके लिए माफ़ी। मुझे अब भी तुम्हारी फ़िक्र है, बिना किसी दबाव के।',
      ],
      'Family / Parents': [
        'मेरे शब्दों और खामोशी ने आपको दुख दिया। मुझे और सब्र और शुक्रगुज़ारी दिखानी चाहिए थी। मैं आपसे प्यार करता हूँ।',
        'आप मेरा घर हैं। मेरी लापरवाही के लिए माफ़ी।',
      ],
      'Ride-or-Die Best Friend': [
        'मुझसे गलती हुई, और इसका एहसास है। तुमने मुझे कभी नहीं छोड़ा, और मैंने तुम्हें दुख दे दिया। सॉरी यार।',
        'तुम जैसे दोस्त के लायक बनने की कोशिश करूँगा। सच में सॉरी।',
      ],
      'VIP / Mentor': [
        'अपनी एक गलती के लिए मैं दिल से माफ़ी चाहता हूँ। आपका भरोसा मेरे लिए बहुत ज़रूरी है।',
        'आपके समय और फ़ैसले का सम्मान करता हूँ। निराशा के लिए माफ़ी, और आपके धैर्य के लिए शुक्रिया।',
      ],
    },
    miss_you: {
      'Lover / Soulmate': [
        'खामोशी के पलों में, उन गानों में जो हमें याद दिलाते हैं, और हर खाली कुर्सी में मैं तुम्हें मिस करता हूँ। जल्दी घर आओ।',
        'तुमसे दूर होना अपना एक हिस्सा खोने जैसा है। तुम मेरा घर हो।',
      ],
      'Crush (Bold Confession)': [
        'तुम्हारे बारे में उतना सोचता हूँ जितना शायद मुझे मानना चाहिए। तुम्हारी याद आती है।',
        'मिस कर रहा हूँ, बिना किसी और इरादे के। अगर तुम भी कभी याद करो तो बता देना।',
      ],
      'Family / Parents': [
        'आपकी बातें, परिवार का खाना और आपकी मौजूदगी बहुत याद आती है। दूरी आपकी अहमियत कम नहीं कर सकती।',
        'रोज़ आपको याद करता हूँ। अपना ख़याल रखें, आप हमेशा मेरे दिल में हो।',
      ],
      'Ride-or-Die Best Friend': [
        'रात की लंबी बातें और तुम्हारी हँसी बहुत मिस कर रहा हूँ। तुम्हारे बिना ज़िंदगी थोड़ी खाली लगती है।',
        'मेरे फ़ेवरेट इंसान, जल्दी मिलने का प्लान बनाओ। तुम्हारी सौ बातों का हिसाब बाकी है।',
      ],
      'VIP / Mentor': [
        'आपकी सिखाई बातें और हमारी चर्चाएँ याद आती हैं। आपका मार्गदर्शन बहुत याद आता है।',
        'आपकी स्पष्टता की कमी महसूस होती है। जब तक फिर मिलें, शुभकामनाएँ।',
      ],
    },
    new_year: {
      'Lover / Soulmate': [
        'ये साल खत्म होते हुए, हर उस पल के लिए शुक्रगुज़ार हूँ जो हमने साथ बिताया। अगले साल और यादें बनानी हैं।',
        'नए साल की शुभकामनाएँ, मेरे प्यार। इस साल की गर्माहट और खुशी तुम्हारे साथ रहे।',
      ],
      'Crush (Bold Confession)': [
        'नया साल हिम्मत का होता है। चाहता था कि तुम मेरे प्लान्स में हो, और ये साफ़ कहना चाहता था।',
        'नई शुरुआत के लिए शुभकामनाएँ, और शायद हमारे बीच कुछ नया। कोई दबाव नहीं, बस सच्चाई।',
      ],
      'Family / Parents': [
        'प्यार, सब्र और मार्गदर्शन के एक और साल के लिए शुक्रिया। नए साल में आपकी सेहत और खुशी की दुआ करता हूँ।',
        'नए साल की शुभकामनाएँ उन लोगों को जिन्होंने मुझे सब कुछ सिखाया। आपको आराम और खुशी मिले।',
      ],
      'Ride-or-Die Best Friend': [
        'एक और साल, एक और दौर हंगामे का। नए साल की शुभकामनाएँ मेरे पार्टनर इन क्राइम को।',
        'नया साल, वही वफ़ादारी। और नए एडवेंचर, और हँसी, और तुम।',
      ],
      'VIP / Mentor': [
        'नए साल की शुरुआत पर, आपके नेतृत्व और उदारता के लिए शुक्रिया। ये साल आपकी सोच के लायक उपलब्धियाँ लाए।',
        'नए साल की शुभकामनाएँ। आपको स्पष्टता, मज़बूत इरादा और शानदार कामयाबी मिले।',
      ],
    },
  },
};