/**
 * @module core/card-i18n
 * Native-script headers, weekly stage labels, topic lines, and bundled Noto Sans
 * font metadata for multilingual `/api/card` and `/api/card.png` score cards.
 */
import type { BoothLangCode } from './booth-lang';
import type { TopicCategory } from './topics';

/** Bundled font and localized text metadata for one share-card language. */
export interface CardLocaleMeta {
  readonly code: BoothLangCode;
  readonly fontFamily: string;
  readonly fontFile: string | null;
  readonly header: string;
  readonly weekPrefix: string;
  readonly categoryPrompts: Readonly<Record<TopicCategory, string>>;
}

const EN_CATS: Readonly<Record<TopicCategory, string>> = {
  'Stage & Fear': 'Stage & Fear',
  Leadership: 'Leadership',
  'Campus Life': 'Campus Life',
  "India's Future": "India's Future",
  'Debate Motion': 'Debate Motion',
};

/** Localized card strings and Noto Sans font mapping for all 7 Speak Booth languages. */
export const CARD_LOCALES: Readonly<Record<BoothLangCode, CardLocaleMeta>> = {
  'en-IN': {
    code: 'en-IN',
    fontFamily: 'Inter Tight',
    fontFile: null,
    header: 'I took the 30-second InteractUp Speak Booth',
    weekPrefix: 'InteractUp Speak Booth',
    categoryPrompts: EN_CATS,
  },
  'hi-IN': {
    code: 'hi-IN',
    fontFamily: 'Noto Sans Devanagari',
    fontFile: 'noto-devanagari-700.ttf',
    header: '30-सेकंड InteractUp स्पीक बूथ पूरा किया',
    weekPrefix: 'हिन्दी स्पीक बूथ',
    categoryPrompts: {
      'Stage & Fear': 'मंच और आत्मविश्वास — बिना रुके 30 सेकंड बोलें',
      Leadership: 'लीडरशिप — अपनी बात साफ और दमदार रखें',
      'Campus Life': 'कैंपस लाइफ — अपने कॉलेज के अनुभव साझा करें',
      "India's Future": 'भारत का भविष्य — युवाओं के नए विचार',
      'Debate Motion': 'डिबेट मंच — अपना पक्ष मजबूती से रखें',
    },
  },
  'ta-IN': {
    code: 'ta-IN',
    fontFamily: 'Noto Sans Tamil',
    fontFile: 'noto-tamil-700.ttf',
    header: '30-வினாடி InteractUp பேச்சு மேடை நிறைவு',
    weekPrefix: 'தமிழ் பேச்சு மேடை',
    categoryPrompts: {
      'Stage & Fear': 'மேடைத் துணிச்சல் — 30 வினாடிகளில் தன்னம்பிக்கை',
      Leadership: 'தலைமைத்துவம் — தெளிவான கருத்துப் பகிர்வு',
      'Campus Life': 'கல்லூரி வாழ்க்கை — மாணவர் அனுபவங்கள்',
      "India's Future": 'இந்தியாவின் எதிர்காலம் — இளைஞர் பார்வை',
      'Debate Motion': 'விவாத மேடை — வலுவான வாதம்',
    },
  },
  'te-IN': {
    code: 'te-IN',
    fontFamily: 'Noto Sans Telugu',
    fontFile: 'noto-telugu-700.ttf',
    header: '30-సెకన్ల InteractUp స్పీక్ బూత్ పూర్తి',
    weekPrefix: 'తెలుగు స్పీక్ బూత్',
    categoryPrompts: {
      'Stage & Fear': 'వేదిక ధైర్యం — 30 సెకన్లలో ఆత్మవిశ్వాసం',
      Leadership: 'నాయకత్వం — స్పష్టమైన ఆలోచనల వ్యక్తీకరణ',
      'Campus Life': 'క్యాంపస్ జీవితం — విద్యార్థి అనుభవాలు',
      "India's Future": 'భారత భవిష్యత్తు — యువత ఆలోచనలు',
      'Debate Motion': 'చర్చా వేదిక — బలమైన వాదన',
    },
  },
  'bn-IN': {
    code: 'bn-IN',
    fontFamily: 'Noto Sans Bengali',
    fontFile: 'noto-bengali-700.ttf',
    header: '৩০-সেকেন্ডের InteractUp স্পিক বুথ সম্পূর্ণ',
    weekPrefix: 'বাংলা স্পিক বুথ',
    categoryPrompts: {
      'Stage & Fear': 'মঞ্চের আত্মবিশ্বাস — ৩০ সেকেন্ডে স্পষ্ট বক্তব্য',
      Leadership: 'নেতৃত্ব — নিজের মতামত দৃঢ়ভাবে প্রকাশ',
      'Campus Life': 'ক্যাম্পাস জীবন — কলেজ জীবনের অভিজ্ঞতা',
      "India's Future": 'ভারতের ভবিষ্যৎ — তরুণ প্রজন্মের ভাবনা',
      'Debate Motion': 'বিতর্ক মঞ্চ — যুক্তিপূর্ণ উপস্থাপনা',
    },
  },
  'mr-IN': {
    code: 'mr-IN',
    fontFamily: 'Noto Sans Devanagari',
    fontFile: 'noto-devanagari-700.ttf',
    header: '30-सेकंदांचा InteractUp स्पीक बूथ पूर्ण',
    weekPrefix: 'मराठी स्पीक बूथ',
    categoryPrompts: {
      'Stage & Fear': 'मंच आणि आत्मविश्वास — 30 सेकंदांत स्पष्ट विचार',
      Leadership: 'नेतृत्व — प्रभावी आणि ठाम मांडणी',
      'Campus Life': 'कॅम्पस जीवन — महाविद्यालयीन अनुभव',
      "India's Future": 'भारताचे भविष्य — तरुणांचे नवे विचार',
      'Debate Motion': 'वादविवाद मंच — आपली बाजू ठामपणे मांडा',
    },
  },
  'kn-IN': {
    code: 'kn-IN',
    fontFamily: 'Noto Sans Kannada',
    fontFile: 'noto-kannada-700.ttf',
    header: '30-ಸೆಕೆಂಡ್ InteractUp ಸ್ಪೀಕ್ ಬೂತ್ ಪೂರ್ಣ',
    weekPrefix: 'ಕನ್ನಡ ಸ್ಪೀಕ್ ಬೂತ್',
    categoryPrompts: {
      'Stage & Fear': 'ವೇದಿಕೆ ಆತ್ಮವಿಶ್ವಾಸ — 30 ಸೆಕೆಂಡ್ ಸ್ಪಷ್ಟ ಮಾತು',
      Leadership: 'ನಾಯಕತ್ವ — ಪ್ರಭಾವಶಾಲಿ ವಿಚಾರ ಮಂಡನೆ',
      'Campus Life': 'ಕ್ಯಾಂಪಸ್ ಜೀವನ — ಕಾಲೇಜು ಅನುಭವಗಳು',
      "India's Future": 'ಭಾರತದ ಭವಿಷ್ಯ — ಯುವಕರ ಹೊಸ ಆಲೋಚನೆ',
      'Debate Motion': 'ಚರ್ಚಾ ವೇದಿಕೆ — ಬಲವಾದ ವಾದ ಮಂಡನೆ',
    },
  },
};

/** Returns the localized card metadata for `lang` (defaults to `en-IN`). */
export function getCardLocale(lang?: BoothLangCode): CardLocaleMeta {
  return CARD_LOCALES[lang ?? 'en-IN'];
}
