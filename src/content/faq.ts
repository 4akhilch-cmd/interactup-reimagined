/**
 * @module content/faq
 * Real frequently asked questions whose answers come strictly from facts in
 * `src/content/` and interactup.in. Kept in sync with `public/faq.jsonld` by unit tests.
 */

/** A single FAQ entry. */
export interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

/** Real InteractUp FAQs shown in the "Asked often" accordion before `#join`. */
export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'is-it-free',
    question: 'Is InteractUp really free to join?',
    answer:
      'Yes. InteractUp is 100% free to join — including the WhatsApp community, weekly fluency batches, weekend speaking and soft-skill competitions, mock interviews, CV reviews, and industry leader sessions.',
  },
  {
    id: 'who-can-join',
    question: 'Who can join InteractUp?',
    answer:
      'Students from every academic stream (Engineering, Medical, Law, Management, Commerce, Arts and Sciences), working professionals, and early-stage founders across India and internationally.',
  },
  {
    id: 'need-experience',
    question: 'Do I need prior public speaking experience?',
    answer:
      'No. InteractUp\'s motto is "You don\'t have to be great to start, but you have to start to be great." Beginners start in safe peer circles, 4-person fluency coaching batches, and 30-second impromptu practice.',
  },
  {
    id: 'which-cities',
    question: 'Which cities is InteractUp active in?',
    answer:
      'Every online programme and Unstop competition is open to members across India. Live projects have run across 5 major metros — Delhi NCR, Mumbai, Bengaluru, Pune, and Kolkata — plus Tier-2/3 hubs and 45+ campus chapters.',
  },
  {
    id: 'campus-chapter',
    question: 'How do I start an official campus chapter?',
    answer:
      'Reach out to the InteractUp team via WhatsApp or the Colleges section on this page. Official chapters unlock campus competitions, R&D integration, live industry projects, internship pathways, international delegations, and flagship immersion cohorts.',
  },
  {
    id: 'brand-partners',
    question: 'How can companies and brands partner with InteractUp?',
    answer:
      'Brands can commission mystery, fixed-asset and stock audits, market and youth research, campus activations across 45+ chapters, managed Unstop competitions, or internship pathways using the Project Brief Builder in the Partners section.',
  },
  {
    id: 'how-to-join',
    question: 'How do I sign up and get started today?',
    answer:
      'Join the official InteractUp WhatsApp community and fill the member sign-up form linked in the Students and Join sections. You can also try the 30-second Speak Booth in 7 Indian languages right on this page.',
  },
];
