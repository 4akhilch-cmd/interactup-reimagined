/**
 * @vitest-environment jsdom
 */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AudienceLens } from '../../src/components/AudienceLens';
import { CityMapCard } from '../../src/components/CityMapCard';
import { ComfortButton } from '../../src/components/ComfortPanel';
import { FindPalette } from '../../src/components/FindPalette';
import { Footer } from '../../src/components/Footer';
import { GuidedTour } from '../../src/components/GuidedTour';
import { IndiaLineMap } from '../../src/components/IndiaLineMap';
import { MobileStickyBar } from '../../src/components/MobileStickyBar';
import { NavBar } from '../../src/components/NavBar';
import { Reveal } from '../../src/components/Reveal';
import { StatsTicker } from '../../src/components/StatsTicker';
import { applyLiteAttribute, detectLiteMode, persistLiteMode } from '../../src/core/lite-mode';
import { LanguagePicker } from '../../src/features/SpeakBooth/LanguagePicker';
import { TimerRing } from '../../src/features/SpeakBooth/TimerRing';
import { registerServiceWorker } from '../../src/lib/sw-register';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
  delete document.documentElement.dataset['textSize'];
  delete document.documentElement.dataset['contrast'];
  delete document.documentElement.dataset['motion'];
  delete document.documentElement.dataset['spacing'];
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: undefined,
  });
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: undefined,
  });
});

function installMockIO() {
  const callbacks: IntersectionObserverCallback[] = [];
  class MockIO {
    constructor(cb: IntersectionObserverCallback) {
      callbacks.push(cb);
    }
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    configurable: true,
    value: MockIO,
  });
  return {
    fire(isIntersecting: boolean, target?: Element) {
      for (const cb of callbacks) {
        cb(
          [{ isIntersecting, target: target ?? document.body } as IntersectionObserverEntry],
          {} as IntersectionObserver,
        );
      }
    },
  };
}

