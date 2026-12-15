/**
 * @module components/NavBrandToggle
 * Brand mark badge and morphing 3-bar hamburger toggle button for {@link NavBar}.
 */
import type { ReactElement, RefObject } from 'react';

const MENU_BARS = [
  { cls: 'menu-bar menu-bar-top', y: 5 },
  { cls: 'menu-bar menu-bar-mid', y: 10 },
  { cls: 'menu-bar menu-bar-bot', y: 15 },
] as const;

/** Renders the monochrome IU badge and InteractUp brand text. */
export function BrandBadge(): ReactElement {
  return (
    <>
      <span className="brand-mark" aria-hidden="true">
        IU
      </span>
      <span>InteractUp</span>
    </>
  );
}

/** Renders the phone menu toggle button whose 3 SVG bars morph to × when expanded. */
export function MenuToggleButton({
  toggleRef,
  menuOpen,
  onOpenMenu,
}: {
  readonly toggleRef: RefObject<HTMLButtonElement | null>;
  readonly menuOpen: boolean;
  readonly onOpenMenu: () => void;
}): ReactElement {
  return (
    <button
      ref={toggleRef}
      type="button"
      className="menu-toggle"
      aria-label="Open navigation menu"
      aria-expanded={menuOpen}
      onClick={onOpenMenu}
    >
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        {MENU_BARS.map((bar) => (
          <line
            key={bar.cls}
            className={bar.cls}
            x1="3"
            y1={bar.y}
            x2="17"
            y2={bar.y}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}
      </svg>
    </button>
  );
}
