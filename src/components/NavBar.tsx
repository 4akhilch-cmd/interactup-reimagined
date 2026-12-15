/**
 * @module components/NavBar
 * Sticky glass navigation bar with mobile drawer, focus trap, Escape handling
 * and an optional active-audience reset pill.
 */
import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import type { Audience } from '../content/programs';
import { ComfortButton } from './ComfortPanel';
import { FindPalette, FindTriggerButton } from './FindPalette';
import { useActiveSection, useNavModals, useScrollProgress } from './useNavState';
import { LangToggle, useUiLang } from './useUiLang';

/** A single navigation link targeting an anchored section. */
export interface NavItem {
  readonly href: string;
  readonly label: string;
}

/** Primary 5-link navigation items (For You, Competitions & Founders live in ⌘K and footer). */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: '#booth', label: 'Speak Booth' },
  { href: '#programmes', label: 'Programmes' },
  { href: '#colleges', label: 'Colleges' },
  { href: '#partners', label: 'Partners' },
  { href: '#join', label: 'Join' },
];

/** Display labels for each audience lens. */
export const AUDIENCE_LABELS: Readonly<Record<Audience, string>> = {
  student: 'Student',
  college: 'College',
  company: 'Company',
  founder: 'Founder',
};

/** Props for {@link NavBar}. */
export interface NavBarProps {
  readonly audience?: Audience | null;
  readonly onClearAudience?: () => void;
}

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

function trapFocus(container: HTMLElement, event: KeyboardEvent): void {
  const items = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function useDrawerTrap(
  open: boolean,
  drawerRef: RefObject<HTMLDivElement | null>,
  onClose: () => void,
): void {
  useEffect(() => {
    if (!open) return;
    const node = drawerRef.current;
    node?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)?.focus();
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onClose();
        return;
      }
      if (event.key === 'Tab' && node) trapFocus(node, event);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, drawerRef, onClose]);
}

function BrandBadge(): ReactElement {
  return (
    <>
      <span className="brand-mark" aria-hidden="true">IU</span>
      <span>InteractUp</span>
    </>
  );
}

interface MobileDrawerProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

function DrawerHeader({ onClose }: { readonly onClose: () => void }): ReactElement {
  return (
    <div className="mobile-drawer-top">
      <span className="brand-link">
        <BrandBadge />
      </span>
      <button
        type="button"
        className="menu-toggle"
        aria-label="Close navigation menu"
        onClick={onClose}
      >
        ✕
      </button>
    </div>
  );
}

function MobileDrawer({ open, onClose }: MobileDrawerProps): ReactElement | null {
  const { t } = useUiLang();
  const drawerRef = useRef<HTMLDivElement>(null);
  useDrawerTrap(open, drawerRef, onClose);
  if (!open) return null;
  return (
    <div
      className="mobile-drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="mobile-drawer" ref={drawerRef}>
        <DrawerHeader onClose={onClose} />
        <div className="mobile-drawer-tools">
          <LangToggle />
          <ComfortButton />
        </div>
        <ul className="mobile-drawer-list">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <a href={item.href} onClick={onClose}>
                {t.nav[item.href] ?? item.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

interface NavActionsProps {
  readonly audience: Audience | null;
  readonly menuOpen: boolean;
  readonly toggleRef: RefObject<HTMLButtonElement | null>;
  readonly findRef: RefObject<HTMLButtonElement | null>;
  readonly onClearAudience?: () => void;
  readonly onOpenFind: () => void;
  readonly onOpenMenu: () => void;
}

function MenuToggleButton({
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
        <path
          d="M3 5h14M3 10h14M3 15h14"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

function NavActions({
  audience,
  menuOpen,
  toggleRef,
  findRef,
  onClearAudience,
  onOpenFind,
  onOpenMenu,
}: NavActionsProps): ReactElement {
  return (
    <div className="nav-actions">
      {audience && onClearAudience ? (
        <button
          type="button"
          className="audience-pill"
          onClick={onClearAudience}
          aria-label={`Viewing as ${AUDIENCE_LABELS[audience]}. Reset view`}
        >
          <span>Viewing as: {AUDIENCE_LABELS[audience]}</span>
          <span aria-hidden="true">✕</span>
        </button>
      ) : null}
      <LangToggle />
      <span className="nav-desktop-comfort">
        <ComfortButton />
      </span>
      <FindTriggerButton btnRef={findRef} onClick={onOpenFind} />
      <MenuToggleButton toggleRef={toggleRef} menuOpen={menuOpen} onOpenMenu={onOpenMenu} />
    </div>
  );
}

const NAV_SECTION_IDS: readonly string[] = NAV_ITEMS.map((item) => item.href.slice(1));

function DesktopNavLinks({ activeId }: { readonly activeId: string }): ReactElement {
  const { t } = useUiLang();
  return (
    <ul className="nav-links">
      {NAV_ITEMS.map((item) => {
        const current = activeId === item.href.slice(1);
        const isJoin = item.href === '#join';
        return (
          <li key={item.href}>
            <a
              href={item.href}
              className={isJoin ? 'btn btn-ink nav-join-pill' : undefined}
              aria-current={current ? 'true' : undefined}
            >
              {t.nav[item.href] ?? item.label}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Renders the sticky site header, desktop nav links with scrollspy `aria-current`,
 * active audience pill, scroll progress bar, and full-screen Paper mobile sheet.
 * @param props Optional active audience and reset callback.
 * @returns The header element.
 */
export function NavBar({ audience = null, onClearAudience }: NavBarProps = {}): ReactElement {
  const m = useNavModals();
  const progressRef = useRef<HTMLDivElement>(null);
  const activeId = useActiveSection(NAV_SECTION_IDS);
  useScrollProgress(progressRef);

  return (
    <header className="site-header">
      <nav className="container nav-bar" aria-label="Primary">
        <a className="brand-link" href="#stage">
          <BrandBadge />
        </a>
        <DesktopNavLinks activeId={activeId} />
        <NavActions
          audience={audience}
          menuOpen={m.menuOpen}
          toggleRef={m.toggleRef}
          findRef={m.findRef}
          onClearAudience={onClearAudience}
          onOpenFind={m.openFind}
          onOpenMenu={() => {
            m.setMenuOpen(true);
          }}
        />
      </nav>
      <div className="nav-progress-track" aria-hidden="true">
        <div ref={progressRef} className="nav-progress-bar" />
      </div>
      <MobileDrawer open={m.menuOpen} onClose={m.closeMenu} />
      <FindPalette open={m.findOpen} onClose={m.closeFind} />
    </header>
  );
}
