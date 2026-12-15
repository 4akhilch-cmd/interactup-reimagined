/**
 * @module components/useNavState
 * Scroll-progress hairline hook and IntersectionObserver scrollspy hook for {@link NavBar}.
 */
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

function supportsCssScrollTimeline(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline', 'scroll()')
  );
}

/**
 * Updates `--scroll-p` on the hairline progress bar as the visitor scrolls.
 * Skips JS completely when the browser supports CSS `animation-timeline: scroll()`.
 * @param barRef Ref to the progress bar fill element.
 */
export function useScrollProgress(barRef: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    if (supportsCssScrollTimeline()) return undefined;
    let maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    let rafId = 0;
    const apply = (): void => {
      rafId = 0;
      const ratio = maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
      barRef.current?.style.setProperty('--scroll-p', ratio.toFixed(4));
    };
    const onScroll = (): void => {
      if (!rafId) rafId = window.requestAnimationFrame(apply);
    };
    const onResize = (): void => {
      maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      onScroll();
    };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [barRef]);
}

/**
 * Tracks the currently visible section ID for `aria-current="true"` nav scrollspy.
 * @param sectionIds Ordered list of DOM section IDs to observe.
 * @returns The active section ID or empty string.
 */
export function useActiveSection(sectionIds: readonly string[]): string {
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible?.target.id) setActiveId(visible.target.id);
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.01 },
    );
    elements.forEach((el) => {
      obs.observe(el);
    });
    return () => {
      obs.disconnect();
    };
  }, [sectionIds]);

  return activeId;
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/**
 * Listens for Cmd+K, Ctrl+K, or `/` (when not typing in a field) to open the search palette.
 * @param onOpen Callback invoked when the shortcut is triggered.
 */
export function useFindShortcut(onOpen: () => void): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      const isSlash = event.key === '/' && !isTypingTarget(event.target);
      if (isCmdK || isSlash) {
        event.preventDefault();
        onOpen();
      }
    };
    const onEvent = (): void => {
      onOpen();
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('iu:open-find', onEvent);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('iu:open-find', onEvent);
    };
  }, [onOpen]);
}

/** Modal state and handlers returned by {@link useNavModals}. */
export interface NavModalsState {
  readonly menuOpen: boolean;
  readonly setMenuOpen: (open: boolean) => void;
  readonly findOpen: boolean;
  readonly toggleRef: RefObject<HTMLButtonElement | null>;
  readonly findRef: RefObject<HTMLButtonElement | null>;
  readonly openFind: () => void;
  readonly closeMenu: () => void;
  readonly closeFind: () => void;
}

/**
 * Manages mobile drawer + Find Palette open states, refs, focus restoration, and ⌘K shortcut.
 * @returns Modal state and handlers for {@link NavBar}.
 */
export function useNavModals(): NavModalsState {
  const [menuOpen, setMenuOpen] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const findRef = useRef<HTMLButtonElement>(null);
  const openFind = useCallback((): void => {
    setFindOpen(true);
  }, []);
  useFindShortcut(openFind);
  const closeMenu = (): void => {
    setMenuOpen(false);
    toggleRef.current?.focus();
  };
  const closeFind = (): void => {
    setFindOpen(false);
    findRef.current?.focus();
  };
  return { menuOpen, setMenuOpen, findOpen, toggleRef, findRef, openFind, closeMenu, closeFind };
}
