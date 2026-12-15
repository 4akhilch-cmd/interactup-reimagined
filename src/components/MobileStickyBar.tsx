/**
 * @module components/MobileStickyBar
 * Phone-first app-style bottom tab bar (< 768 px): Home · Booth · Programmes ·
 * Find (opens ⌘K palette) · Join. Reuses {@link useActiveSection} scrollspy,
 * hides on scroll down / shows on scroll up, hides while the virtual keyboard
 * is open (`visualViewport`) or a form field is focused, and respects the tour,
 * Hindi UI mode, and comfort settings.
 */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { useActiveSection } from './useNavState';
import { useUiLang } from './useUiLang';

const OBSERVED_SECTIONS: readonly string[] = [
  'stage',
  'lens',
  'booth',
  'programmes',
  'circle',
  'competitions',
  'colleges',
  'partners',
  'founders',
  'faq',
  'join',
];

type TabKey = 'home' | 'booth' | 'programmes' | 'join';
type IconKey = TabKey | 'find';

const SECTION_TO_TAB: Readonly<Record<string, TabKey>> = {
  stage: 'home',
  lens: 'home',
  booth: 'booth',
  programmes: 'programmes',
  circle: 'programmes',
  competitions: 'programmes',
  colleges: 'join',
  partners: 'join',
  founders: 'join',
  faq: 'join',
  join: 'join',
};

const ICON_SHAPES: Readonly<Record<IconKey, ReactElement>> = {
  home: (
    <path
      d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  ),
  booth: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </>
  ),
  programmes: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.8" />
    </>
  ),
  find: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M15.5 15.5L21 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </>
  ),
  join: (
    <path
      d="M12 3l2.6 5.4L20.5 9l-4.3 4.2 1 5.8L12 16.2 6.8 19l1-5.8L3.5 9l5.9-.6L12 3Z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
  ),
};

/** Props for {@link MobileStickyBar}. */
export interface MobileStickyBarProps {
  readonly tourOpen?: boolean;
  readonly onOpenFind?: () => void;
}

function isFormInput(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') return true;
  if (target.tagName === 'INPUT') {
    const type = (target as HTMLInputElement).type;
    return type !== 'checkbox' && type !== 'radio' && type !== 'button' && type !== 'submit';
  }
  return false;
}

function useScrollDirectionHidden(): boolean {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    lastY.current = window.scrollY;
    let currentHidden = false;
    const onScroll = (): void => {
      const y = window.scrollY;
      const delta = y - lastY.current;
      let next = currentHidden;
      if (y <= 40) next = false;
      else if (delta > 12) next = true;
      else if (delta < -8) next = false;
      lastY.current = y;
      if (next !== currentHidden) {
        currentHidden = next;
        setHidden(next);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return hidden;
}

function useKeyboardOrInputHidden(): boolean {
  const [kbOpen, setKbOpen] = useState(false);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const vv = window.visualViewport;
    const onResize = (): void => {
      if (vv) setKbOpen(vv.height < window.innerHeight * 0.78);
    };
    const onFocusIn = (event: FocusEvent): void => {
      if (isFormInput(event.target)) setFocused(true);
    };
    const onFocusOut = (): void => {
      setFocused(isFormInput(document.activeElement));
    };
    vv?.addEventListener('resize', onResize);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      vv?.removeEventListener('resize', onResize);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  return kbOpen || focused;
}

function TabIcon({ name }: { readonly name: IconKey }): ReactElement {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {ICON_SHAPES[name]}
    </svg>
  );
}

function TabAnchor({
  href,
  icon,
  label,
  active,
}: {
  readonly href: string;
  readonly icon: TabKey;
  readonly label: string;
  readonly active: boolean;
}): ReactElement {
  return (
    <a href={href} className="phone-tab" aria-current={active ? 'true' : undefined}>
      <TabIcon name={icon} />
      <span className="phone-tab-label">{label}</span>
    </a>
  );
}

/**
 * Renders the phone-only bottom tab bar with scrollspy, scroll-direction auto-hide,
 * and keyboard/tour avoidance.
 * @param props Optional tour visibility and Find palette open handler.
 * @returns The bottom tab bar or null while the tour or keyboard is active.
 */
export function MobileStickyBar({
  tourOpen = false,
  onOpenFind,
}: MobileStickyBarProps = {}): ReactElement | null {
  const { t } = useUiLang();
  const activeSection = useActiveSection(OBSERVED_SECTIONS);
  const scrollHidden = useScrollDirectionHidden();
  const keyboardHidden = useKeyboardOrInputHidden();

  if (tourOpen || keyboardHidden) return null;

  const activeTab: TabKey = SECTION_TO_TAB[activeSection] ?? 'home';
  const openFind = (): void => {
    if (onOpenFind) onOpenFind();
    else window.dispatchEvent(new CustomEvent('iu:open-find'));
  };

  return (
    <nav
      className={scrollHidden ? 'phone-app-bar phone-app-bar-hidden' : 'phone-app-bar'}
      aria-label={t.appBar.navLabel}
      data-hidden={scrollHidden ? 'true' : 'false'}
    >
      <TabAnchor href="#stage" icon="home" label={t.appBar.home} active={activeTab === 'home'} />
      <TabAnchor href="#booth" icon="booth" label={t.appBar.booth} active={activeTab === 'booth'} />
      <TabAnchor
        href="#programmes"
        icon="programmes"
        label={t.appBar.programmes}
        active={activeTab === 'programmes'}
      />
      <button type="button" className="phone-tab" onClick={openFind}>
        <TabIcon name="find" />
        <span className="phone-tab-label">{t.appBar.find}</span>
      </button>
      <TabAnchor href="#join" icon="join" label={t.appBar.join} active={activeTab === 'join'} />
    </nav>
  );
}
