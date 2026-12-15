/**
 * @module components/FindPalette
 * Accessible ⌘K / Ctrl+K / `/` "Find anything" command palette with combobox +
 * listbox keyboard navigation, focus restoration, and full-screen phone sheet.
 */
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type RefObject,
} from 'react';
import { searchFindItems, type FindItem } from '../core/findIndex';
import { isReducedMotion } from './motionPrefs';

/** Props for {@link FindPalette}. */
export interface FindPaletteProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

function navigateItem(item: FindItem, onClose: () => void): void {
  onClose();
  if (item.external) {
    window.open(item.href, '_blank', 'noopener,noreferrer');
    return;
  }
  if (item.href.startsWith('/')) {
    window.location.assign(item.href);
    return;
  }
  const targetId = item.href.replace(/^#/, '');
  window.dispatchEvent(new CustomEvent('iu:open-disclosure', { detail: targetId }));
  const target = document.getElementById(targetId);
  if (target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }
}

interface PaletteListProps {
  readonly results: readonly FindItem[];
  readonly activeIndex: number;
  readonly onHover: (idx: number) => void;
  readonly onPick: (item: FindItem) => void;
}

function PaletteList({ results, activeIndex, onHover, onPick }: PaletteListProps): ReactElement {
  if (results.length === 0) {
    return (
      <p className="find-empty" role="status">
        No matching programmes, competitions, or sections.
      </p>
    );
  }
  return (
    <ul id="find-listbox" className="find-list" role="listbox" aria-label="Search results">
      {results.map((item, idx) => (
        <li
          key={item.id}
          id={`find-opt-${item.id}`}
          role="option"
          aria-selected={idx === activeIndex}
          className={idx === activeIndex ? 'find-option find-option-active' : 'find-option'}
          onMouseEnter={() => {
            onHover(idx);
          }}
          onClick={() => {
            onPick(item);
          }}
        >
          <span className="find-opt-cat">{item.category}</span>
          <span className="find-opt-body">
            <strong className="find-opt-title">{item.title}</strong>
            <span className="find-opt-sub">{item.subtitle}</span>
          </span>
          <span className="find-opt-arrow" aria-hidden="true">
            {item.external ? '↗' : '↓'}
          </span>
        </li>
      ))}
    </ul>
  );
}

interface KeyHandlerOpts {
  readonly event: KeyboardEvent<HTMLInputElement>;
  readonly count: number;
  readonly activeItem: FindItem | undefined;
  readonly setActiveIdx: (fn: (i: number) => number) => void;
  readonly onClose: () => void;
}

function handlePaletteKey({
  event,
  count,
  activeItem,
  setActiveIdx,
  onClose,
}: KeyHandlerOpts): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    onClose();
  } else if (event.key === 'ArrowDown' && count > 0) {
    event.preventDefault();
    setActiveIdx((i) => (i + 1) % count);
  } else if (event.key === 'ArrowUp' && count > 0) {
    event.preventDefault();
    setActiveIdx((i) => (i - 1 + count) % count);
  } else if (event.key === 'Enter' && activeItem) {
    event.preventDefault();
    navigateItem(activeItem, onClose);
  }
}

/**
 * Renders the magnifier "Find ⌘K" trigger button placed in the site header.
 * @param props Trigger ref and click handler.
 * @returns The search trigger button.
 */
export function FindTriggerButton({
  btnRef,
  onClick,
}: {
  readonly btnRef: RefObject<HTMLButtonElement | null>;
  readonly onClick: () => void;
}): ReactElement {
  return (
    <button
      ref={btnRef}
      type="button"
      className="find-trigger"
      aria-label="Find anything (Command K)"
      onClick={onClick}
    >
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2" />
        <path d="M13.5 13.5L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span className="find-trigger-label">Find</span>
      <kbd className="find-trigger-kbd">⌘K</kbd>
    </button>
  );
}

interface PaletteHeadProps {
  readonly inputRef: RefObject<HTMLInputElement | null>;
  readonly query: string;
  readonly activeId: string | undefined;
  readonly onChange: (val: string) => void;
  readonly onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  readonly onClose: () => void;
}

function PaletteHead({
  inputRef,
  query,
  activeId,
  onChange,
  onKeyDown,
  onClose,
}: PaletteHeadProps): ReactElement {
  return (
    <div className="find-head">
      <input
        ref={inputRef}
        type="search"
        role="combobox"
        aria-expanded="true"
        aria-controls="find-listbox"
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        aria-label="Search programmes, competitions, sections and links"
        className="find-input"
        placeholder="Find programmes, competitions, forms, case study…"
        value={query}
        onChange={(e) => {
          onChange(e.target.value);
        }}
        onKeyDown={onKeyDown}
      />
      <button type="button" className="find-close" aria-label="Close search" onClick={onClose}>
        Esc
      </button>
    </div>
  );
}

function usePaletteState(open: boolean) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = searchFindItems(query);
  const clampedIdx = results.length === 0 ? -1 : Math.min(activeIdx, results.length - 1);
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);
  return { query, setQuery, activeIdx: clampedIdx, setActiveIdx, inputRef, results };
}

function PaletteBody({
  s,
  onClose,
}: {
  readonly s: ReturnType<typeof usePaletteState>;
  readonly onClose: () => void;
}): ReactElement {
  const activeItem = s.activeIdx >= 0 ? s.results[s.activeIdx] : undefined;
  return (
    <div className="paper-card find-dialog">
      <PaletteHead
        inputRef={s.inputRef}
        query={s.query}
        activeId={activeItem ? `find-opt-${activeItem.id}` : undefined}
        onChange={(val) => {
          s.setQuery(val);
          s.setActiveIdx(0);
        }}
        onKeyDown={(event) => {
          handlePaletteKey({
            event,
            count: s.results.length,
            activeItem,
            setActiveIdx: s.setActiveIdx,
            onClose,
          });
        }}
        onClose={onClose}
      />
      <PaletteList
        results={s.results}
        activeIndex={s.activeIdx}
        onHover={s.setActiveIdx}
        onPick={(item) => {
          navigateItem(item, onClose);
        }}
      />
    </div>
  );
}

/**
 * Renders the modal "Find anything" combobox dialog when `open` is true.
 * @param props Open state and close callback.
 * @returns The palette dialog or `null` when closed.
 */
export function FindPalette({ open, onClose }: FindPaletteProps): ReactElement | null {
  const s = usePaletteState(open);
  if (!open) return null;
  return (
    <div
      className="find-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Find anything on InteractUp"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <PaletteBody s={s} onClose={onClose} />
    </div>
  );
}
