/**
 * @module components/IndiaLineMap
 * Showpiece "India, lit up by its speakers" map built over the official Survey
 * of India boundary (`src/scene/indiaBoundary.ts`, unmodified). Uses an
 * IntersectionObserver to trigger the 1.2 s draw-in + dot fade once and pause
 * all CSS animation loops whenever the map is off-screen.
 */
import { useCallback, useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { CITIES } from '../content/impact';
import {
  buildHubBeacons,
  MAP_SVG,
  projectCitiesSvg,
  type SvgCityPoint,
} from '../scene/indiaOutline';
import { CityMapCard } from './CityMapCard';
import { buildHubArcs, getHubDisplayName, getHubSubline } from './india-map-arcs';
import { IndiaMapSvg } from './IndiaMapSvg';
import { isReducedMotion } from './motionPrefs';
import { useUiLang } from './useUiLang';
import './india-map.css';

const HUB_POINTS = projectCitiesSvg(buildHubBeacons(CITIES));
const HUB_ARCS = buildHubArcs(HUB_POINTS);

/** Props for {@link IndiaLineMap}. */
export interface IndiaLineMapProps {
  readonly compact?: boolean;
  readonly showTierHubs?: boolean;
  readonly interactive?: boolean;
}

function useMapVisibility(ref: RefObject<HTMLDivElement | null>): {
  readonly revealed: boolean;
  readonly live: boolean;
} {
  const reduced = isReducedMotion();
  const [revealed, setRevealed] = useState(reduced);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (reduced) return;
    const node = ref.current;
    if (!node || typeof IntersectionObserver !== 'function') {
      setRevealed(true);
      setLive(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = Boolean(entries[0]?.isIntersecting);
        if (visible) setRevealed(true);
        setLive(visible);
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
    };
  }, [ref, reduced]);

  return { revealed, live };
}

function useHubSelection() {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [interacted, setInteracted] = useState(false);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const hotIdx = hoverIdx ?? activeIdx;
  const activeHub = activeIdx === null ? null : (HUB_POINTS[activeIdx] ?? null);
  const hotHub = hotIdx === null ? null : (HUB_POINTS[hotIdx] ?? null);

  const handleOpen = (hub: SvgCityPoint, idx: number): void => {
    setInteracted(true);
    setActiveIdx(activeHub?.name === hub.name ? null : idx);
  };

  const handleClose = useCallback((): void => {
    setActiveIdx(null);
    if (activeIdx !== null) btnRefs.current[activeIdx]?.focus();
  }, [activeIdx]);

  const setBtnRef = (idx: number, el: HTMLButtonElement | null): void => {
    btnRefs.current[idx] = el;
  };

  return { hotIdx, activeHub, hotHub, interacted, setHoverIdx, handleOpen, handleClose, setBtnRef };
}

interface HubInteractionHandlers {
  readonly lang: 'en' | 'hi';
  readonly setBtnRef: (idx: number, el: HTMLButtonElement | null) => void;
  readonly onHover: (idx: number | null) => void;
  readonly onOpen: (hub: SvgCityPoint, idx: number) => void;
}

interface HubButtonItemProps extends HubInteractionHandlers {
  readonly hub: SvgCityPoint;
  readonly idx: number;
  readonly selected: boolean;
}

function HubButtonItem(p: HubButtonItemProps): ReactElement {
  const xPct = `${((p.hub.x / MAP_SVG.width) * 100).toFixed(2)}%`;
  const yPct = `${((p.hub.y / MAP_SVG.height) * 100).toFixed(2)}%`;
  const label = getHubDisplayName(p.hub.name, p.lang);
  const aria = p.lang === 'hi' ? `${label}: विवरण देखें` : `${p.hub.name}: see what's on`;
  const enter = (): void => {
    p.onHover(p.idx);
  };
  const leave = (): void => {
    p.onHover(null);
  };
  return (
    <button
      ref={(el) => {
        p.setBtnRef(p.idx, el);
        el?.style.setProperty('--hx', xPct);
        el?.style.setProperty('--hy', yPct);
      }}
      type="button"
      className={p.selected ? 'india-hub-btn india-hub-btn-active' : 'india-hub-btn'}
      aria-label={aria}
      aria-expanded={p.selected}
      onMouseEnter={enter}
      onMouseLeave={leave}
      onFocus={enter}
      onBlur={leave}
      onClick={() => {
        p.onOpen(p.hub, p.idx);
      }}
    >
      <span className="sr-only">{label}</span>
    </button>
  );
}

