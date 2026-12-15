/**
 * @module components/DisclosureDrawer
 * Compact collapsible Paper disclosure row with deep-link (`#id` / `#alias`) and
 * `iu:open-disclosure` event support so secondary tools stay off the main phone scroll
 * while remaining 1-click reachable from ⌘K, anchors, and CTAs.
 */
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';
import { useUiLang } from './useUiLang';

/** Props for {@link DisclosureDrawer}. */
export interface DisclosureDrawerProps {
  readonly id: string;
  readonly aliasIds?: readonly string[];
  readonly kicker: string;
  readonly title: string;
  readonly teaser: string;
  readonly openLabel: string;
  readonly closeLabel?: string;
  readonly defaultOpen?: boolean;
  readonly children: ReactNode;
}

function matchesTarget(target: string, id: string, aliasIds: readonly string[]): boolean {
  const clean = target.replace(/^#/, '');
  return clean === id || aliasIds.includes(clean);
}

function useDisclosureOpen(
  id: string,
  aliasIds: readonly string[],
  defaultOpen: boolean,
): readonly [boolean, () => void] {
  const [open, setOpen] = useState<boolean>(() => {
    if (defaultOpen) return true;
    if (typeof window === 'undefined') return false;
    return matchesTarget(window.location.hash, id, aliasIds);
  });

  useEffect(() => {
    const onHash = (): void => {
      if (matchesTarget(window.location.hash, id, aliasIds)) setOpen(true);
    };
    const onCustom = (event: Event): void => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === 'string' && matchesTarget(detail, id, aliasIds)) setOpen(true);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('iu:open-disclosure', onCustom);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('iu:open-disclosure', onCustom);
    };
  }, [id, aliasIds]);

  return [
    open,
    () => {
      setOpen((prev) => !prev);
    },
  ] as const;
}

function DisclosureRow({
  kicker,
  title,
  teaser,
  open,
  panelId,
  label,
  onToggle,
}: {
  readonly kicker: string;
  readonly title: string;
  readonly teaser: string;
  readonly open: boolean;
  readonly panelId: string;
  readonly label: string;
  readonly onToggle: () => void;
}): ReactElement {
  return (
    <div className="disclosure-row">
      <div className="disclosure-copy">
        <p className="card-index">{kicker}</p>
        <p className="disclosure-title">{title}</p>
        <p className="disclosure-teaser">{teaser}</p>
      </div>
      <button
        type="button"
        className="btn btn-outline disclosure-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        {label}
      </button>
    </div>
  );
}

/**
 * Renders a compact collapsed disclosure row that expands on click, hash match, or
 * `iu:open-disclosure` event.
 * @param props Disclosure metadata and lazily revealed body.
 * @returns The disclosure container.
 */
export function DisclosureDrawer({
  id,
  aliasIds = [],
  kicker,
  title,
  teaser,
  openLabel,
  closeLabel,
  defaultOpen = false,
  children,
}: DisclosureDrawerProps): ReactElement {
  const { lang } = useUiLang();
  const [open, toggle] = useDisclosureOpen(id, aliasIds, defaultOpen);
  const panelId = `${id}-panel`;
  const resolvedClose = closeLabel ?? (lang === 'hi' ? 'बंद करें' : 'Close');
  return (
    <div id={id} className="paper-card disclosure-drawer">
      {aliasIds.map((alias) => (
        <span key={alias} id={alias} className="disclosure-anchor" aria-hidden="true" />
      ))}
      <DisclosureRow
        kicker={kicker}
        title={title}
        teaser={teaser}
        open={open}
        panelId={panelId}
        label={open ? resolvedClose : openLabel}
        onToggle={toggle}
      />
      {open ? (
        <div id={panelId} className="disclosure-body">
          {children}
        </div>
      ) : null}
    </div>
  );
}
