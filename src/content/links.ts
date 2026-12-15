/**
 * Real InteractUp destinations, taken from interactup.in on 14 Dec 2026.
 * Every call to action on the site resolves to one of these, so the redesign
 * can be deployed without new forms or a backend.
 */
export const LINKS = {
  whatsappCommunity: 'https://chat.whatsapp.com/HrgxdxPQEn9DAlp4PFH6d0',
  memberSignupForm: 'https://forms.gle/Kcynny11f4LNqkob7',
  whatsappTeam: 'https://wa.me/918383848516',
  linkedin: 'https://www.linkedin.com/company/interactup/',
  instagram: 'https://www.instagram.com/interactup/',
  immersionNewDelhi: 'https://interactup.in/immersion.html',
  connectCircleForm: 'https://forms.gle/EJ5njy2RpcLyCZdo7',
  fluencyCoachingForm: 'https://forms.gle/SZy3e6jAoV2F4b1NA',
  linkedinBranding: 'https://lnkd.in/dD9iUi76',
  mindNutrientsForm: 'https://forms.gle/HPDf9FKAobU9k91t7',
  blueprintSyndicateForm: 'https://forms.gle/HYiU5XBBmQqhFTzx6',
  theatreForm: 'https://forms.gle/PW6s6u4vn4RMKpxs8',
  professionalsCityForm: 'https://forms.gle/VrsZXdP883nYTSEh6',
  professionalsCorporateForm: 'https://forms.gle/LbWEk6DzjZNLBHP2A',
} as const;

/** A link-out that a card or button can render. */
export interface Cta {
  readonly label: string;
  readonly href: string;
}