interface HubButtonsProps extends HubInteractionHandlers {
  readonly activeHub: SvgCityPoint | null;
}

function InteractiveHubButtons(props: HubButtonsProps): ReactElement {
  return (
    <div className="india-hub-buttons">
      {HUB_POINTS.map((hub, idx) => (
        <HubButtonItem
          key={hub.name}
          hub={hub}
          idx={idx}
          selected={props.activeHub?.name === hub.name}
          lang={props.lang}
          setBtnRef={props.setBtnRef}
          onHover={props.onHover}
          onOpen={props.onOpen}
        />
      ))}
    </div>
  );
}

function MapHeader({ lang }: { readonly lang: 'en' | 'hi' }): ReactElement {
  return (
    <div className="india-showpiece-head">
      <p className="india-showpiece-eyebrow">
        {lang === 'hi' ? 'वक्ताओं से रोशन भारत' : 'India · Lit up by its speakers'}
      </p>
      <span className="india-live-pill">
        <span className="india-live-dot" aria-hidden="true" />
        {lang === 'hi' ? '45+ कैंपस' : '45+ chapters'}
      </span>
    </div>
  );
}

function MapExtras({
  interactive,
  interacted,
  hotHub,
  activeHub,
  lang,
  onClose,
}: {
  readonly interactive: boolean;
  readonly interacted: boolean;
  readonly hotHub: SvgCityPoint | null;
  readonly activeHub: SvgCityPoint | null;
  readonly lang: 'en' | 'hi';
  readonly onClose: () => void;
}): ReactElement | null {
  if (!interactive) return null;
  return (
    <>
      {hotHub ? (
        <div className="india-hover-card" data-testid="india-hover-card" aria-live="polite">
          <div>
            <p className="india-hover-city">{getHubDisplayName(hotHub.name, lang)}</p>
            <p className="india-hover-meta">{getHubSubline(hotHub.combined, lang)}</p>
          </div>
        </div>
      ) : null}
      {interacted ? null : (
        <p className="map-tap-hint">{lang === 'hi' ? 'शहर चुनें' : 'Tap a city'}</p>
      )}
      {activeHub ? <CityMapCard hub={activeHub} onClose={onClose} /> : null}
    </>
  );
}

function buildWrapClass(compact: boolean, revealed: boolean, live: boolean): string {
  return [
    'india-map-wrap',
    'india-showpiece-card',
    compact ? 'india-map-wrap-compact' : '',
    revealed ? 'is-revealed' : '',
    live ? 'is-live' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * Renders the "India, lit up by its speakers" showpiece map with interactive
 * hub buttons, solid hover label card, and modal city sheet.
 */
export function IndiaLineMap({
  compact = false,
  showTierHubs = false,
  interactive = false,
}: IndiaLineMapProps = {}): ReactElement {
  const { lang } = useUiLang();
  const wrapRef = useRef<HTMLDivElement>(null);
  const { revealed, live } = useMapVisibility(wrapRef);
  const sel = useHubSelection();

  return (
    <div
      ref={wrapRef}
      className={buildWrapClass(compact, revealed, live)}
      data-testid="india-showpiece-map"
    >
      <MapHeader lang={lang} />
      <div className="india-map-stage">
        <IndiaMapSvg
          hubs={HUB_POINTS}
          arcs={HUB_ARCS}
          hotIdx={sel.hotIdx}
          lang={lang}
          compact={compact}
          showTierHubs={showTierHubs}
        />
        {interactive ? (
          <InteractiveHubButtons
            activeHub={sel.activeHub}
            lang={lang}
            setBtnRef={sel.setBtnRef}
            onHover={sel.setHoverIdx}
            onOpen={sel.handleOpen}
          />
        ) : null}
      </div>
      <MapExtras
        interactive={interactive}
        interacted={sel.interacted}
        hotHub={sel.hotHub}
        activeHub={sel.activeHub}
        lang={lang}
        onClose={sel.handleClose}
      />
    </div>
  );
}
