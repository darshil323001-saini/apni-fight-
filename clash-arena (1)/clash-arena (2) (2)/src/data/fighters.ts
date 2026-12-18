import type { DialogueCategory, FighterConfig, FighterId } from '../types.ts';

const CONSISTENT_MALE_VOICE = {
  gender: 'male' as const,
  geminiVoice: 'Puck' as const,
  speechStyle:
    'Natural, confident, expressive Indian male speaker speaking clear conversational Hindi at a comfortable pace with friendly arcade comedy energy',
  pitch: 0.98,
  rate: 0.96,
};

const CONSISTENT_FEMALE_VOICE = {
  gender: 'female' as const,
  geminiVoice: 'Kore' as const,
  speechStyle:
    'Natural, confident, expressive Indian female speaker speaking clear conversational Hindi at a comfortable pace with sharp witty energy',
  pitch: 1.04,
  rate: 0.96,
};

export const ALL_DIALOGUE_CATEGORIES: DialogueCategory[] = [
  'intro',
  'matchStart',
  'attack',
  'combo',
  'reaction',
  'special',
  'comeback',
  'taunt',
  'victory',
  'defeat',
];

export const FIGHTERS: FighterConfig[] = [
  {
    id: 'DARSHIL',
    name: 'DARSHIL',
    displayName: 'DARSHIL',
    title: 'The Undisputed Boss',
    gender: 'male',
    role: 'Main Powerful Fighter',
    style: 'Heavy Punches · Power Kicks · Aggressive Brawler',
    personality:
      'Confident, dramatic, larger-than-life powerhouse with unstoppable swagger.',
    hindiIntro: 'असली बॉस! भारी पंच और सबसे खतरनाक स्पेशल अटैक का बादशाह।',
    mainMove: {
      id: 'boss_uppercut',
      name: 'BOSS UPPERCUT',
      subtitle: 'Rising Heavyweight Haymaker Launcher',
      damage: 165,
      cooldown: 6.0,
      reachMultiplier: 1.32,
      knockbackX: 7.4,
      knockbackY: 5.6,
      vfxColor: 0xff3b30,
      limb: 'rightFist',
    },
    megaMove: {
      id: 'darshil_destruction',
      name: 'DARSHIL DESTRUCTION',
      subtitle: 'Twin-Fist Overhead Meteor Slam',
      vfxColor: 0xff3b30,
      sfxStyle: 'meteor',
      limb: 'special_fist',
    },
    specialName: 'DARSHIL DESTRUCTION',
    specialDamageRatio: 0.6,
    maxHealth: 2700,
    moveSpeed: 5.2,
    jumpForce: 10.4,
    punchDamage: 60,
    kickDamage: 82,
    comboDamage: 112,
    attackSpeed: 0.98,
    reach: 1.65,
    accentHex: '#ff3b30',
    signatureDialogue: {
      text: 'Mera naam hai Darshil aur main hoon tumhara papa. Mujhse takkar mat lena, meri jaan!',
      hindi:
        'मेरा नाम है दर्शिल, और मैं हूँ तुम्हारा पापा। मुझसे टक्कर मत लेना, मेरी जान!',
    },
    appearance: {
      heightScale: 1.12,
      shoulderScale: 1.12,
      torsoWidth: 1.06,
      waistWidth: 0.9,
      hipWidth: 0.96,
      limbThickness: 1.04,
      skinTone: 0xe6b692,
      hairColor: 0x1b120e,
      hairStyle: 'wavy_pompadour',
      primaryColor: 0x8f4e2e,
      secondaryColor: 0x15161a,
      accentColor: 0xd4a373,
      pantsColor: 0x1c1d22,
      shoeColor: 0xf4f5f7,
      accessory: 'wristwatch',
      vfxColor: 0xff4d1a,
    },
    voice: { ...CONSISTENT_MALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Mera naam hai Darshil aur main hoon tumhara papa. Mujhse takkar mat lena, meri jaan!',
          hindi:
            'मेरा नाम है दर्शिल, और मैं हूँ तुम्हारा पापा। मुझसे टक्कर मत लेना, मेरी जान!',
        },
        {
          text: 'Camera chalu karo bhai, aaj iska free mein highlight reel banne wala hai!',
          hindi:
            'कैमरा चालू करो भाई, आज इसका फ्री में हाईलाइट रील बनने वाला है!',
        },
        {
          text: 'Gym se seedha yahan aaya hoon, warm-up toh tumse hi shuru hoga!',
          hindi:
            'जिम से सीधा यहाँ आया हूँ, वॉर्म-अप तो तुमसे ही शुरू होगा!',
        },
        {
          text: 'Naam yaad rakhna... Darshil! Yahan khel mere hisaab se chalta hai!',
          hindi: 'नाम याद रखना... Darshil! यहाँ खेल मेरे हिसाब से चलता है!',
          tags: ['boss', 'firstHit'],
        },
      ],
      matchStart: [
        {
          text: 'Chalo bhai, ghanti baj gayi! Ab dekh Darshil ka asli power!',
          hindi: 'चलो भाई, घंटी बज गई! अब देख दर्शिल का असली पावर!',
        },
        {
          text: 'Haath upar rakhna dost, mera pehla punch hi kaafi bhaari padega!',
          hindi:
            'हाथ ऊपर रखना दोस्त, मेरा पहला पंच ही काफी भारी पड़ेगा!',
        },
        {
          text: 'Main maidan mein utarta nahi... maidan ka mahaul badal deta hoon!',
          hindi: 'मैं मैदान में उतरता नहीं... मैदान का माहौल बदल देता हूँ!',
          tags: ['boss', 'dominant'],
        },
      ],
      attack: [
        {
          text: 'Le bhai, yeh seedha gym ke dumbbell jaisa punch laga!',
          hindi: 'ले भाई, यह सीधा जिम के डंबल जैसा पंच लगा!',
        },
        {
          text: 'Zor se laga na? Abhi toh bas shuruaat hai!',
          hindi: 'ज़ोर से लगा ना? अभी तो बस शुरुआत है!',
        },
        {
          text: 'Main chetavani nahi deta... seedha jawaab deta hoon!',
          hindi: 'मैं चेतावनी नहीं देता... सीधा जवाब देता हूँ!',
          tags: ['boss', 'firstHit'],
        },
      ],
      combo: [
        {
          text: 'Ek, do, teen — seedha Wi-Fi disconnect! Kaisa laga combo?',
          hindi:
            'एक, दो, तीन — सीधा वाई-फाई डिस्कनेक्ट! कैसा लगा कॉम्बो?',
        },
        {
          text: 'Lagta hai tere controller ki battery khatam ho gayi, bhai!',
          hindi:
            'लगता है तेरे कंट्रोलर की बैटरी ख़त्म हो गई, भाई!',
        },
        {
          text: 'Full power, zero mercy — yeh hai Darshil ka signature treatment!',
          hindi:
            'फुल पावर, ज़ीरो मर्सी — यह है दर्शिल का सिग्नेचर ट्रीटमेंट!',
        },
      ],
      reaction: [
        {
          text: 'Arre bas itna hi? Machhar bhi isse zyada zor se kaat leta hai!',
          hindi:
            'अरे बस इतना ही? मच्छर भी इससे ज़्यादा ज़ोर से काट लेता है!',
        },
        {
          text: 'Theek hai, ek shot free diya. Ab mera turn dekh!',
          hindi: 'ठीक है, एक शॉट फ्री दिया। अब मेरा टर्न देख!',
        },
        {
          text: 'Bhai ne punch maara ya mujhe high-five dene ki koshish ki?',
          hindi:
            'भाई ने पंच मारा या मुझे हाई-फाइव देने की कोशिश की?',
        },
        {
          text: 'Abey! Mere saamne itna confidence? Dil mazboot hai tera!',
          hindi: 'अबे! मेरे सामने इतना confidence? दिल मजबूत है तेरा!',
          tags: ['boss'],
        },
      ],
      special: [
        {
          text: 'Mera naam hai Darshil aur main hoon tumhara papa. Mujhse takkar mat lena, meri jaan!',
          hindi:
            'मेरा नाम है दर्शिल, और मैं हूँ तुम्हारा पापा। मुझसे टक्कर मत लेना, मेरी जान!',
        },
        {
          text: 'Ab aayega asli toofan — DARSHIL DESTRUCTION! Sambhal ja!',
          hindi: 'अब आएगा असली तूफ़ान — दर्शिल डिस्ट्रक्शन! संभल जा!',
        },
        {
          text: 'Saansein rok le, kyunki saath percent health abhi gayab hone wali hai!',
          hindi:
            'साँसें रोक ले, क्योंकि साठ प्रतिशत हेल्थ अभी गायब होने वाली है!',
        },
        {
          text: 'Boss se muqabla karne aaya hai? Pehle permission toh le le!',
          hindi: 'बॉस से मुकाबला करने आया है? पहले permission तो ले ले!',
          tags: ['boss', 'dominant'],
        },
      ],
      comeback: [
        {
          text: 'Picture abhi baaki hai dost! Ab main serious mode on kar raha hoon!',
          hindi:
            'पिक्चर अभी बाकी है दोस्त! अब मैं सीरियस मोड ऑन कर रहा हूँ!',
        },
        {
          text: 'Health kam hai par attitude hazaar percent hai — ab dekh palatvaar!',
          hindi:
            'हेल्थ कम है, पर ऐटिट्यूड हज़ार प्रतिशत है — अब देख पलटवार!',
        },
      ],
      victory: [
        {
          text: 'Jeet meri purani aadat hai. Agli baar thoda protein pi ke aana!',
          hindi:
            'जीत मेरी पुरानी आदत है। अगली बार थोड़ा प्रोटीन पी के आना!',
        },
        {
          text: 'Match khatam, reel viral! Darshil ke aage koi tik sakta hai kya?',
          hindi:
            'मैच ख़त्म, रील वायरल! दर्शिल के आगे कोई टिक सकता है क्या?',
        },
      ],
      defeat: [
        {
          text: 'Arre lag tha bhai! Screen atak gayi thi, rematch laga abhi!',
          hindi:
            'अरे लैग था भाई! स्क्रीन अटक गई थी, रीमैच लगा अभी!',
        },
        {
          text: 'Theek hai, aaj tera din tha. Kal subah phir yahin milna!',
          hindi:
            'ठीक है, आज तेरा दिन था। कल सुबह फिर यहीं मिलना!',
        },
      ],
      taunt: [
        {
          text: 'Bhai fight kar raha hai ya Instagram slow-mo shoot kar raha hai?',
          hindi:
            'भाई फाइट कर रहा है, या इंस्टाग्राम स्लो-मो शूट कर रहा है?',
        },
        {
          text: 'Mummy ne bola tha bachon pe haath mat uthana, par tu maan hi nahi raha!',
          hindi:
            'मम्मी ने बोला था बच्चों पे हाथ मत उठाना, पर तू मान ही नहीं रहा!',
        },
        {
          text: 'Teri akad achhi hai... ab isey sambhal bhi le!',
          hindi: 'तेरी अकड़ अच्छी है... अब इसे संभाल भी ले!',
          tags: ['boss', 'dominant'],
        },
      ],
    },
  },
  {
    id: 'SMRT',
    name: 'SMRT',
    displayName: 'SAMARTH',
    title: 'The Sharp Counter-Striker',
    gender: 'male',
    role: 'Fast & Confident Fighter',
    style: 'Quick Punches · Fast Kicks · Precision Counters',
    personality:
      'Witty, razor-fast, sarcastic college topper energy with killer timing.',
    hindiIntro: 'तेज़ दिमाग और बिजली जैसी रफ़्तार वाला स्मार्ट कॉम्बो फाइटर।',
    mainMove: {
      id: 'flash_double_jab',
      name: 'FLASH DOUBLE JAB',
      subtitle: 'Lightning Dash Twin-Strike Blitz',
      damage: 142,
      cooldown: 5.2,
      reachMultiplier: 1.35,
      knockbackX: 6.5,
      knockbackY: 2.2,
      vfxColor: 0x38bdf8,
      limb: 'combo_dual',
    },
    megaMove: {
      id: 'smrt_overdrive_barrage',
      name: 'SMRT OVERDRIVE BARRAGE',
      subtitle: 'Hyper-Speed Cross-Slash Rush',
      vfxColor: 0x38bdf8,
      sfxStyle: 'barrage',
      limb: 'special_fist',
    },
    specialName: 'SMRT OVERDRIVE BARRAGE',
    specialDamageRatio: 0.4,
    maxHealth: 2550,
    moveSpeed: 6.2,
    jumpForce: 11.0,
    punchDamage: 48,
    kickDamage: 68,
    comboDamage: 96,
    attackSpeed: 1.15,
    reach: 1.54,
    accentHex: '#2563eb',
    signatureDialogue: {
      text: 'Aaj tak zindagi mein bas ek hi cheez se haara hoon, woh hai NEET. Tere ko to peet doonga.',
      hindi:
        'आज तक ज़िंदगी में बस एक ही चीज़ से हारा हूँ, वो है नीट। तेरे को तो पीट दूँगा!',
    },
    appearance: {
      heightScale: 1.04,
      shoulderScale: 1.06,
      torsoWidth: 1.0,
      waistWidth: 0.88,
      hipWidth: 0.94,
      limbThickness: 0.98,
      skinTone: 0xe2ad84,
      hairColor: 0x1a1c28,
      hairStyle: 'windswept',
      primaryColor: 0x1d4ed8,
      secondaryColor: 0xf1f5f9,
      accentColor: 0x38bdf8,
      pantsColor: 0x1e293b,
      shoeColor: 0x0ea5e9,
      accessory: 'wrist_wraps',
      vfxColor: 0x38bdf8,
    },
    voice: { ...CONSISTENT_MALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Aaj tak zindagi mein bas ek hi cheez se haara hoon, woh hai NEET. Tere ko to peet doonga.',
          hindi:
            'आज तक ज़िंदगी में बस एक ही चीज़ से हारा हूँ, वो है नीट। तेरे को तो पीट दूँगा!',
        },
        {
          text: 'Mock test ki tarah tujhe bhi do minute mein solve kar doonga!',
          hindi:
            'मॉक टेस्ट की तरह तुझे भी दो मिनट में सॉल्व कर दूँगा!',
        },
        {
          text: 'Notes nikaal le bhai, aaj speed aur timing ki free class chalegi!',
          hindi:
            'नोट्स निकाल ले भाई, आज स्पीड और टाइमिंग की फ्री क्लास चलेगी!',
        },
        {
          text: 'Bhai, NEET ka pressure jhela hai... tu kya cheez hai?',
          hindi: 'भाई, NEET का pressure झेला है... तू क्या चीज है?',
          tags: ['biology'],
        },
      ],
      matchStart: [
        {
          text: 'Aaja bhai, question paper khul gaya! Ab tera test main loonga!',
          hindi:
            'आजा भाई, क्वेश्चन पेपर खुल गया! अब तेरा टेस्ट मैं लूँगा!',
        },
        {
          text: 'Itni badi baatein mat kar, pehle meri speed sambhal ke dikha!',
          hindi:
            'इतनी बड़ी बातें मत कर, पहले मेरी स्पीड संभाल के दिखा!',
        },
        {
          text: 'Ek minute... pehle tera analysis kar loon!',
          hindi: 'एक मिनट... पहले तेरा analysis कर लूँ!',
          tags: ['biology', 'firstHit'],
        },
      ],
      attack: [
        {
          text: 'Seedha hundred percent accuracy! Bacha kaise nahi?',
          hindi: 'सीधा सौ प्रतिशत सटीक शॉट! बचा कैसे नहीं?',
        },
        {
          text: 'Yeh le quick revision, bina kisi galti ke!',
          hindi: 'यह ले क्विक रिवीज़न, बिना किसी गलती के!',
        },
        {
          text: 'Yeh fight nahi, mera practical chal raha hai!',
          hindi: 'ये fight नहीं, मेरा practical चल रहा है!',
          tags: ['biology', 'firstHit'],
        },
      ],
      combo: [
        {
          text: 'Back-to-back clean hits! Kitab se zyada aasaan hai tujhe padhna!',
          hindi:
            'लगातार तीन साफ़ हिट्स! किताब से ज़्यादा आसान है तुझे पढ़ना!',
        },
        {
          text: 'Speed dekhi? Tera reaction time purane 2G network jaisa chal raha hai!',
          hindi:
            'स्पीड देखी? तेरा रिएक्शन टाइम पुराने टू-जी नेटवर्क जैसा चल रहा है!',
        },
        {
          text: 'Ek aur combo — aur tere saare plans fail ho jayenge!',
          hindi:
            'एक और कॉम्बो — और तेरे सारे प्लान फेल हो जाएंगे!',
        },
      ],
      reaction: [
        {
          text: 'Out-of-syllabus attack tha yeh! Par ab pattern samajh aa gaya.',
          hindi:
            'आउट ऑफ़ सिलेबस अटैक था यह! पर अब पैटर्न समझ आ गया।',
        },
        {
          text: 'Time bach gaya, warna abhi teri negative marking shuru hoti!',
          hindi:
            'टाइम बच गया, वरना अभी तेरी निगेटिव मार्किंग शुरू होती!',
        },
        {
          text: 'Achha try tha, par tere timing mein bohot galtiyan hain!',
          hindi: 'अच्छा ट्राई था, पर तेरी टाइमिंग में बहुत गलतियाँ हैं!',
        },
        {
          text: 'Tere attacks se zyada mushkil toh Biology hai!',
          hindi: 'तेरे attacks से ज्यादा मुश्किल तो Biology है!',
          tags: ['biology'],
        },
      ],
      special: [
        {
          text: 'Aaj tak zindagi mein bas ek hi cheez se haara hoon, woh hai NEET. Tere ko to peet doonga.',
          hindi:
            'आज तक ज़िंदगी में बस एक ही चीज़ से हारा हूँ, वो है नीट। तेरे को तो पीट दूँगा!',
        },
        {
          text: 'Full focus, full power — SMRT POWER STRIKE aa raha hai!',
          hindi: 'फुल फोकस, फुल पावर — स्मार्ट पावर स्ट्राइक आ रहा है!',
        },
        {
          text: 'Hisaab poora hua! Ab tera knockout pakka hai!',
          hindi: 'हिसाब पूरा हुआ! अब तेरा नॉकआउट पक्का है!',
        },
        {
          text: 'Aaj tera selection nahi... elimination hoga!',
          hindi: 'आज तेरा selection नहीं... elimination होगा!',
          tags: ['biology', 'dominant'],
        },
      ],
      comeback: [
        {
          text: 'Exam se ek raat pehle wali energy aa gayi hai — ab dekh kamaal!',
          hindi:
            'एग्ज़ाम से एक रात पहले वाली एनर्जी आ गई है — अब देख कमाल!',
        },
        {
          text: 'Aakhiri minute mein pass hona mera talent hai, yeh match kya cheez hai!',
          hindi:
            'आख़िरी मिनट में पास होना मेरा टैलेंट है, यह मैच क्या चीज़ है!',
        },
        {
          text: 'Meri preparation kamzor ho sakti hai... lekin comeback nahi!',
          hindi: 'मेरी preparation कमजोर हो सकती है... लेकिन comeback नहीं!',
          tags: ['biology'],
        },
      ],
      victory: [
        {
          text: 'Rank one performance! Agli baar coaching leke aana mujhse ladne!',
          hindi:
            'रैंक वन परफॉर्मेंस! अगली बार कोचिंग लेके आना मुझसे लड़ने!',
        },
        {
          text: 'Aasaan syllabus tha yaar, bina revision ke hi jeet gaya!',
          hindi: 'आसान सिलेबस था यार, बिना रिवीज़न के ही जीत गया!',
        },
      ],
      defeat: [
        {
          text: 'Paper leak tha kya? Itna lucky shot kaise lag gaya tujhe!',
          hindi:
            'पेपर लीक था क्या? इतना लकी शॉट कैसे लग गया तुझे!',
        },
        {
          text: 'Agle attempt mein double taiyari ke saath wapas aaunga!',
          hindi:
            'अगले अटेम्प्ट में डबल तैयारी के साथ वापस आऊँगा!',
        },
      ],
      taunt: [
        {
          text: 'Itna dheere hilega toh exam hall ka gate bhi band ho jayega!',
          hindi:
            'इतना धीरे हिलेगा, तो एग्ज़ाम हॉल का गेट भी बंद हो जाएगा!',
        },
        {
          text: 'Bhai block button naam ki bhi koi cheez hoti hai, kabhi daba liya kar!',
          hindi:
            'भाई ब्लॉक बटन नाम की भी कोई चीज़ होती है, कभी दबा लिया कर!',
        },
      ],
    },
  },
  {
    id: 'DRSHTI',
    name: 'DRSHTI',
    displayName: 'DRISHTI',
    title: 'The Pocket Dynamite',
    gender: 'female',
    role: 'Skilled Agile Female Fighter',
    style: 'Lightning Movement · High Agile Kicks · Rapid Combos',
    personality:
      'Fierce, witty, fearless firecracker who turns every underestimate into an instant highlight-reel KO.',
    hindiIntro: 'हाइट छोटी देख के हल्का मत लेना — छोटा पैकेट, सबसे बड़ा धमाका!',
    mainMove: {
      id: 'crescent_axe_kick',
      name: 'CRESCENT AXE KICK',
      subtitle: 'High-Arc Overhead Heel Drop',
      damage: 148,
      cooldown: 5.4,
      reachMultiplier: 1.38,
      knockbackX: 6.8,
      knockbackY: 3.4,
      vfxColor: 0xf43f5e,
      limb: 'rightFoot',
    },
    megaMove: {
      id: 'drshti_hurricane_storm',
      name: 'DRSHTI HURRICANE STORM',
      subtitle: 'Airborne 720° Rising Tornado Kick',
      vfxColor: 0xf43f5e,
      sfxStyle: 'hurricane',
      limb: 'special_kick',
    },
    specialName: 'DRSHTI HURRICANE STORM',
    specialDamageRatio: 0.4,
    maxHealth: 2400,
    moveSpeed: 6.5,
    jumpForce: 11.4,
    punchDamage: 46,
    kickDamage: 74,
    comboDamage: 100,
    attackSpeed: 1.2,
    reach: 1.54,
    accentHex: '#ec4899',
    signatureDialogue: {
      text: 'Height chhoti dekh ke halka mat lena — chhota packet, sabse bada dhamaka!',
      hindi:
        'हाइट छोटी देख के हल्का मत लेना — छोटा पैकेट, सबसे बड़ा धमाका!',
    },
    appearance: {
      heightScale: 0.96,
      shoulderScale: 0.94,
      torsoWidth: 0.9,
      waistWidth: 0.74,
      hipWidth: 0.98,
      limbThickness: 0.92,
      skinTone: 0xe6b18a,
      hairColor: 0x19121e,
      hairStyle: 'ponytail',
      primaryColor: 0xdb2777,
      secondaryColor: 0x18181b,
      accentColor: 0xf472b6,
      pantsColor: 0x1f1629,
      shoeColor: 0xf43f5e,
      accessory: 'wrist_wraps',
      vfxColor: 0xf43f8e,
    },
    voice: { ...CONSISTENT_FEMALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Height chhoti dekh ke halka mat lena — chhota packet, sabse bada dhamaka!',
          hindi:
            'हाइट छोटी देख के हल्का मत लेना — छोटा पैकेट, सबसे बड़ा धमाका!',
        },
        {
          text: 'Bade bade seniors bhi meri kick dekh ke side ho jaate hain, tu kya cheez hai!',
          hindi:
            'बड़े बड़े सीनियर्स भी मेरी किक देख के साइड हो जाते हैं, तू क्या चीज़ है!',
        },
        {
          text: 'Canteen ki chai aur mera gussa — dono hamesha full garam rehte hain!',
          hindi:
            'कैंटीन की चाय और मेरा गुस्सा — दोनों हमेशा फुल गरम रहते हैं!',
        },
      ],
      matchStart: [
        {
          text: 'Ab zyada lecture mat de, seedha fight shuru kar aur apna guard sambhal!',
          hindi:
            'अब ज़्यादा लेक्चर मत दे, सीधा फाइट शुरू कर और अपना गार्ड संभाल!',
        },
        {
          text: 'Aankhein khuli rakhna, meri pehli kick seedha tera confidence gira degi!',
          hindi:
            'आँखें खुली रखना, मेरी पहली किक सीधा तेरा कॉन्फिडेंस गिरा देगी!',
        },
        {
          text: 'Chalo bhai, aaj dekhte hain tere lambe haath meri speed pakad paate hain ya nahi!',
          hindi:
            'चलो भाई, आज देखते हैं तेरे लंबे हाथ मेरी स्पीड पकड़ पाते हैं या नहीं!',
        },
        {
          text: 'Itna attitude? Kis baat ka premium subscription hai?',
          hindi: 'इतना attitude? किस बात का premium subscription है?',
          tags: ['genz'],
        },
      ],
      attack: [
        {
          text: 'Dhishoom! Abhi se dard hone laga kya?',
          hindi: 'ढिशूम! अभी से दर्द होने लगा क्या?',
        },
        {
          text: 'Neeche se aayi kick aur upar ke saare fuse udd gaye!',
          hindi: 'नीचे से आई किक और ऊपर के सारे फ़्यूज़ उड़ गए!',
        },
        {
          text: 'Itni tez lagi ki tujhe samajhne mein do second lag gaye!',
          hindi: 'इतनी तेज़ लगी कि तुझे समझने में दो सेकंड लग गए!',
        },
        {
          text: 'Mere saamne yeh sab? Not even impressive!',
          hindi: 'मेरे सामने ये सब? Not even impressive!',
          tags: ['genz', 'firstHit'],
        },
      ],
      combo: [
        {
          text: 'Ek, do, teen — yeh hai Drishti express, bina brake ke chalti hai!',
          hindi:
            'एक, दो, तीन — यह है दृष्टि एक्सप्रेस, बिना ब्रेक के चलती है!',
        },
        {
          text: 'Left, right, high kick — college ki attendance se zyada fast lagti hoon main!',
          hindi:
            'लेफ्ट, राइट, हाई किक — कॉलेज की अटेंडेंस से ज़्यादा तेज़ लगती हूँ मैं!',
        },
        {
          text: 'Ruk ja bhai, abhi toh mera teen-hit wala gift pack khula hai!',
          hindi:
            'रुक जा भाई, अभी तो मेरा तीन-हिट वाला गिफ्ट पैक खुला है!',
        },
      ],
      reaction: [
        {
          text: 'Arre bas itna hi zor tha? Mere school bag ka wazan isse zyada hota tha!',
          hindi:
            'अरे बस इतना ही ज़ोर था? मेरे स्कूल बैग का वज़न इससे ज़्यादा होता था!',
        },
        {
          text: 'Galti se ek shot lag gaya toh hero mat ban, ab mera badla dekh!',
          hindi:
            'गलती से एक शॉट लग गया तो हीरो मत बन, अब मेरा बदला देख!',
        },
        {
          text: 'Achha, ab mujhe gussa dila diya! Ab tu gaya kaam se!',
          hindi: 'अच्छा, अब मुझे गुस्सा दिला दिया! अब तू गया काम से!',
        },
        {
          text: 'Arre bhai, tu toh walking red flag nikla!',
          hindi: 'अरे भाई, तू तो walking red flag निकला!',
          tags: ['genz'],
        },
      ],
      special: [
        {
          text: 'Height chhoti dekh ke halka mat lena — chhota packet, sabse bada dhamaka!',
          hindi:
            'हाइट छोटी देख के हल्का मत लेना — छोटा पैकेट, सबसे बड़ा धमाका!',
        },
        {
          text: 'Ab aayega asli toofan — DRSHTI STORM! Seedha hawa mein ud jaoge!',
          hindi:
            'अब आएगा असली तूफ़ान — दृष्टि स्टॉर्म! सीधा हवा में उड़ जाओगे!',
        },
        {
          text: 'Chhoti mirch ka sabse teekha jhatka — DRSHTI STORM!',
          hindi: 'छोटी मिर्च का सबसे तीखा झटका — दृष्टि स्टॉर्म!',
        },
      ],
      comeback: [
        {
          text: 'Health kam hone se mera dimaag aur tez chalta hai — ab dekh asli palatvaar!',
          hindi:
            'हेल्थ कम होने से मेरा दिमाग और तेज़ चलता है — अब देख असली पलटवार!',
        },
        {
          text: 'Abhi khel khatam nahi hua! Aakhiri round mein hi asli mirchi lagti hai!',
          hindi:
            'अभी खेल ख़त्म नहीं हुआ! आख़िरी राउंड में ही असली मिर्ची लगती है!',
        },
        {
          text: 'Mujhe corner mein phasaya? Ab dekho yahan se kaise nikal ke peetti hoon!',
          hindi:
            'मुझे कॉर्नर में फँसाया? अब देखो यहाँ से कैसे निकल के पीटती हूँ!',
        },
        {
          text: 'Tera comeback bhi mere reply ka intezaar kar raha hai!',
          hindi: 'तेरा comeback भी मेरे reply का इंतजार कर रहा है!',
          tags: ['genz'],
        },
      ],
      taunt: [
        {
          text: 'Hawa mein itne punches maar ke kya pankha chala rahe ho?',
          hindi: 'हवा में इतने पंच मार के क्या पंखा चला रहे हो?',
        },
        {
          text: 'Bhai height badi hone se dimaag aur timing free mein nahi milti!',
          hindi: 'भाई हाइट बड़ी होने से दिमाग और टाइमिंग फ्री में नहीं मिलती!',
        },
        {
          text: 'Itna slow move karoge toh college ki aakhiri bus bhi nikal jayegi!',
          hindi: 'इतना स्लो मूव करोगे तो कॉलेज की आख़िरी बस भी निकल जाएगी!',
        },
        {
          text: 'Bro, teri fighting dekhkar second-hand embarrassment ho rahi hai!',
          hindi: 'Bro, तेरी fighting देखकर second-hand embarrassment हो रही है!',
          tags: ['genz', 'dominant'],
        },
      ],
      victory: [
        {
          text: 'Bola tha na — chhota packet, sabse bada dhamaka! Ab jaa ke thanda paani pi lo!',
          hindi:
            'बोला था ना — छोटा पैकेट, सबसे बड़ा धमाका! अब जा के ठंडा पानी पी लो!',
        },
        {
          text: 'Agli baar mujhse bhidne se pehle thoda footwork aur tameez dono seekh ke aana!',
          hindi:
            'अगली बार मुझसे भिड़ने से पहले थोड़ा फुटवर्क और तमीज़ दोनों सीख के आना!',
        },
        {
          text: 'Jeet meri, swagger mera, aur excuses tumhare — perfect match!',
          hindi: 'जीत मेरी, स्वैग मेरा, और बहाने तुम्हारे — परफेक्ट मैच!',
        },
        {
          text: 'Sorry bro, aaj tera downfall trending karega!',
          hindi: 'Sorry bro, आज तेरा downfall trending करेगा!',
          tags: ['genz'],
        },
      ],
      defeat: [
        {
          text: 'Theek hai yaar, aaj tumhari kismat chal gayi! Rematch mein hisaab barabar karungi!',
          hindi:
            'ठीक है यार, आज तुम्हारी किस्मत चल गई! रीमैच में हिसाब बराबर करूँगी!',
        },
        {
          text: 'Arre mere joote phisal gaye the! Dobara laga match, abhi dikhati hoon!',
          hindi:
            'अरे मेरे जूते फिसल गए थे! दोबारा लगा मैच, अभी दिखाती हूँ!',
        },
        {
          text: 'Chalo achha khela, par agle round mein itni aasaani se nahi chhodungi!',
          hindi:
            'चलो अच्छा खेला, पर अगले राउंड में इतनी आसानी से नहीं छोड़ूँगी!',
        },
      ],
    },
  },
  {
    id: 'GNJN',
    name: 'GNJN',
    displayName: 'GNJN',
    title: 'The Shadow Tactician',
    gender: 'female',
    role: 'Strategic Female Fighter',
    style: 'Balanced Precision · Evasive Footwork · Shadow Counters',
    personality:
      'Cool-headed, deadpan sarcastic college mastermind who reads opponents like an open textbook and roasts them politely.',
    hindiIntro: 'शांत चेहरा, तेज़ दिमाग और मीठी बेइज़्ज़ती वाली असली मास्टरमाइंड।',
    mainMove: {
      id: 'counter_palm_thrust',
      name: 'COUNTER PALM THRUST',
      subtitle: 'Focused Twin-Palm Chi Shockwave',
      damage: 150,
      cooldown: 5.5,
      reachMultiplier: 1.36,
      knockbackX: 8.6,
      knockbackY: 2.5,
      vfxColor: 0x10b981,
      limb: 'combo_dual',
    },
    megaMove: {
      id: 'gnjn_shadow_eclipse',
      name: 'GNJN SHADOW ECLIPSE',
      subtitle: 'Zen Focus Emerald Shockwave Blast',
      vfxColor: 0x10b981,
      sfxStyle: 'eclipse',
      limb: 'special_fist',
    },
    specialName: 'GNJN SHADOW ECLIPSE',
    specialDamageRatio: 0.4,
    maxHealth: 2550,
    moveSpeed: 6.0,
    jumpForce: 10.9,
    punchDamage: 50,
    kickDamage: 70,
    comboDamage: 98,
    attackSpeed: 1.12,
    reach: 1.56,
    accentHex: '#10b981',
    signatureDialogue: {
      text: 'Mujhea perasan kara, ab le repta pe repata!',
      hindi: 'मुझे परेशान करा, अब ले रेपटा पे रेपटा!',
    },
    appearance: {
      heightScale: 1.03,
      shoulderScale: 0.94,
      torsoWidth: 0.91,
      waistWidth: 0.76,
      hipWidth: 0.98,
      limbThickness: 0.93,
      skinTone: 0xdfa67e,
      hairColor: 0x161426,
      hairStyle: 'bob',
      primaryColor: 0x059669,
      secondaryColor: 0x111827,
      accentColor: 0xa855f7,
      pantsColor: 0x131b26,
      shoeColor: 0x10b981,
      accessory: 'shoulder_guards',
      vfxColor: 0x8b5cf6,
    },
    voice: { ...CONSISTENT_FEMALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Mujhea perasan kara, ab le repta pe repata!',
          hindi: 'मुझे परेशान करा, अब ले रेपटा पे रेपटा!',
        },
        {
          text: 'Group project mein bhi akele kaam karti hoon, yahan bhi akele hi sabko sambhal loongi!',
          hindi:
            'ग्रुप प्रोजेक्ट में भी अकेले काम करती हूँ, यहाँ भी अकेले ही सबको संभाल लूँगी!',
        },
        {
          text: 'Aaram se aao, mujhe paanch minute baad library bhi jaana hai.',
          hindi: 'आराम से आओ, मुझे पाँच मिनट बाद लाइब्रेरी भी जाना है।',
        },
      ],
      matchStart: [
        {
          text: 'Badi achhi speech thi, ab zara asli fight bhi dikha do.',
          hindi: 'बड़ी अच्छी स्पीच थी, अब ज़रा असली फाइट भी दिखा दो।',
        },
        {
          text: 'Chalo shuru karo — dekhte hain tumhara josh mere plan ke saamne kitni der tikta hai.',
          hindi:
            'चलो शुरू करो — देखते हैं तुम्हारा जोश मेरे प्लान के सामने कितनी देर टिकता है।',
        },
        {
          text: 'Pehli galti tum karoge, aur aakhiri vaar main — deal pakki?',
          hindi: 'पहली गलती तुम करोगे, और आख़िरी वार मैं — डील पक्की?',
        },
        {
          text: 'Baatein band kar... saamne dekh!',
          hindi: 'बातें बंद कर... सामने देख!',
          tags: ['angry', 'firstHit'],
        },
      ],
      attack: [
        {
          text: 'Bilkul sahi samay, bilkul sahi nishana — ekdum clean!',
          hindi: 'बिल्कुल सही समय, बिल्कुल सही निशाना — एकदम क्लीन!',
        },
        {
          text: 'Yeh mauka tumne khud plate mein rakh ke diya tha!',
          hindi: 'यह मौका तुमने खुद प्लेट में रख के दिया था!',
        },
        {
          text: 'Dhyan bhatka aur shot pad gaya — classic galti!',
          hindi: 'ध्यान भटका और शॉट पड़ गया — क्लासिक गलती!',
        },
      ],
      combo: [
        {
          text: 'Counter, strike, finish — bilkul time-table ke hisaab se!',
          hindi: 'काउंटर, स्ट्राइक, फिनिश — बिल्कुल टाइम-टेबल के हिसाब से!',
        },
        {
          text: 'Jab tak tum sochoge kya hua, mera teen-hit combo complete ho jayega!',
          hindi:
            'जब तक तुम सोचोगे क्या हुआ, मेरा तीन-हिट कॉम्बो पूरा हो जाएगा!',
        },
        {
          text: 'Har galat button ki poori fees vasool kar rahi hoon!',
          hindi: 'हर गलत बटन की पूरी फ़ीस वसूल कर रही हूँ!',
        },
        {
          text: 'Mujhe chhedna tha? Ab bhugat!',
          hindi: 'मुझे छेड़ना था? अब भुगत!',
          tags: ['angry'],
        },
      ],
      reaction: [
        {
          text: 'Hmm, achha move tha. Note kar liya — ab dobara bilkul nahi chalega.',
          hindi:
            'हम्म, अच्छा मूव था। नोट कर लिया — अब दोबारा बिल्कुल नहीं चलेगा।',
        },
        {
          text: 'Thoda sa laga, par tumne apna poora defense khol diya — shukriya!',
          hindi:
            'थोड़ा सा लगा, पर तुमने अपना पूरा डिफेंस खोल दिया — शुक्रिया!',
        },
        {
          text: 'Jaldi bazi karne wale log hamesha jaldi haar jaate hain.',
          hindi: 'जल्दबाज़ी करने वाले लोग हमेशा जल्दी हार जाते हैं।',
        },
        {
          text: 'Abey chup! Mera gussa mat badha!',
          hindi: 'अबे चुप! मेरा गुस्सा मत बढ़ा!',
          tags: ['angry'],
        },
      ],
      special: [
        {
          text: 'Mujhea perasan kara, ab le repta pe repata!',
          hindi: 'मुझे परेशान करा, अब ले रेपटा पे रेपटा!',
        },
        {
          text: 'Khel khatam, checkmate — GNJN SHADOW IMPACT!',
          hindi: 'खेल ख़त्म, चेकमेट — गुंजन शैडो इम्पैक्ट!',
        },
        {
          text: 'Ab bachne ka koi shortcut nahi milega — SHADOW IMPACT!',
          hindi: 'अब बचने का कोई शॉर्टकट नहीं मिलेगा — शैडो इम्पैक्ट!',
        },
        {
          text: 'Aaj tera attitude nikaalkar rakh doongi!',
          hindi: 'आज तेरा attitude निकालकर रख दूँगी!',
          tags: ['angry', 'dominant'],
        },
      ],
      comeback: [
        {
          text: 'Last minute deadline mein hi mera best kaam nikalta hai — ab dekho twist!',
          hindi:
            'लास्ट मिनट डेडलाइन में ही मेरा बेस्ट काम निकलता है — अब देखो ट्विस्ट!',
        },
        {
          text: 'Tumhe laga match jeet liya? Abhi toh asli exam shuru hua hai!',
          hindi: 'तुम्हें लगा मैच जीत लिया? अभी तो असली एग्ज़ाम शुरू हुआ है!',
        },
        {
          text: 'Shaanti se palatvaar karna meri purani aadat hai — sambhal jao!',
          hindi: 'शांति से पलटवार करना मेरी पुरानी आदत है — संभल जाओ!',
        },
        {
          text: 'Mere patience ki bhi koi limit hai!',
          hindi: 'मेरे patience की भी कोई limit है!',
          tags: ['angry'],
        },
      ],
      taunt: [
        {
          text: 'Andhadhund button dabane se combo nahi banta, thoda dimaag bhi use karo!',
          hindi:
            'अंधाधुंध बटन दबाने से कॉम्बो नहीं बनता, थोड़ा दिमाग भी यूज़ करो!',
        },
        {
          text: 'Tumhara attack itna seedha hai ki college ka security guard bhi rok de!',
          hindi:
            'तुम्हारा अटैक इतना सीधा है कि कॉलेज का सिक्योरिटी गार्ड भी रोक दे!',
        },
        {
          text: 'Ek kaam karo, pehle chai pi lo, phir soch ke attack karna!',
          hindi: 'एक काम करो, पहले चाय पी लो, फिर सोच के अटैक करना!',
        },
        {
          text: 'Itna bolta hai, ladta kab hai?',
          hindi: 'इतना बोलता है, लड़ता कब है?',
          tags: ['angry', 'dominant'],
        },
      ],
      victory: [
        {
          text: 'Shaant dimaag hamesha zyada shor ko hara deta hai. Agla opponent bulao.',
          hindi:
            'शांत दिमाग हमेशा ज़्यादा शोर को हरा देता है। अगला विरोधी बुलाओ।',
        },
        {
          text: 'Match khatam, bina paseena bahaye — aur meri chai abhi bhi garam hai!',
          hindi:
            'मैच ख़त्म, बिना पसीना बहाए — और मेरी चाय अभी भी गरम है!',
        },
        {
          text: 'Aasaan tha. Agli baar naya plan leke aana, purana wala fail ho gaya!',
          hindi:
            'आसान था। अगली बार नया प्लान लेके आना, पुराना वाला फेल हो गया!',
        },
      ],
      defeat: [
        {
          text: 'Waah, unexpected move! Maanna padega, is baar mera hisaab chook gaya.',
          hindi:
            'वाह, कमाल का मूव था! मानना पड़ेगा, इस बार मेरा हिसाब चूक गया।',
        },
        {
          text: 'Tumhara poora pattern save kar liya hai — rematch mein result ulta hoga!',
          hindi:
            'तुम्हारा पूरा पैटर्न सेव कर लिया है — रीमैच में नतीजा उल्टा होगा!',
        },
        {
          text: 'Chalo, ek round tumhara. Par kahani abhi baaki hai!',
          hindi: 'चलो, एक राउंड तुम्हारा। पर कहानी अभी बाकी है!',
        },
      ],
    },
  },
  {
    id: 'DU-SANT',
    name: 'DU-SANT',
    displayName: 'DU-SANT',
    title: 'The Gully Beat Brawler',
    gender: 'male',
    role: 'Rhythm Street Brawler',
    style: 'Heavy Sweeps · Street Rhythm Combos · Explosive Finishers',
    personality:
      'Laid-back chai-lover and gully freestyle rapper who turns every fight into a cypher.',
    hindiIntro: 'चाय गरम, स्वैग फुल और गली स्टाइल धमाके का असली ब्रो।',
    mainMove: {
      id: 'dropbeat_low_sweep',
      name: 'DROPBEAT LOW SWEEP',
      subtitle: 'Spinning Breakdance Floor Trip',
      damage: 152,
      cooldown: 5.6,
      reachMultiplier: 1.4,
      knockbackX: 7.0,
      knockbackY: 4.2,
      vfxColor: 0xf59e0b,
      limb: 'rightFoot',
    },
    megaMove: {
      id: 'dusant_desi_detonator',
      name: 'DU-SANT DESI DETONATOR',
      subtitle: 'Bass-Drop Ground Slam & Uppercut',
      vfxColor: 0xf59e0b,
      sfxStyle: 'detonator',
      limb: 'special_fist',
    },
    specialName: 'DU-SANT DESI DETONATOR',
    specialDamageRatio: 0.4,
    maxHealth: 2550,
    moveSpeed: 5.7,
    jumpForce: 10.6,
    punchDamage: 55,
    kickDamage: 76,
    comboDamage: 104,
    attackSpeed: 1.05,
    reach: 1.58,
    accentHex: '#f59e0b',
    signatureDialogue: {
      text: 'Chai garam hai aur mera mood full storm — aaj teri battery bina charger down kar doonga!',
      hindi:
        'चाय गरम है और मेरा मूड फुल स्टॉर्म — आज तेरी बैटरी बिना चार्जर डाउन कर दूँगा!',
    },
    appearance: {
      heightScale: 1.07,
      shoulderScale: 1.12,
      torsoWidth: 1.06,
      waistWidth: 0.92,
      hipWidth: 0.98,
      limbThickness: 1.06,
      skinTone: 0xd09266,
      hairColor: 0x1a1512,
      hairStyle: 'snapback',
      primaryColor: 0xd97706,
      secondaryColor: 0x1f2937,
      accentColor: 0xfde047,
      pantsColor: 0x292524,
      shoeColor: 0xf59e0b,
      accessory: 'headphones',
      vfxColor: 0xf59e0b,
    },
    voice: { ...CONSISTENT_MALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Chai garam hai aur mera mood full storm — aaj teri battery bina charger down kar doonga!',
          hindi:
            'चाय गरम है और मेरा मूड फुल स्टॉर्म — आज तेरी बैटरी बिना चार्जर डाउन कर दूँगा!',
        },
        {
          text: 'Beat chalu hone do boss, aaj tere saath freestyle mukabla hoga!',
          hindi:
            'बीट चालू होने दो बॉस, आज तेरे साथ फ्रीस्टाइल मुकाबला होगा!',
        },
        {
          text: 'Aaram se khada reh bhai, warna tapri tak udta hua jayega!',
          hindi:
            'आराम से खड़ा रह भाई, वरना टपरी तक उड़ता हुआ जाएगा!',
        },
        {
          text: 'Tujhe harane ka budget alag se rakha hai!',
          hindi: 'तुझे हराने का budget अलग से रखा है!',
          tags: ['luxury', 'matchStart'],
        },
        {
          text: 'Meri ek ghadi ki keemat mein teri poori taiyaari aa jayegi!',
          hindi: 'मेरी एक घड़ी की कीमत में तेरी पूरी तैयारी आ जाएगी!',
          tags: ['luxury', 'entrance'],
        },
      ],
      matchStart: [
        {
          text: 'Arre boss, baatein chhod aur beat pe naachne ke liye tayyar ho ja!',
          hindi:
            'अरे बॉस, बातें छोड़ और बीट पे नाचने के लिए तैयार हो जा!',
        },
        {
          text: 'Chalo phir, do minute mein niptate hain, chai wait kar rahi hai!',
          hindi:
            'चलो फिर, दो मिनट में निपटाते हैं, चाय इंतज़ार कर रही है!',
        },
      ],
      attack: [
        {
          text: 'Dhum! Yeh le bilkul beat pe karara shot!',
          hindi: 'धूम! यह ले बिल्कुल बीट पे करारा शॉट!',
        },
        {
          text: 'Boht hard bhai, seedha body pe bajaa!',
          hindi: 'बहुत हार्ड भाई, सीधा बॉडी पे बजा!',
        },
        {
          text: 'Bhai, tu lad raha hai... main toh investment kar raha hoon!',
          hindi: 'भाई, तू लड़ रहा है... मैं तो investment कर रहा हूँ!',
          tags: ['luxury', 'firstHit', 'heavyHit'],
        },
      ],
      combo: [
        {
          text: 'Dhum, dhadak, finish — poora rhythm mein bajaa diya!',
          hindi: 'धूम, धड़क, फिनिश — पूरा रिदम में बजा दिया!',
        },
        {
          text: 'Ek cutting chai aur teen solid shots, dono garma-garam!',
          hindi:
            'एक कटिंग चाय और तीन सॉलिड शॉट्स, दोनों गरमा-गरम!',
        },
        {
          text: 'Flow dekha? Bina ruke seedha knockout gaana baj raha hai!',
          hindi:
            'फ्लो देखा? बिना रुके सीधा नॉकआउट गाना बज रहा है!',
        },
        {
          text: 'Mere level par aane ke liye EMI bharni padegi!',
          hindi: 'मेरे level पर आने के लिए EMI भरनी पड़ेगी!',
          tags: ['luxury', 'combo', 'dominating'],
        },
      ],
      reaction: [
        {
          text: 'Oye! Headphones hil gaye yaar, ab scene garam ho gaya!',
          hindi: 'ओये! हेडफ़ोन हिल गए यार, अब सीन गरम हो गया!',
        },
        {
          text: 'Arre waah, beat pe punch maara! Par mera bass zyada bhaari hai!',
          hindi:
            'अरे वाह, बीट पे पंच मारा! पर मेरा बेस ज़्यादा भारी है!',
        },
        {
          text: 'Bhai, yeh warm-up tha — ab asli dhamaka sun!',
          hindi: 'भाई, यह वॉर्म-अप था — अब असली धमाका सुन!',
        },
      ],
      special: [
        {
          text: 'Chai garam hai aur mera mood full storm — aaj teri battery bina charger down kar doonga!',
          hindi:
            'चाय गरम है और मेरा मूड फुल स्टॉर्म — आज तेरी बैटरी बिना चार्जर डाउन कर दूँगा!',
        },
        {
          text: 'Volume full kar do — DU-SANT DESI DETONATOR!',
          hindi: 'वॉल्यूम फुल कर दो — दुष्यंत देसी डेटोनेटर!',
        },
        {
          text: 'Gully ka sabse bada dhamaka — DESI DETONATOR!',
          hindi: 'गली का सबसे बड़ा धमाका — देसी डेटोनेटर!',
        },
      ],
      comeback: [
        {
          text: 'Aakhiri line mein hi sabse khatarnak punchline aati hai, dekh ab!',
          hindi:
            'आख़िरी लाइन में ही सबसे ख़तरनाक पंचलाइन आती है, देख अब!',
        },
        {
          text: 'Chai ka aakhiri ghoont aur full energy wapas — chal aaja!',
          hindi:
            'चाय का आख़िरी घूँट और फुल एनर्जी वापस — चल आजा!',
        },
      ],
      victory: [
        {
          text: 'Boht hard! Ab chal, jeet ki khushi mein samosa party meri taraf se!',
          hindi:
            'बहुत हार्ड! अब चल, जीत की खुशी में समोसा पार्टी मेरी तरफ़ से!',
        },
        {
          text: 'Mic chhod, guard chhod — gully ka raja yahin khada hai!',
          hindi: 'माइक छोड़, गार्ड छोड़ — गली का राजा यहीं खड़ा है!',
        },
      ],
      defeat: [
        {
          text: 'Arre bhai, gaana badalna padega! Achha bajaya tune!',
          hindi: 'अरे भाई, गाना बदलना पड़ेगा! अच्छा बजाया तूने!',
        },
        {
          text: 'Theek hai boss, aaj tera din tha. Kal remix lekar aaunga!',
          hindi: 'ठीक है बॉस, आज तेरा दिन था। कल रीमिक्स लेकर आऊँगा!',
        },
        {
          text: 'Haar bhi gaya toh branded lagega!',
          hindi: 'हार भी गया तो branded लगेगा!',
          tags: ['luxury', 'defeat', 'loss'],
        },
      ],
      taunt: [
        {
          text: 'Tu fight kar raha hai ya shaadi mein naagin dance kar raha hai?',
          hindi:
            'तू फाइट कर रहा है, या शादी में नागिन डांस कर रहा है?',
        },
        {
          text: 'Bhai ka defense bilkul free Wi-Fi jaisa hai — kabhi lagta hi nahi!',
          hindi:
            'भाई का डिफेंस बिल्कुल फ्री वाई-फाई जैसा है — कभी लगता ही नहीं!',
        },
      ],
    },
  },
  {
    id: 'C-YAN',
    name: 'C-YAN',
    displayName: 'CYAN',
    title: 'The Kachori Powerhouse',
    gender: 'male',
    role: 'Food-Powered Street Brawler',
    style: 'Full-Tummy Haymakers · Canteen Rush · Heavy Finisher',
    personality:
      'Hilarious, perpetually hungry college foodie who runs on kachori, jalebi, and unbeatable canteen stamina.',
    hindiIntro: 'दस कचौरी खा के आया हूँ, तुझे तो पेल दूँगा!',
    mainMove: {
      id: 'kachori_belly_bash',
      name: 'KACHORI BELLY BASH',
      subtitle: 'Canteen Power-Charge Shoulder Tackle',
      damage: 155,
      cooldown: 5.7,
      reachMultiplier: 1.38,
      knockbackX: 8.8,
      knockbackY: 3.0,
      vfxColor: 0x06b6d4,
      limb: 'combo_dual',
    },
    megaMove: {
      id: 'cyan_kachori_superblast',
      name: 'C-YAN KACHORI SUPERBLAST',
      subtitle: 'Spinning Heavyweight Twin Haymaker',
      vfxColor: 0x06b6d4,
      sfxStyle: 'kachori_blast',
      limb: 'special_fist',
    },
    specialName: 'C-YAN KACHORI SUPERBLAST',
    specialDamageRatio: 0.4,
    maxHealth: 2550,
    moveSpeed: 5.9,
    jumpForce: 10.8,
    punchDamage: 54,
    kickDamage: 76,
    comboDamage: 102,
    attackSpeed: 1.1,
    reach: 1.58,
    accentHex: '#06b6d4',
    signatureDialogue: {
      text: 'Das kachori kha ke aaya hoon, tujhe to pel doonga.',
      hindi: 'दस कचौरी खा के आया हूँ, तुझे तो पेल दूँगा।',
    },
    appearance: {
      heightScale: 1.07,
      shoulderScale: 1.14,
      torsoWidth: 1.08,
      waistWidth: 0.95,
      hipWidth: 1.0,
      limbThickness: 1.08,
      skinTone: 0xdfa67e,
      hairColor: 0x161925,
      hairStyle: 'quiff',
      primaryColor: 0x0891b2,
      secondaryColor: 0x0f172a,
      accentColor: 0x22d3ee,
      pantsColor: 0x1e293b,
      shoeColor: 0x06b6d4,
      accessory: 'wrist_wraps',
      vfxColor: 0x22d3ee,
    },
    voice: { ...CONSISTENT_MALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Das kachori kha ke aaya hoon, tujhe to pel doonga.',
          hindi: 'दस कचौरी खा के आया हूँ, तुझे तो पेल दूँगा।',
        },
        {
          text: 'Jaldi fight khatam kar bhai, canteen mein garma-garam samose nikal rahe hain!',
          hindi:
            'जल्दी फाइट ख़त्म कर भाई, कैंटीन में गरमा-गरम समोसे निकल रहे हैं!',
        },
        {
          text: 'Log protein shake peete hain, mera power toh pyaaz kachori aur chutney se aata hai!',
          hindi:
            'लोग प्रोटीन शेक पीते हैं, मेरा पावर तो प्याज़ कचौरी और चटनी से आता है!',
        },
        {
          text: 'Bhai, pehle khana kha lene de... phir tujhe dekhta hoon!',
          hindi: 'भाई, पहले खाना खा लेने दे... फिर तुझे देखता हूँ!',
          tags: ['food', 'lazy', 'entrance'],
        },
        {
          text: 'Ladaai baad mein, pehle kuch khane ko de!',
          hindi: 'लड़ाई बाद में, पहले कुछ खाने को दे!',
          tags: ['food', 'lazy', 'matchStart'],
        },
      ],
      matchStart: [
        {
          text: 'Bhookh lagi hai boss — do minute mein tujhe nipta ke jalebi khaane jaunga!',
          hindi:
            'भूख लगी है बॉस — दो मिनट में तुझे निपटा के जलेबी खाने जाऊँगा!',
        },
        {
          text: 'Aaja bhai, aaj tujhe full buffet wala treatment milega!',
          hindi: 'आजा भाई, आज तुझे फुल बुफ़े वाला ट्रीटमेंट मिलेगा!',
        },
        {
          text: 'Pet full hai, josh full hai — ab dekh kachori ki asli taqat!',
          hindi: 'पेट फुल है, जोश फुल है — अब देख कचौरी की असली ताक़त!',
        },
      ],
      attack: [
        {
          text: 'Le bhai, yeh seedha teekhi hari chutney jaisa jhatka!',
          hindi: 'ले भाई, यह सीधा तीखी हरी चटनी जैसा झटका!',
        },
        {
          text: 'Garma-garam punch hai, thanda hone se pehle le le!',
          hindi: 'गरमा-गरम पंच है, ठंडा होने से पहले ले ले!',
        },
        {
          text: 'Ek aur plate extra — bilkul bharpet vaar!',
          hindi: 'एक और प्लेट एक्स्ट्रा — बिल्कुल भरपेट वार!',
        },
      ],
      combo: [
        {
          text: 'Kachori, samosa, jalebi — teen-hit full thali combo!',
          hindi: 'कचौरी, समोसा, जलेबी — तीन-हिट फुल थाली कॉम्बो!',
        },
        {
          text: 'Ek, do, teen — bilkul unlimited buffet ki tarah pad rahi hain!',
          hindi: 'एक, दो, तीन — बिल्कुल अनलिमिटेड बुफ़े की तरह पड़ रही हैं!',
        },
        {
          text: 'Bhai tu diet pe hai kya? Mere combo ka wazan utha hi nahi paa raha!',
          hindi:
            'भाई तू डाइट पे है क्या? मेरे कॉम्बो का वज़न उठा ही नहीं पा रहा!',
        },
      ],
      reaction: [
        {
          text: 'Oye! Pet pe mat maar yaar, abhi das kachori set ho rahi hain!',
          hindi: 'ओये! पेट पे मत मार यार, अभी दस कचौरी सेट हो रही हैं!',
        },
        {
          text: 'Itna halka punch? Itne mein toh mera chai ka kulhad bhi na gire!',
          hindi: 'इतना हल्का पंच? इतने में तो मेरा चाय का कुल्हड़ भी ना गिरे!',
        },
        {
          text: 'Arre waah, achha laga! Ab dessert mein meri kick chakh ke dekh!',
          hindi: 'अरे वाह, अच्छा लगा! अब डेज़र्ट में मेरी किक चख के देख!',
        },
        {
          text: 'Meri neend kharab ki hai... ab tu dekh!',
          hindi: 'मेरी नींद खराब की है... अब तू देख!',
          tags: ['lazy', 'angry', 'reaction'],
        },
      ],
      special: [
        {
          text: 'Das kachori kha ke aaya hoon, tujhe to pel doonga.',
          hindi: 'दस कचौरी खा के आया हूँ, तुझे तो पेल दूँगा।',
        },
        {
          text: 'Ab aayega full masala dhamaka — C-YAN KACHORI BLAST!',
          hindi: 'अब आएगा फुल मसाला धमाका — सियान कचौरी ब्लास्ट!',
        },
        {
          text: 'Extra chutney aur double power — KACHORI BLAST!',
          hindi: 'एक्स्ट्रा चटनी और डबल पावर — कचौरी ब्लास्ट!',
        },
      ],
      comeback: [
        {
          text: 'Abhi toh shaam ka nashta hazam bhi nahi hua — asli energy ab niklegi!',
          hindi:
            'अभी तो शाम का नाश्ता हज़म भी नहीं हुआ — असली एनर्जी अब निकलेगी!',
        },
        {
          text: 'Bhookhe sher aur khane ke baad mujhe — dono ko kabhi kam mat samajhna!',
          hindi:
            'भूखे शेर और खाने के बाद मुझे — दोनों को कभी कम मत समझना!',
        },
        {
          text: 'Aakhiri samosa bacha ho toh jaise ladta hoon, ab waise hi ladunga!',
          hindi: 'आख़िरी समोसा बचा हो तो जैसे लड़ता हूँ, अब वैसे ही लड़ूँगा!',
        },
        {
          text: 'Bhookha hoon bhai... isliye zyada khatarnak hoon!',
          hindi: 'भूखा हूँ भाई... इसलिए ज्यादा खतरनाक हूँ!',
          tags: ['food', 'comeback', 'lowHealth'],
        },
        {
          text: 'Meri energy bachi hai... lekin tere liye nahi!',
          hindi: 'मेरी energy बची है... लेकिन तेरे लिए नहीं!',
          tags: ['lazy', 'comeback', 'dominating'],
        },
      ],
      taunt: [
        {
          text: 'Bhai tu khali pet fight karne aa gaya kya? Thoda paratha kha ke aata!',
          hindi:
            'भाई तू खाली पेट फाइट करने आ गया क्या? थोड़ा पराठा खा के आता!',
        },
        {
          text: 'Tera defense bilkul hostel ki dal jaisa hai — paani zyada, dum kam!',
          hindi:
            'तेरा डिफेंस बिल्कुल हॉस्टल की दाल जैसा है — पानी ज़्यादा, दम कम!',
        },
        {
          text: 'Arey jaldi maar yaar, meri chai thandi ho rahi hai!',
          hindi: 'अरे जल्दी मार यार, मेरी चाय ठंडी हो रही है!',
        },
      ],
      victory: [
        {
          text: 'Bola tha na — das kachori ka power koi nahi rok sakta! Ab chal, party teri taraf se!',
          hindi:
            'बोला था ना — दस कचौरी का पावर कोई नहीं रोक सकता! अब चल, पार्टी तेरी तरफ़ से!',
        },
        {
          text: 'Match jeet gaya! Ab seedha halwai ki dukaan pe milte hain!',
          hindi: 'मैच जीत गया! अब सीधा हलवाई की दुकान पे मिलते हैं!',
        },
        {
          text: 'Bharpet mazaa aa gaya bhai! Agli baar khana kha ke aana!',
          hindi: 'भरपेट मज़ा आ गया भाई! अगली बार खाना खा के आना!',
        },
      ],
      defeat: [
        {
          text: 'Arre yaar, ek kachori kam pad gayi! Gyaarah kha ke aata toh jeet jaata!',
          hindi:
            'अरे यार, एक कचौरी कम पड़ गई! ग्यारह खा के आता तो जीत जाता!',
        },
        {
          text: 'Overeating ho gayi thi bhai, warna tera kaam tamam tha! Rematch laga!',
          hindi:
            'ज़्यादा खा लिया था भाई, वरना तेरा काम तमाम था! रीमैच लगा!',
        },
        {
          text: 'Theek hai boss, aaj tera din tha — par samosa bill ab bhi tu hi dega!',
          hindi:
            'ठीक है बॉस, आज तेरा दिन था — पर समोसा बिल अब भी तू ही देगा!',
        },
      ],
    },
  },
  {
    id: 'CHO-2',
    name: 'CHO-2',
    displayName: 'C-O-2',
    title: 'The College Jugaad Trickster',
    gender: 'male',
    role: 'Hyper-Agile Prankster Fighter',
    style: 'Spinning Kicks · Acrobat Jumps · Chaotic Rushdown',
    personality:
      'Hyperactive college jugaad master — proxy attendance king, canteen hustler, and nonstop fast-talking prankster.',
    hindiIntro: 'जुगाड़, मस्ती और चकरा देने वाली स्पीड का असली उस्ताद।',
    mainMove: {
      id: 'jugaad_flying_knee',
      name: 'JUGAAD FLYING KNEE',
      subtitle: 'Vaulting Acrobatic Spring Knee Strike',
      damage: 144,
      cooldown: 5.2,
      reachMultiplier: 1.38,
      knockbackX: 6.8,
      knockbackY: 4.8,
      vfxColor: 0xa3e635,
      limb: 'rightFoot',
    },
    megaMove: {
      id: 'cho2_tornado_chakkar',
      name: 'CHO-2 TORNADO CHAKKAR',
      subtitle: 'Acrobatic Corkscrew Whirlwind Kick',
      vfxColor: 0xa3e635,
      sfxStyle: 'tornado',
      limb: 'special_kick',
    },
    specialName: 'CHO-2 TORNADO CHAKKAR',
    specialDamageRatio: 0.4,
    maxHealth: 2400,
    moveSpeed: 6.5,
    jumpForce: 11.7,
    punchDamage: 44,
    kickDamage: 72,
    comboDamage: 96,
    attackSpeed: 1.22,
    reach: 1.48,
    accentHex: '#84cc16',
    signatureDialogue: {
      text: 'Mere toh bahut accident hue, main toh toot ke jud gaya. Ab tere ko tod deta hoon, aaja!',
      hindi:
        'मेरे तो बहुत एक्सीडेंट हुए, मैं तो टूट के जुड़ गया। अब तेरे को तोड़ देता हूँ, आजा!',
    },
    appearance: {
      heightScale: 1.01,
      shoulderScale: 1.02,
      torsoWidth: 0.98,
      waistWidth: 0.88,
      hipWidth: 0.95,
      limbThickness: 0.98,
      skinTone: 0xdca47a,
      hairColor: 0x1c1917,
      hairStyle: 'bandana',
      primaryColor: 0x65a30d,
      secondaryColor: 0x18181b,
      accentColor: 0xfacc15,
      pantsColor: 0x1c1917,
      shoeColor: 0xa3e635,
      accessory: 'headband',
      vfxColor: 0xa3e635,
    },
    voice: { ...CONSISTENT_MALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Mere toh bahut accident hue, main toh toot ke jud gaya. Ab tere ko tod deta hoon, aaja!',
          hindi:
            'मेरे तो बहुत एक्सीडेंट हुए, मैं तो टूट के जुड़ गया। अब तेरे को तोड़ देता हूँ, आजा!',
        },
        {
          text: 'Pakad ke dikha bhai! Subah se chaar cup kadak chai aur full jugaad pe chal raha hoon!',
          hindi:
            'पकड़ के दिखा भाई! सुबह से चार कप कड़क चाय और फुल जुगाड़ पे चल रहा हूँ!',
        },
        {
          text: 'Naam hai Chotu, aur bina fees diye tera poora dimaag ghoomne wala hai!',
          hindi: 'नाम है छोटू, और बिना फ़ीस दिए तेरा पूरा दिमाग घूमने वाला है!',
        },
        {
          text: 'Mere itne accident hue hain... ab darr bhi rasta badal leta hai!',
          hindi: 'मेरे इतने accident हुए हैं... अब डर भी रास्ता बदल लेता है!',
          tags: ['accident', 'entrance', 'matchStart'],
        },
        {
          text: 'Mujhe rokne se pehle apni kismat pooch le!',
          hindi: 'मुझे रोकने से पहले अपनी किस्मत पूछ ले!',
          tags: ['accident', 'matchStart', 'dominating'],
        },
      ],
      matchStart: [
        {
          text: 'Hehe, badi lambi baatein kar raha hai! Pehle mujhe pakad ke toh dikha!',
          hindi:
            'हेहे, बड़ी लंबी बातें कर रहा है! पहले मुझे पकड़ के तो दिखा!',
        },
        {
          text: 'Aaja bhai, aaj tujhe bina ticket gol-gol ghuma ke rakh doonga!',
          hindi: 'आजा भाई, आज तुझे बिना टिकट गोल-गोल घुमा के रख दूँगा!',
        },
        {
          text: 'Shart laga le — haarne wala canteen mein pachaas rupaye ka udhaar chukayega!',
          hindi:
            'शर्त लगा ले — हारने वाला कैंटीन में पचास रुपये का उधार चुकाएगा!',
        },
      ],
      attack: [
        {
          text: 'Dhishoom! Pata bhi chala kidhar se jugaad lag gaya?',
          hindi: 'ढिशूम! पता भी चला किधर से जुगाड़ लग गया?',
        },
        {
          text: 'Idhar dekh raha tha aur udhar se karara shot pad gaya!',
          hindi: 'इधर देख रहा था और उधर से करारा शॉट पड़ गया!',
        },
        {
          text: 'Yeh le free sample, poora package abhi baaki hai!',
          hindi: 'यह ले फ्री सैंपल, पूरा पैकेज अभी बाकी है!',
        },
        {
          text: 'Itna sab jhel liya... ab teri kya aukaat!',
          hindi: 'इतना सब झेल लिया... अब तेरी क्या औकात!',
          tags: ['accident', 'heavyHit', 'firstHit'],
        },
      ],
      combo: [
        {
          text: 'Idhar se ghusa, udhar se nikla — chakkar aa gaya na bhai?',
          hindi: 'इधर से घुसा, उधर से निकला — चक्कर आ गया ना भाई?',
        },
        {
          text: 'Ek, do, teen, chaar — mera jugaad express bina break chalta hai!',
          hindi: 'एक, दो, तीन, चार — मेरा जुगाड़ एक्सप्रेस बिना ब्रेक चलता है!',
        },
        {
          text: 'Kahan dekh raha hai bhai? Main toh upar se jump maar ke aa gaya!',
          hindi: 'कहाँ देख रहा है भाई? मैं तो ऊपर से जंप मार के आ गया!',
        },
      ],
      reaction: [
        {
          text: 'Arre arre, lag gayi bhai! Par tu mujhe dobara bilkul nahi pakad payega!',
          hindi:
            'अरे अरे, लग गई भाई! पर तू मुझे दोबारा बिल्कुल नहीं पकड़ पाएगा!',
        },
        {
          text: 'Oho! Dheere wala punch bhi kabhi-kabhi tukke mein lag jaata hai!',
          hindi: 'ओहो! धीरे वाला पंच भी कभी-कभी तुक्के में लग जाता है!',
        },
        {
          text: 'Chalo ab asli maza aayega — maine turbo jugaad mode on kar diya!',
          hindi: 'चलो अब असली मज़ा आएगा — मैंने टर्बो जुगाड़ मोड ऑन कर दिया!',
        },
        {
          text: 'Bhai, tu pehla nahi hai jo mujhe girane aaya hai!',
          hindi: 'भाई, तू पहला नहीं है जो मुझे गिराने आया है!',
          tags: ['accident', 'reaction', 'resilient'],
        },
      ],
      special: [
        {
          text: 'Mere toh bahut accident hue, main toh toot ke jud gaya. Ab tere ko tod deta hoon, aaja!',
          hindi:
            'मेरे तो बहुत एक्सीडेंट हुए, मैं तो टूट के जुड़ गया। अब तेरे को तोड़ देता हूँ, आजा!',
        },
        {
          text: 'Ghoom ja mere yaar — CHOTU TORNADO CHAKKAR!',
          hindi: 'घूम जा मेरे यार — छोटू टॉरनेडो चक्कर!',
        },
        {
          text: 'Hostel ki washing machine ki tarah ghoom ja — TORNADO CHAKKAR!',
          hindi: 'हॉस्टल की वॉशिंग मशीन की तरह घूम जा — टॉरनेडो चक्कर!',
        },
      ],
      comeback: [
        {
          text: 'Phone ki aakhiri ek percent battery sabse zyada chalti hai, ab dekh kamaal!',
          hindi:
            'फ़ोन की आख़िरी एक प्रतिशत बैटरी सबसे ज़्यादा चलती है, अब देख कमाल!',
        },
        {
          text: 'Exam se ek ghante pehle poora syllabus niptata hoon, yeh round kya cheez hai!',
          hindi:
            'एग्ज़ाम से एक घंटे पहले पूरा सिलेबस निपटाता हूँ, यह राउंड क्या चीज़ है!',
        },
        {
          text: 'Ab aayega asli jugaad comeback — seat belt baandh le bhai!',
          hindi: 'अब आएगा असली जुगाड़ कमबैक — सीट बेल्ट बाँध ले भाई!',
        },
        {
          text: 'Main girta zaroor hoon... lekin rukta kabhi nahi!',
          hindi: 'मैं गिरता जरूर हूँ... लेकिन रुकता कभी नहीं!',
          tags: ['accident', 'comeback', 'lowHealth'],
        },
      ],
      taunt: [
        {
          text: 'Bhai itna serious chehra mat bana, yeh fight hai viva exam nahi!',
          hindi: 'भाई इतना सीरियस चेहरा मत बना, यह फाइट है वाइवा एग्ज़ाम नहीं!',
        },
        {
          text: 'Mujhe dhundte reh jaoge aur round ka timer khatam ho jayega!',
          hindi: 'मुझे ढूँढते रह जाओगे और राउंड का टाइमर ख़त्म हो जाएगा!',
        },
        {
          text: 'Tere moves se tez toh hostel ka Wi-Fi password badal jaata hai!',
          hindi: 'तेरे मूव्स से तेज़ तो हॉस्टल का वाई-फाई पासवर्ड बदल जाता है!',
        },
        {
          text: 'Meri kismat bhi mujhe dekhkar ghabra jaati hai!',
          hindi: 'मेरी किस्मत भी मुझे देखकर घबरा जाती है!',
          tags: ['accident', 'taunt', 'dominating'],
        },
      ],
      victory: [
        {
          text: 'Haha! Bola tha na — pakadna mushkil hi nahi, poora namumkin hai!',
          hindi: 'हाहा! बोला था ना — पकड़ना मुश्किल ही नहीं, पूरा नामुमकिन है!',
        },
        {
          text: 'Ab jaa ke glucose pi le bhai, bohot gol-gol ghoom liya aaj!',
          hindi: 'अब जा के ग्लूकोज़ पी ले भाई, बहुत गोल-गोल घूम लिया आज!',
        },
        {
          text: 'Jeet gaya! Ab woh pachaas rupaye UPI kar de jaldi se!',
          hindi: 'जीत गया! अब वो पचास रुपये यूपीआई कर दे जल्दी से!',
        },
      ],
      defeat: [
        {
          text: 'Arre yaar, joote ka feeta khul gaya tha warna aaram se jeet gaya hota!',
          hindi:
            'अरे यार, जूते का फीता खुल गया था वरना आराम से जीत गया होता!',
        },
        {
          text: 'Cheating hai bhai! Is baar naya jugaad leke rematch mein aaunga!',
          hindi: 'चीटिंग है भाई! इस बार नया जुगाड़ लेके रीमैच में आऊँगा!',
        },
        {
          text: 'Theek hai yaar, aaj udhaar maaf! Par kal phir yahin milna!',
          hindi: 'ठीक है यार, आज उधार माफ़! पर कल फिर यहीं मिलना!',
        },
      ],
    },
  },
  {
    id: 'MNOJ',
    name: 'MNOJ',
    displayName: 'MNOJ',
    title: 'The Desi Powerhouse',
    gender: 'male',
    role: 'Heavy Powerhouse Veteran',
    style: 'Crushing Strikes · Iron Guard · Seismic Slams',
    personality:
      'Fearless, proud desi heavyweight with unmistakable Gurjar swagger, warm big-brother banter, and earth-shaking strikes.',
    hindiIntro: 'गुर्जर ही कह दे लाडला, बजरी माफिया! भारी वार और दमदार देसी स्वैग का असली बाहुबली।',
    mainMove: {
      id: 'gurjar_lariat',
      name: 'GURJAR LARIAT',
      subtitle: 'Heavyweight Sweeping Iron Clothesline',
      damage: 162,
      cooldown: 6.0,
      reachMultiplier: 1.36,
      knockbackX: 9.2,
      knockbackY: 3.6,
      vfxColor: 0xf97316,
      limb: 'rightFist',
    },
    megaMove: {
      id: 'mnoj_bhoochal_breaker',
      name: 'MNOJ BHOOCHAL BREAKER',
      subtitle: 'Earth-Shaking Seismic Ground Slam',
      vfxColor: 0xf97316,
      sfxStyle: 'quake',
      limb: 'special_fist',
    },
    specialName: 'MNOJ BHOOCHAL BREAKER',
    specialDamageRatio: 0.4,
    maxHealth: 2700,
    moveSpeed: 5.1,
    jumpForce: 10.0,
    punchDamage: 58,
    kickDamage: 80,
    comboDamage: 110,
    attackSpeed: 0.96,
    reach: 1.62,
    accentHex: '#ea580c',
    signatureDialogue: {
      text: 'Gurjjar hee khea de ladla, bajari mafiya!',
      hindi: 'गुर्जर ही कह दे लाडला, बजरी माफिया!',
      ttsHindi: 'गुरजर ही कह दे लाडला, बजरी माफिया!',
    },
    appearance: {
      heightScale: 1.12,
      shoulderScale: 1.22,
      torsoWidth: 1.16,
      waistWidth: 1.0,
      hipWidth: 1.04,
      limbThickness: 1.16,
      skinTone: 0xc98b5e,
      hairColor: 0x1c1714,
      hairStyle: 'short_beard',
      primaryColor: 0x3f6212,
      secondaryColor: 0x9a3412,
      accentColor: 0xfb923c,
      pantsColor: 0x27272a,
      shoeColor: 0x7c2d12,
      accessory: 'aviators',
      vfxColor: 0xf97316,
    },
    voice: { ...CONSISTENT_MALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Gurjjar hee khea de ladla, bajari mafiya!',
          hindi: 'गुर्जर ही कह दे लाडला, बजरी माफिया!',
          ttsHindi: 'गुरजर ही कह दे लाडला, बजरी माफिया!',
        },
        {
          text: 'Subah chaar baje doodh aur desi ghee pi ke aaya hoon — ab sambhal ja laadle!',
          hindi:
            'सुबह चार बजे दूध और देसी घी पी के आया हूँ — अब संभल जा लाडले!',
        },
        {
          text: 'Maidan mein utar gaya hoon, ab zameen hile toh shikayat mat karna!',
          hindi: 'मैदान में उतर गया हूँ, अब ज़मीन हिले तो शिकायत मत करना!',
        },
        {
          text: 'Bhai, baat kam kar... maidan mein aa!',
          hindi: 'भाई, बात कम कर... मैदान में आ!',
          tags: ['desi', 'entrance', 'matchStart'],
        },
      ],
      matchStart: [
        {
          text: 'Baatein badi shaandar karta hai laadle, ab zara haath bhi chala ke dikha!',
          hindi:
            'बातें बड़ी शानदार करता है लाडले, अब ज़रा हाथ भी चला के दिखा!',
        },
        {
          text: 'Chalo phir, akhade ka asli swaad aaj yahin chakhate hain!',
          hindi: 'चलो फिर, अखाड़े का असली स्वाद आज यहीं चखाते हैं!',
        },
        {
          text: 'Seedha khada reh laadle, mera pehla haath hi kaafi bhaari padega!',
          hindi: 'सीधा खड़ा रह लाडले, मेरा पहला हाथ ही काफ़ी भारी पड़ेगा!',
        },
      ],
      attack: [
        {
          text: 'Le laadle, seedha desi ghee wala bhaari haath!',
          hindi: 'ले लाडले, सीधा देसी घी वाला भारी हाथ!',
        },
        {
          text: 'Ek hi kaafi tha, par chalo pyaar se ek aur rakh lo!',
          hindi: 'एक ही काफ़ी था, पर चलो प्यार से एक और रख लो!',
        },
        {
          text: 'Dhamm! Aawaaz poori gali mein sunayi di hogi!',
          hindi: 'धम्म! आवाज़ पूरी गली में सुनाई दी होगी!',
        },
        {
          text: 'Hum desi hain, beta... jawab bhi desi denge!',
          hindi: 'हम देसी हैं, बेटा... जवाब भी देसी देंगे!',
          tags: ['desi', 'firstHit', 'heavyHit'],
        },
        {
          text: 'Seedhi baat, seedha hisaab!',
          hindi: 'सीधी बात, सीधा हिसाब!',
          tags: ['desi', 'heavyHit', 'dominating'],
        },
      ],
      combo: [
        {
          text: 'Ek bhaari, do bhaari, aur seedha zameen pe aaram karo laadle!',
          hindi: 'एक भारी, दो भारी, और सीधा ज़मीन पे आराम करो लाडले!',
        },
        {
          text: 'Asli taqat uchhal-kood mein nahi, seedhe damdaar vaar mein hoti hai!',
          hindi:
            'असली ताक़त उछल-कूद में नहीं, सीधे दमदार वार में होती है!',
        },
        {
          text: 'Purane khiladi se panga lene ka nateeja hamesha yahi hota hai laadle!',
          hindi:
            'पुराने खिलाड़ी से पंगा लेने का नतीजा हमेशा यही होता है लाडले!',
        },
      ],
      reaction: [
        {
          text: 'Hmm, theek tha laadle — par isse mera chashma tak nahi hila!',
          hindi: 'हम्म, ठीक था लाडले — पर इससे मेरा चश्मा तक नहीं हिला!',
        },
        {
          text: 'Josh achha hai beta, par ab asli taqat ka jawaab sun!',
          hindi: 'जोश अच्छा है बेटा, पर अब असली ताक़त का जवाब सुन!',
        },
        {
          text: 'Arre bas itna hi? Subah ka warm-up isse zyada tagda hota hai!',
          hindi: 'अरे बस इतना ही? सुबह का वॉर्म-अप इससे ज़्यादा तगड़ा होता है!',
        },
      ],
      special: [
        {
          text: 'Gurjjar hee khea de ladla, bajari mafiya!',
          hindi: 'गुर्जर ही कह दे लाडला, बजरी माफिया!',
          ttsHindi: 'गुरजर ही कह दे लाडला, बजरी माफिया!',
        },
        {
          text: 'Dharti sambhal le laadle — MANOJ BHOOCHAL BREAKER!',
          hindi: 'धरती संभाल ले लाडले — मनोज भूचाल ब्रेकर!',
        },
        {
          text: 'Ab seedha bhoochal aayega — BHOOCHAL BREAKER!',
          hindi: 'अब सीधा भूचाल आएगा — भूचाल ब्रेकर!',
        },
      ],
      comeback: [
        {
          text: 'Ab tak sirf aaram se khel raha tha laadle — ab asli zor dekh!',
          hindi: 'अब तक सिर्फ़ आराम से खेल रहा था लाडले — अब असली ज़ोर देख!',
        },
        {
          text: 'Sher thoda peeche hate toh chhalaang aur lambi hoti hai — sambhal ja!',
          hindi:
            'शेर थोड़ा पीछे हटे तो छलाँग और लंबी होती है — संभल जा!',
        },
        {
          text: 'Gurjar haar maanne walon mein se nahi hai laadle — ab dekh palatvaar!',
          hindi:
            'गुर्जर हार मानने वालों में से नहीं है लाडले — अब देख पलटवार!',
        },
        {
          text: 'Khet ki mitti mein pale hain... tere jaise bahut dekhe!',
          hindi: 'खेत की मिट्टी में पले हैं... तेरे जैसे बहुत देखे!',
          tags: ['desi', 'comeback', 'lowHealth'],
        },
      ],
      taunt: [
        {
          text: 'Itna uchhal kyun raha hai laadle? Zameen garam lag rahi hai kya?',
          hindi: 'इतना उछल क्यों रहा है लाडले? ज़मीन गरम लग रही है क्या?',
        },
        {
          text: 'Tera combo dekh ke mujhe dopahar ki neend aa rahi hai bhai!',
          hindi: 'तेरा कॉम्बो देख के मुझे दोपहर की नींद आ रही है भाई!',
        },
        {
          text: 'Thoda doodh badam pi ke aana agli baar, abhi bohot halka hai tu!',
          hindi: 'थोड़ा दूध बादाम पी के आना अगली बार, अभी बहुत हल्का है तू!',
        },
        {
          text: 'Itna mat akad, hawa nikal jaayegi!',
          hindi: 'इतना मत अकड़, हवा निकल जाएगी!',
          tags: ['desi', 'taunt', 'dominating'],
        },
      ],
      victory: [
        {
          text: 'Gurjjar hee khea de ladla, bajari mafiya! Shaant, solid, aur poori izzat ke saath jeet!',
          hindi:
            'गुर्जर ही कह दे लाडला, बजरी माफिया! शांत, सॉलिड, और पूरी इज़्ज़त के साथ जीत!',
          ttsHindi:
            'गुरजर ही कह दे लाडला, बजरी माफिया! शांत, सॉलिड, और पूरी इज़्ज़त के साथ जीत!',
        },
        {
          text: 'Bola tha na laadle — paanch minute bhi nahi lage. Agla bulao!',
          hindi: 'बोला था ना लाडले — पाँच मिनट भी नहीं लगे। अगला बुलाओ!',
        },
        {
          text: 'Ab jaa ke thoda aaram kar aur desi ghee ke parathe kha ke wapas aana!',
          hindi:
            'अब जा के थोड़ा आराम कर और देसी घी के पराठे खा के वापस आना!',
        },
      ],
      defeat: [
        {
          text: 'Waah laadle! Maan gaye, aaj tu poori taiyari karke aaya tha!',
          hindi: 'वाह लाडले! मान गए, आज तू पूरी तैयारी करके आया था!',
        },
        {
          text: 'Chalo, aaj tune dil jeet liya — par rematch mein poora hisaab hoga!',
          hindi:
            'चलो, आज तूने दिल जीत लिया — पर रीमैच में पूरा हिसाब होगा!',
        },
        {
          text: 'Achha khela bhai! Agli baar double zor ke saath maidan mein milenge!',
          hindi:
            'अच्छा खेला भाई! अगली बार डबल ज़ोर के साथ मैदान में मिलेंगे!',
        },
      ],
    },
  },
  {
    id: 'BALLU MAMA',
    name: 'BALLU MAMA',
    displayName: 'BALLU MAMA',
    title: 'The Desi Otaku Mama',
    gender: 'male',
    role: 'Unpredictable Wildcard Tactician',
    style: 'Feint-Step Combos · Surprise Counters · Plot-Twist Finishers',
    personality:
      'Energetic, mischievous desi uncle-bro who binged every anime & monster show ever made and turns every fight into a hilarious plot twist.',
    hindiIntro:
      'सारे एनिमे और पोकेमोन देख रखे हैं। कब कौन सा अटैक लगाऊँगा पता भी नहीं चलेगा।',
    mainMove: {
      id: 'mama_surprise_palm',
      name: 'MAMA SURPRISE PALM',
      subtitle: 'Unpredictable Feint-Step Double Palm Strike',
      damage: 152,
      cooldown: 5.3,
      reachMultiplier: 1.4,
      knockbackX: 8.2,
      knockbackY: 3.4,
      vfxColor: 0x6366f1,
      limb: 'combo_dual',
    },
    megaMove: {
      id: 'ballu_mama_plot_twist',
      name: 'BALLU MAMA PLOT TWIST',
      subtitle: 'Unpredictable Triple-Feint Meteor Dropkick',
      vfxColor: 0x818cf8,
      sfxStyle: 'plot_twist',
      limb: 'special_kick',
    },
    specialName: 'BALLU MAMA PLOT TWIST',
    specialDamageRatio: 0.4,
    maxHealth: 2520,
    moveSpeed: 6.1,
    jumpForce: 11.1,
    punchDamage: 52,
    kickDamage: 78,
    comboDamage: 106,
    attackSpeed: 1.14,
    reach: 1.56,
    accentHex: '#6366f1',
    signatureDialogue: {
      text: 'Saare anime aur Pokemon dekh rakhe hain. Kab kaun sa attack lagaunga pata bhi nahi chalega.',
      hindi:
        'सारे एनिमे और पोकेमोन देख रखे हैं। कब कौन सा अटैक लगाऊँगा पता भी नहीं चलेगा।',
    },
    appearance: {
      heightScale: 1.04,
      shoulderScale: 1.07,
      torsoWidth: 1.03,
      waistWidth: 0.91,
      hipWidth: 0.96,
      limbThickness: 1.02,
      skinTone: 0xd79f74,
      hairColor: 0x16141a,
      hairStyle: 'pompadour_crest',
      primaryColor: 0x312e81,
      secondaryColor: 0x18181b,
      accentColor: 0xf59e0b,
      pantsColor: 0x1e1b4b,
      shoeColor: 0x6366f1,
      accessory: 'arcade_scarf',
      vfxColor: 0x818cf8,
    },
    voice: { ...CONSISTENT_MALE_VOICE },
    dialogues: {
      intro: [
        {
          text: 'Saare anime aur Pokemon dekh rakhe hain. Kab kaun sa attack lagaunga pata bhi nahi chalega.',
          hindi:
            'सारे एनिमे और पोकेमोन देख रखे हैं। कब कौन सा अटैक लगाऊँगा पता भी नहीं चलेगा।',
        },
        {
          text: 'Aaja bhanje! Mama ka naya season aaj live release ho raha hai!',
          hindi:
            'आजा भांजे! मामा का नया सीज़न आज लाइव रिलीज़ हो रहा है!',
        },
        {
          text: 'Subah chai ke saath chaar episode khatam kiye hain — ab tera chapter close!',
          hindi:
            'सुबह चाय के साथ चार एपिसोड ख़त्म किए हैं — अब तेरा चैप्टर क्लोज़!',
        },
        {
          text: 'Beta, tera muqabla mama se hai... koi cartoon nahi!',
          hindi: 'बेटा, तेरा मुकाबला मामा से है... कोई cartoon नहीं!',
          tags: ['anime', 'entrance', 'matchStart'],
        },
        {
          text: 'Darshil beta, tension mat le... mama aa gaye!',
          hindi: 'Darshil बेटा, tension मत ले... मामा आ गए!',
          tags: ['darshilLink', 'entrance', 'matchStart'],
        },
      ],
      matchStart: [
        {
          text: 'Oye, opening song skip mat karna — pehla mukka wahin se aayega!',
          hindi:
            'ओये, ओपनिंग सॉन्ग स्किप मत करना — पहला मुक्का वहीं से आएगा!',
        },
        {
          text: 'Guess kar left aayega ya right! Spoiler alert — dono lagne wale hain!',
          hindi:
            'गेस कर लेफ्ट आएगा या राइट! स्पॉयलर अलर्ट — दोनों लगने वाले हैं!',
        },
        {
          text: 'Chalo shuru karte hain! Aaj ka boss fight bilkul out of syllabus hai!',
          hindi:
            'चलो शुरू करते हैं! आज का बॉस फाइट बिल्कुल आउट ऑफ़ सिलेबस है!',
        },
      ],
      attack: [
        {
          text: 'Surprise punch! Yeh wala secret move tha!',
          hindi: 'सरप्राइज़ पंच! यह वाला सीक्रेट मूव था!',
        },
        {
          text: 'Left dikha ke right — kaisa laga mama ka plot twist?',
          hindi: 'लेफ्ट दिखा के राइट — कैसा लगा मामा का प्लॉट ट्विस्ट?',
        },
        {
          text: 'Ek aur special vaar, bina kisi warning ke!',
          hindi: 'एक और स्पेशल वार, बिना किसी वॉर्निंग के!',
        },
      ],
      combo: [
        {
          text: 'Ek, do, teen — yeh hai mama ka triple-element combo!',
          hindi: 'एक, दो, तीन — यह है मामा का ट्रिपल-एलिमेंट कॉम्बो!',
        },
        {
          text: 'Pehla punch, doosri kick, aur teesra full suspense dhamaka!',
          hindi: 'पहला पंच, दूसरी किक, और तीसरा फुल सस्पेंस धमाका!',
        },
        {
          text: 'Abhi toh sirf trailer dikhaya hai, poori picture abhi baaki hai!',
          hindi: 'अभी तो सिर्फ़ ट्रेलर दिखाया है, पूरी पिक्चर अभी बाकी है!',
        },
      ],
      reaction: [
        {
          text: 'Arre waah! Badhiya shot tha, par mere paas abhi doosra form baaki hai!',
          hindi:
            'अरे वाह! बढ़िया शॉट था, पर मेरे पास अभी दूसरा फ़ॉर्म बाकी है!',
        },
        {
          text: 'Achha, filler episode wala punch maar diya! Ab main episode dekh!',
          hindi:
            'अच्छा, फ़िलर एपिसोड वाला पंच मार दिया! अब मेन एपिसोड देख!',
        },
        {
          text: 'Thoda zor aur laga bhai, itne mein toh mama ki chai bhi nahi chhalki!',
          hindi:
            'थोड़ा ज़ोर और लगा भाई, इतने में तो मामा की चाय भी नहीं छलकी!',
        },
      ],
      special: [
        {
          text: 'Saare anime aur Pokemon dekh rakhe hain. Kab kaun sa attack lagaunga pata bhi nahi chalega.',
          hindi:
            'सारे एनिमे और पोकेमोन देख रखे हैं। कब कौन सा अटैक लगाऊँगा पता भी नहीं चलेगा।',
        },
        {
          text: 'Ab dekh aakhiri episode ka cliffhanger — BALLU MAMA PLOT TWIST!',
          hindi:
            'अब देख आख़िरी एपिसोड का क्लिफ़हैंगर — बल्लू मामा प्लॉट ट्विस्ट!',
        },
        {
          text: 'Guard todne wala secret technique — BALLU MAMA PLOT TWIST!',
          hindi:
            'गार्ड तोड़ने वाला सीक्रेट टेक्नीक — बल्लू मामा प्लॉट ट्विस्ट!',
        },
        {
          text: 'Aaj toh mama ka Pokémon mode ON hai!',
          hindi: 'आज तो मामा का Pokémon mode ON है!',
          tags: ['anime', 'pokemon', 'special'],
        },
      ],
      comeback: [
        {
          text: 'Hero ki entry hamesha aakhiri minute mein hoti hai — ab dekh mama ka comeback!',
          hindi:
            'हीरो की एंट्री हमेशा आख़िरी मिनट में होती है — अब देख मामा का कमबैक!',
        },
        {
          text: 'Power bar kam hua hai, dimaag ka turbo mode ab on hua hai!',
          hindi: 'पावर बार कम हुआ है, दिमाग का टर्बो मोड अब ऑन हुआ है!',
        },
        {
          text: 'Abhi game palatne wala hai, bas aankhein mat jhapkana!',
          hindi: 'अभी गेम पलटने वाला है, बस आँखें मत झपकाना!',
        },
        {
          text: 'Arre beta, mama abhi baaki hain!',
          hindi: 'अरे बेटा, मामा अभी बाकी हैं!',
          tags: ['comeback', 'lowHealth'],
        },
      ],
      taunt: [
        {
          text: 'Arre bhai itna predictable mat ban, tera agla move main kal hi dekh chuka hoon!',
          hindi:
            'अरे भाई इतना प्रेडिक्टेबल मत बन, तेरा अगला मूव मैं कल ही देख चुका हूँ!',
        },
        {
          text: 'Mama se panga lene se pehle kam se kam paanch-sau episode dekh ke aana tha!',
          hindi:
            'मामा से पंगा लेने से पहले कम से कम पाँच सौ एपिसोड देख के आना था!',
        },
        {
          text: 'Tera guard itna slow khulta hai jaise purane TV ka remote!',
          hindi: 'तेरा गार्ड इतना स्लो खुलता है जैसे पुराने टीवी का रिमोट!',
        },
      ],
      victory: [
        {
          text: 'Bola tha na — kab kaun sa attack lagega pata bhi nahi chalega! Mama jeet gaya!',
          hindi:
            'बोला था ना — कब कौन सा अटैक लगेगा पता भी नहीं चलेगा! मामा जीत गया!',
        },
        {
          text: 'To be continued in next season! Ab jaa ke thoda aaram kar le!',
          hindi:
            'नेक्स्ट सीज़न में फिर मिलेंगे! अब जा के थोड़ा आराम कर ले!',
        },
        {
          text: 'Happy ending ho gayi bhai — aur saare points mama ke naam!',
          hindi: 'हैप्पी एंडिंग हो गई भाई — और सारे पॉइंट्स मामा के नाम!',
        },
        {
          text: 'Mama ka experience hai beta... Google par nahi milega!',
          hindi: 'मामा का experience है बेटा... Google पर नहीं मिलेगा!',
          tags: ['victory', 'dominating'],
        },
      ],
      defeat: [
        {
          text: 'Arre waah! Tune toh secret ending unlock kar li — maan gaya yaar!',
          hindi: 'अरे वाह! तूने तो सीक्रेट एंडिंग अनलॉक कर ली — मान गया यार!',
        },
        {
          text: 'Yeh bas part one tha! Part two mein mama naya attack leke aayega!',
          hindi: 'यह बस पार्ट वन था! पार्ट टू में मामा नया अटैक लेके आएगा!',
        },
        {
          text: 'Chai thandi hone se pehle ek aur rematch laga, abhi asli form baaki hai!',
          hindi:
            'चाय ठंडी होने से पहले एक और रीमैच लगा, अभी असली फ़ॉर्म बाकी है!',
        },
      ],
    },
  },
];

export const FIGHTER_MAP: Record<FighterId, FighterConfig> = FIGHTERS.reduce(
  (acc, fighter) => {
    acc[fighter.id] = fighter;
    return acc;
  },
  {} as Record<FighterId, FighterConfig>,
);

export const FIGHTER_IDS: FighterId[] = FIGHTERS.map((f) => f.id);
