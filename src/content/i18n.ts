/**
 * @module content/i18n
 * Typed English + natural student-friendly Hindi UI chrome strings.
 * Programme and competition names stay in English. Every Hindi string carries
 * a `// hi-review` comment for human review before deploy.
 */

/** Supported UI chrome languages. */
export type UiLang = 'en' | 'hi';

/** Complete set of translatable UI chrome keys. Missing keys fail typecheck. */
export interface UiStrings {
  readonly nav: Readonly<Record<string, string>>;
  readonly appBar: {
    readonly navLabel: string;
    readonly home: string;
    readonly booth: string;
    readonly programmes: string;
    readonly find: string;
    readonly join: string;
  };
  readonly findLabel: string;
  readonly heroKickerMain: string;
  readonly heroKickerSub: string;
  readonly heroQuote: string;
  readonly heroTitleLead: string;
  readonly heroTitleAccent: string;
  readonly heroMission: string;
  readonly heroCtaJoin: string;
  readonly heroCtaBooth: string;
  readonly heroCtaTour: string;
  readonly lensEyebrow: string;
  readonly lensTitle: string;
  readonly lensIntro: string;
  readonly sections: Readonly<
    Record<string, { readonly eyebrow: string; readonly title: string; readonly intro: string }>
  >;
  readonly faqEyebrow: string;
  readonly faqTitle: string;
  readonly faqIntro: string;
  readonly faqQuestions: Readonly<Record<string, string>>;
  readonly footerKicker: string;
  readonly footerCta: string;
  readonly footerPartner: string;
}

const EN: UiStrings = {
  nav: {
    '#lens': 'For You',
    '#booth': 'Speak Booth',
    '#programmes': 'Programmes',
    '#competitions': 'Competitions',
    '#colleges': 'Colleges',
    '#partners': 'Partners',
    '#founders': 'Founders',
    '#join': 'Join',
  },
  appBar: {
    navLabel: 'Quick navigation',
    home: 'Home',
    booth: 'Booth',
    programmes: 'Programmes',
    find: 'Find',
    join: 'Join',
  },
  findLabel: 'Find',
  heroKickerMain: 'Free · Public speaking & leadership',
  heroKickerSub: 'Pan-India',
  heroQuote: "You don't have to be great to start, but you have to start to be great.",
  heroTitleLead: 'Start to be',
  heroTitleAccent: 'great.',
  heroMission:
    'A 100% free global public speaking and leadership community for students of every discipline, working professionals and founders.',
  heroCtaJoin: 'Join free on WhatsApp',
  heroCtaBooth: 'Test your speaking in 30 s →',
  heroCtaTour: 'Take the 60-s tour',
  lensEyebrow: 'Choose your path',
  lensTitle: 'Who are you?',
  lensIntro: 'Pick your role to tailor the page around what matters most to you.',
  sections: {
    booth: {
      eyebrow: 'Signature Experience',
      title: 'The Speak Booth',
      intro: 'Take the mic for 30 seconds on an impromptu topic and get instant feedback.',
    },
    programmes: {
      eyebrow: '13 Specialised Ecosystems',
      title: 'Explore Programmes',
      intro: 'Filter every InteractUp initiative by track or audience and apply directly.',
    },
    circle: {
      eyebrow: '3-Question Match',
      title: 'Find Your Circle',
      intro: 'Answer three quick questions to discover your top three InteractUp programmes.',
    },
    competitions: {
      eyebrow: 'Open on Unstop',
      title: 'Live Competitions',
      intro:
        'National hackathons, debates, valuation challenges and co-founder tracks open right now.',
    },
    colleges: {
      eyebrow: 'For Colleges & Institutions',
      title: 'Build an Official Campus Chapter',
      intro:
        'Bring competitions, live projects, internships and global delegations to your campus.',
    },
    partners: {
      eyebrow: 'For Brands & Partners',
      title: 'Partner With InteractUp',
      intro:
        'Pan-India field execution, youth research, campus activations and managed competitions across 45+ chapters.',
    },
    founders: {
      eyebrow: 'For Founders & Communities',
      title: 'From First Idea to Funding Arena',
      intro: 'Build, test, pitch and grow alongside ambitious peers and early-stage builders.',
    },
  },
  faqEyebrow: 'Common Questions',
  faqTitle: 'Asked often',
  faqIntro:
    "Direct answers from InteractUp's real community guidelines, programmes and partnership process.",
  faqQuestions: {
    'is-it-free': 'Is InteractUp really free to join?',
    'who-can-join': 'Who can join InteractUp?',
    'need-experience': 'Do I need prior public speaking experience?',
    'which-cities': 'Which cities is InteractUp active in?',
    'campus-chapter': 'How do I start an official campus chapter?',
    'brand-partners': 'How can companies and brands partner with InteractUp?',
    'how-to-join': 'How do I sign up and get started today?',
  },
  footerKicker: 'Application Portal · 100% Free',
  footerCta: 'Join Free on WhatsApp',
  footerPartner: 'Partner with us →',
};

