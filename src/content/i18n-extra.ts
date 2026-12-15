/**
 * @module content/i18n-extra
 * Extended natural student-friendly Hindi strings for FAQ answers, Audience Lens
 * doors, Hero audience sublines, and Speak Booth chrome. Every Hindi string
 * carries a `// hi-review` comment for human review before deploy.
 */
import type { Audience } from './programs';

/** Translated FAQ answers keyed by FAQ item ID. */
export const FAQ_ANSWERS_HI: Readonly<Record<string, string>> = {
  'is-it-free':
    'हाँ। InteractUp से जुड़ना 100% फ्री है — इसमें WhatsApp कम्युनिटी, वीकली फ्लुएंसी बैच, वीकेंड स्पीकिंग और सॉफ्ट-स्किल कॉम्पिटिशन, मॉक इंटरव्यू, CV रिव्यू और इंडस्ट्री लीडर सेशंस सब शामिल हैं।', // hi-review
  'who-can-join':
    'हर स्ट्रीम के स्टूडेंट्स (इंजीनियरिंग, मेडिकल, लॉ, मैनेजमेंट, कॉमर्स, आर्ट्स और साइंस), वर्किंग प्रोफेशनल्स और भारत व विदेश के शुरुआती फाउंडर्स जुड़ सकते हैं।', // hi-review
  'need-experience':
    'नहीं। InteractUp का मोटो है — "शुरू करने के लिए परफेक्ट होना ज़रूरी नहीं, पर कमाल करने के लिए शुरू करना ज़रूरी है।" नए मेंबर्स सेफ पीयर सर्कल्स, 4-पर्सन फ्लुएंसी कोचिंग और 30-सेकंड प्रैक्टिस से शुरू करते हैं।', // hi-review
  'which-cities':
    'सभी ऑनलाइन प्रोग्राम्स और Unstop कॉम्पिटिशन पूरे भारत के मेंबर्स के लिए खुले हैं। लाइव प्रोजेक्ट्स 5 बड़े शहरों — दिल्ली NCR, मुंबई, बेंगलुरु, पुणे और कोलकाता — के साथ Tier-2/3 हब्स और 45+ कैंपस चैप्टर्स में चल चुके हैं।', // hi-review
  'campus-chapter':
    'इस पेज के कॉलेज सेक्शन या WhatsApp के ज़रिए InteractUp टीम से जुड़ें। ऑफिशियल चैप्टर्स को कैंपस कॉम्पिटिशन, R&D इंटीग्रेशन, लाइव इंडस्ट्री प्रोजेक्ट्स, इंटर्नशिप और ग्लोबल डेलीगेशन मिलते हैं।', // hi-review
  'brand-partners':
    'ब्रांड्स 45+ चैप्टर्स में मिस्ट्री, फिक्स्ड-एसेट व स्टॉक ऑडिट, यूथ रिसर्च, कैंपस एक्टिवेशन, Unstop कॉम्पिटिशन या इंटर्नशिप के लिए पार्टनर्स सेक्शन के प्रोजेक्ट ब्रीफ बिल्डर का इस्तेमाल कर सकते हैं।', // hi-review
  'how-to-join':
    'ऑफिशियल InteractUp WhatsApp कम्युनिटी जॉइन करें और स्टूडेंट्स या जॉइन सेक्शन में दिया मेंबर साइन-अप फॉर्म भरें। आप अभी इसी पेज पर 7 भारतीय भाषाओं में 30-सेकंड स्पीक बूथ भी आज़मा सकते हैं।', // hi-review
};

