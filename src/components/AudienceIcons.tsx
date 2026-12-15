/**
 * @module components/AudienceIcons
 * Inline SVG icons for the four InteractUp audience doors (no external icon font).
 */
import type { ReactElement } from 'react';
import type { Audience } from '../content/programs';

const ICON_PROPS = {
  width: 28,
  height: 28,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

/**
 * Renders an accessible decorative inline SVG icon for the given audience.
 * @param props Audience key selecting the glyph.
 * @returns An SVG element.
 */
export function AudienceIcon({ audience }: { readonly audience: Audience }): ReactElement {
  switch (audience) {
    case 'student':
      return (
        <svg {...ICON_PROPS}>
          <path d="M12 3 2 8l10 5 10-5-10-5Z" />
          <path d="M6 10.5v5.5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5.5" />
          <path d="M22 8v6" />
        </svg>
      );
    case 'college':
      return (
        <svg {...ICON_PROPS}>
          <path d="M3 21h18" />
          <path d="M5 21V9l7-5 7 5v12" />
          <path d="M9 21v-5h6v5" />
          <path d="M9 11h.01M15 11h.01" />
        </svg>
      );
    case 'company':
      return (
        <svg {...ICON_PROPS}>
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M3 13h18" />
        </svg>
      );
    case 'founder':
      return (
        <svg {...ICON_PROPS}>
          <path d="M12 2c3.5 2.5 5 6 5 10l-5 4-5-4c0-4 1.5-7.5 5-10Z" />
          <path d="M9.5 16.5 8 22l4-2 4 2-1.5-5.5" />
          <circle cx="12" cy="10" r="1.5" />
        </svg>
      );
  }
}