const HI: UiStrings = {
  nav: {
    '#lens': 'आपके लिए', // hi-review
    '#booth': 'स्पीक बूथ', // hi-review
    '#programmes': 'प्रोग्राम्स', // hi-review
    '#competitions': 'कॉम्पिटिशन', // hi-review
    '#colleges': 'कॉलेज', // hi-review
    '#partners': 'पार्टनर्स', // hi-review
    '#founders': 'फाउंडर्स', // hi-review
    '#join': 'जुड़ें', // hi-review
  },
  appBar: {
    navLabel: 'त्वरित नेविगेशन', // hi-review
    home: 'होम', // hi-review
    booth: 'बूथ', // hi-review
    programmes: 'प्रोग्राम्स', // hi-review
    find: 'खोजें', // hi-review
    join: 'जुड़ें', // hi-review
  },
  findLabel: 'खोजें', // hi-review
  heroKickerMain: 'मुफ़्त · पब्लिक स्पीकिंग और लीडरशिप', // hi-review
  heroKickerSub: 'पूरे भारत में', // hi-review
  heroQuote: 'शुरू करने के लिए परफेक्ट होना ज़रूरी नहीं, पर कमाल करने के लिए शुरू करना ज़रूरी है।', // hi-review
  heroTitleLead: 'शुरू करो,', // hi-review
  heroTitleAccent: 'कमाल करो।', // hi-review
  heroMission:
    'हर स्ट्रीम के स्टूडेंट्स, वर्किंग प्रोफेशनल्स और फाउंडर्स के लिए 100% फ्री पब्लिक स्पीकिंग और लीडरशिप कम्युनिटी।', // hi-review
  heroCtaJoin: 'WhatsApp पर फ्री जुड़ें', // hi-review
  heroCtaBooth: '30 सेकंड में बोलकर देखें →', // hi-review
  heroCtaTour: '60-सेकंड का टूर लें', // hi-review
  lensEyebrow: 'अपना रास्ता चुनें', // hi-review
  lensTitle: 'आप कौन हैं?', // hi-review
  lensIntro: 'अपना रोल चुनें और अपने काम की चीज़ें सबसे ऊपर देखें।', // hi-review
  sections: {
    booth: {
      eyebrow: 'खास अनुभव', // hi-review
      title: 'स्पीक बूथ', // hi-review
      intro: 'किसी भी टॉपिक पर 30 सेकंड बोलें और तुरंत फीडबैक पाएं।', // hi-review
    },
    programmes: {
      eyebrow: '13 खास इकोसिस्टम', // hi-review
      title: 'सारे प्रोग्राम्स देखें', // hi-review
      intro: 'अपने हिसाब से InteractUp के प्रोग्राम्स फिल्टर करें और सीधे अप्लाई करें।', // hi-review
    },
    circle: {
      eyebrow: '3-सवाल वाला मैच', // hi-review
      title: 'अपना सर्कल खोजें', // hi-review
      intro: 'तीन आसान सवालों का जवाब दें और अपने लिए बेस्ट 3 प्रोग्राम्स जानें।', // hi-review
    },
    competitions: {
      eyebrow: 'Unstop पर लाइव', // hi-review
      title: 'लाइव कॉम्पिटिशन', // hi-review
      intro: 'नेशनल हैकाथॉन, डिबेट, वैल्युएशन चैलेंज और को-फाउंडर ट्रैक्स अभी ओपन हैं।', // hi-review
    },
    colleges: {
      eyebrow: 'कॉलेज और संस्थानों के लिए', // hi-review
      title: 'अपने कॉलेज में चैप्टर शुरू करें', // hi-review
      intro: 'अपने कैंपस में कॉम्पिटिशन, लाइव प्रोजेक्ट्स, इंटर्नशिप और ग्लोबल डेलीगेशन लाएं।', // hi-review
    },
    partners: {
      eyebrow: 'ब्रांड्स और पार्टनर्स के लिए', // hi-review
      title: 'InteractUp के साथ पार्टनर करें', // hi-review
      intro: '45+ कैंपस चैप्टर्स में फील्ड ऑडिट, यूथ रिसर्च, कैंपस एक्टिवेशन और कॉम्पिटिशन चलाएं।', // hi-review
    },
    founders: {
      eyebrow: 'फाउंडर्स और बिल्डर्स के लिए', // hi-review
      title: 'पहले आइडिया से फंडिंग स्टेज तक', // hi-review
      intro: 'नए आइडिया बनाएं, टेस्ट करें, पिच करें और साथियों के साथ आगे बढ़ें।', // hi-review
    },
  },
  faqEyebrow: 'आम सवाल', // hi-review
  faqTitle: 'अक्सर पूछे जाने वाले सवाल', // hi-review
  faqIntro: 'InteractUp की कम्युनिटी, प्रोग्राम्स और पार्टनरशिप से जुड़े सीधे जवाब।', // hi-review
  faqQuestions: {
    'is-it-free': 'क्या InteractUp से जुड़ना सच में फ्री है?', // hi-review
    'who-can-join': 'InteractUp कौन जॉइन कर सकता है?', // hi-review
    'need-experience': 'क्या पहले से पब्लिक स्पीकिंग का अनुभव ज़रूरी है?', // hi-review
    'which-cities': 'InteractUp किन शहरों में एक्टिव है?', // hi-review
    'campus-chapter': 'अपने कॉलेज में ऑफिशियल चैप्टर कैसे शुरू करें?', // hi-review
    'brand-partners': 'कंपनियां और ब्रांड्स InteractUp के साथ कैसे पार्टनर कर सकते हैं?', // hi-review
    'how-to-join': 'आज ही साइन अप और शुरुआत कैसे करें?', // hi-review
  },
  footerKicker: 'एप्लिकेशन पोर्टल · 100% फ्री', // hi-review
  footerCta: 'WhatsApp पर फ्री जुड़ें', // hi-review
  footerPartner: 'हमारे साथ पार्टनर करें →', // hi-review
};

/** Dictionary of UI chrome strings keyed by {@link UiLang}. */
export const UI_STRINGS: Readonly<Record<UiLang, UiStrings>> = { en: EN, hi: HI };