/** Translated Audience Lens door copy and controls. */
export const AUDIENCE_LENS_HI: {
  readonly doors: Readonly<Record<Audience, { readonly label: string; readonly promise: string }>>;
  readonly cueIdle: string;
  readonly cueActive: string;
  readonly resetLabel: string;
} = {
  doors: {
    student: {
      label: 'स्टूडेंट', // hi-review
      promise: 'फ्री स्पीकिंग प्रैक्टिस, कोचिंग और नेशनल कॉम्पिटिशन।', // hi-review
    },
    college: {
      label: 'कॉलेज', // hi-review
      promise: 'ऑफिशियल कैंपस चैप्टर, लाइव प्रोजेक्ट्स और डेलीगेशन।', // hi-review
    },
    company: {
      label: 'कंपनी', // hi-review
      promise: 'पैन-इंडिया ऑडिट, यूथ रिसर्च और कैंपस एक्टिवेशन।', // hi-review
    },
    founder: {
      label: 'फाउंडर', // hi-review
      promise: 'आइडिया प्रोटोटाइप करें, पिच करें और बिल्डर्स से जुड़ें।', // hi-review
    },
  },
  cueIdle: 'मेरे लिए पेज सजाएं →', // hi-review
  cueActive: 'पेज आपके लिए तैयार →', // hi-review
  resetLabel: 'डिफ़ॉल्ट व्यू पर लौटें', // hi-review
};

/** Translated hero sublines shown when an audience door is selected. */
export const HERO_SUBLINES_HI: Readonly<Record<Audience, string>> = {
  student: '45+ कैंपस में फ्री स्पीकिंग शोकेस, मॉक इंटरव्यू, फ्लुएंसी कोचिंग और लाइव प्रोजेक्ट्स।', // hi-review
  college:
    'कॉम्पिटिशन, R&D इंटीग्रेशन, लाइव प्रोजेक्ट्स और ग्लोबल डेलीगेशन के लिए ऑफिशियल InteractUp चैप्टर शुरू करें।', // hi-review
  company: '6,000+ मेंबर्स के साथ पैन-इंडिया ऑडिट, यूथ रिसर्च, कैंपस एक्टिवेशन और मैनेज्ड कॉम्पिटिशन चलाएं।', // hi-review
  founder:
    'Blueprint Syndicate में प्रोटोटाइप करें, Start-Up Group में पिच करें और Connect Circle में साथी पाएं।', // hi-review
};

/** Translated Speak Booth UI chrome strings. */
export interface BoothChromeStrings {
  readonly newTopic: string;
  readonly startMic: string;
  readonly startChallenge: string;
  readonly typeInstead: string;
  readonly liveTranscript: string;
  readonly transcriptPlaceholder: string;
  readonly finishScore: string;
  readonly countdownHint: string;
  readonly privacy: string;
}

/** English + Hindi Speak Booth chrome dictionary. */
export const BOOTH_CHROME: Readonly<Record<'en' | 'hi', BoothChromeStrings>> = {
  en: {
    newTopic: 'New topic',
    startMic: 'Start 30s mic challenge',
    startChallenge: 'Start speaking challenge',
    typeInstead: 'Type instead',
    liveTranscript: 'Live transcript',
    transcriptPlaceholder:
      'Your live transcript appears here as you speak (or switch to typed mode anytime).',
    finishScore: 'Finish & score now',
    countdownHint: 'Take a breath — your mic goes live on zero.',
    privacy:
      'Your voice never leaves your browser. Only the text of what you said is sent for feedback, and nothing is stored.',
  },
  hi: {
    newTopic: 'नया टॉपिक', // hi-review
    startMic: '30 सेकंड माइक चैलेंज शुरू करें', // hi-review
    startChallenge: 'स्पीकिंग चैलेंज शुरू करें', // hi-review
    typeInstead: 'टाइप करके जवाब दें', // hi-review
    liveTranscript: 'लाइव ट्रांसक्रिप्ट', // hi-review
    transcriptPlaceholder: 'जैसे ही आप बोलेंगे, यहाँ लाइव टेक्स्ट दिखेगा (या कभी भी टाइप मोड चुनें)।', // hi-review
    finishScore: 'पूरा करें और स्कोर देखें', // hi-review
    countdownHint: 'गहरी सांस लें — शून्य पर माइक चालू होगा।', // hi-review
    privacy:
      'आपकी आवाज़ कभी ब्राउज़र से बाहर नहीं जाती। केवल टेक्स्ट फीडबैक के लिए भेजा जाता है और कुछ भी सेव नहीं होता।', // hi-review
  },
};