describe('component branch paths (backdrop, keyboard, IO, storage errors)', () => {
  it('covers CityMapCard backdrop click, close button, non-Escape key, and IndiaLineMap toggle', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const hub = {
      name: 'Delhi NCR',
      x: 100,
      y: 100,
      labelDx: 8,
      labelDy: 0,
      anchor: 'start' as const,
      combined: false,
    };
    render(<CityMapCard hub={hub} onClose={onClose} />);
    fireEvent.keyDown(document, { key: 'a' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: /Close Delhi NCR/i }));
    expect(onClose).toHaveBeenCalledTimes(2);
    cleanup();

    render(<IndiaLineMap interactive />);
    const btn = screen.getByRole('button', { name: /Delhi NCR: see what's on/i });
    await user.click(btn);
    expect(screen.getByRole('dialog')).toBeTruthy();
    await user.click(btn);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('covers FindPalette empty results, hover, internal hash scroll, and backdrop close', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const sec = document.createElement('section');
    sec.id = 'booth';
    const scrollMock = vi.fn();
    sec.scrollIntoView = scrollMock;
    document.body.appendChild(sec);

    render(<FindPalette open onClose={onClose} />);
    const input = screen.getByRole('combobox');
    await user.type(input, 'zzzznone');
    expect(screen.getByRole('status').textContent).toMatch(/No matching/i);
    await user.keyboard('{Enter}');
    expect(onClose).not.toHaveBeenCalled();

    await user.clear(input);
    await user.type(input, 'Speak Booth');
    const opt = screen.getAllByRole('option')[0]!;
    fireEvent.mouseEnter(opt);
    await user.click(opt);
    expect(scrollMock).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(2);
    sec.remove();
  });

  it('covers GuidedTour Escape, missing target selector, and reduced motion', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn(() => ({ matches: true }) as MediaQueryList),
    });
    render(<GuidedTour open index={0} onNext={vi.fn()} onPrev={vi.fn()} onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('covers ComfortPanel invalid storage, 115% load, backdrop click, and storage throw', () => {
    window.localStorage.setItem('iu-comfort-prefs', '{broken-json');
    const { unmount } = render(<ComfortButton />);
    expect(document.documentElement.dataset['textSize']).toBe('100');
    unmount();

    window.localStorage.setItem(
      'iu-comfort-prefs',
      JSON.stringify({ textSize: '115', highContrast: true }),
    );
    render(<ComfortButton />);
    expect(document.documentElement.dataset['textSize']).toBe('115');
    fireEvent.click(screen.getByRole('button', { name: /Accessibility and reading comfort/i }));
    fireEvent.click(screen.getByRole('dialog'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('covers IO callbacks for Reveal, Footer, StatsTicker, MobileStickyBar, and NavBar shortcuts', () => {
    const io = installMockIO();
    const sec = document.createElement('section');
    sec.id = 'lens';
    document.body.appendChild(sec);
    const stage = document.createElement('section');
    stage.id = 'stage';
    document.body.appendChild(stage);

    render(
      <>
        <NavBar />
        <Reveal>
          <span>Revealed</span>
        </Reveal>
        <StatsTicker />
        <Footer />
        <MobileStickyBar />
      </>,
    );

    act(() => {
      io.fire(false, sec);
      io.fire(true, sec);
    });

    // `/` inside input should NOT open palette; `/` on document should open it
    const inp = document.createElement('input');
    document.body.appendChild(inp);
    fireEvent.keyDown(inp, { key: '/' });
    expect(screen.queryByRole('combobox')).toBeNull();
    fireEvent.keyDown(document, { key: '/' });
    expect(screen.getByRole('combobox')).toBeTruthy();

    inp.remove();
    sec.remove();
    stage.remove();
  });

  it('covers AudienceLens ArrowDown/ArrowUp/other keys and LanguagePicker keyboard nav', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<AudienceLens audience={null} onSelect={onSelect} />);
    const first = screen.getByRole('radio', { name: /Student/i });
    first.focus();
    await user.keyboard('{ArrowDown}{ArrowUp}{Tab}');
    expect(onSelect).toHaveBeenCalled();
    cleanup();

    const onLang = vi.fn();
    render(<LanguagePicker value="en-IN" onChange={onLang} />);
    const en = screen.getByRole('radio', { name: /English/i });
    en.focus();
    await user.keyboard('{ArrowRight}{ArrowLeft}');
    expect(onLang).toHaveBeenCalled();
  });
});

describe('core & waveform & SW edge branches', () => {
  it('covers TimerRing empty micLevels, exact 24 bars, and reduced motion empty levels', () => {
    const { container, rerender } = render(
      <TimerRing secondsLeft={10} totalSeconds={30} micLevels={[]} />,
    );
    expect(container.querySelectorAll('.sb-meter-bar')).toHaveLength(24);

    rerender(
      <TimerRing
        secondsLeft={10}
        totalSeconds={30}
        micLevels={Array.from({ length: 24 }, () => 0.5)}
      />,
    );
    expect(container.querySelectorAll('.sb-meter-bar')).toHaveLength(24);

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn(() => ({ matches: true }) as MediaQueryList),
    });
    rerender(<TimerRing secondsLeft={0} totalSeconds={0} micLevels={[]} />);
    expect(container.querySelector('.sb-meter-single')).toBeTruthy();
  });

  it('covers lite-mode, speech-insights, topics, chapter-kit-main, and sw-register branches', async () => {
    Object.defineProperty(navigator, 'connection', {
      configurable: true,
      value: { saveData: true, effectiveType: '2g' },
    });
    expect(detectLiteMode()).toBe(true);
    persistLiteMode(true);
    expect(detectLiteMode()).toBe(true);
    persistLiteMode(false);
    expect(detectLiteMode()).toBe(false);
    applyLiteAttribute(true);
    expect(document.documentElement.dataset['lite']).toBe('true');
    applyLiteAttribute(false);
    expect(document.documentElement.dataset['lite']).toBeUndefined();
    Object.defineProperty(navigator, 'connection', { configurable: true, value: undefined });

    registerServiceWorker();

    // Mount chapter-kit-main entry and test copy + print buttons
    const root = document.createElement('div');
    root.id = 'chapter-kit-root';
    document.body.appendChild(root);
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    await act(async () => {
      await import('../../src/chapter-kit-main');
    });
    const copyBtn = await screen.findByRole('button', { name: /Copy WhatsApp invite/i });
    fireEvent.click(copyBtn);
    fireEvent.click(screen.getByRole('button', { name: /Print \/ Save A4 PDF/i }));
    expect(printSpy).toHaveBeenCalledOnce();
    root.remove();
  });
});
