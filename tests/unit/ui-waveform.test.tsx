/**
 * @vitest-environment jsdom
 */
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TimerRing } from '../../src/features/SpeakBooth/TimerRing';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: undefined,
  });
});

describe('<TimerRing /> live 24-bar marigold waveform', () => {
  it('renders 24 marigold bars driven by AnalyserNode levels in normal motion', () => {
    const { container } = render(
      <TimerRing
        secondsLeft={18}
        totalSeconds={30}
        micLevels={[0.2, 0.6, 0.9, 0.4, 0.3, 0.7, 0.5, 0.2]}
      />,
    );
    const bars = container.querySelectorAll('.sb-meter-bar');
    expect(bars).toHaveLength(24);
    expect((bars[0] as HTMLElement).style.getPropertyValue('--level')).toBe('0.20');
  });

  it('renders a single level bar when prefers-reduced-motion is active', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn(() => ({ matches: true }) as MediaQueryList),
    });
    const { container } = render(
      <TimerRing secondsLeft={12} totalSeconds={30} micLevels={[0.5, 0.7]} />,
    );
    expect(container.querySelectorAll('.sb-meter-bar')).toHaveLength(0);
    const single = container.querySelector<HTMLElement>('.sb-meter-single');
    expect(single).toBeTruthy();
    expect(single?.style.getPropertyValue('--level')).toBe('0.60');
  });
});
