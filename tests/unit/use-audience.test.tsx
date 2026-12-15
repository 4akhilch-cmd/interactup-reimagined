/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudienceProvider, parseAudience, useAudience } from '../../src/hooks/useAudience';
import { registerServiceWorker } from '../../src/lib/sw-register';

function Probe(): ReactElement {
  const { audience, setAudience } = useAudience();
  return (
    <div>
      <span data-testid="current">{audience ?? 'none'}</span>
      <button
        type="button"
        onClick={() => {
          setAudience('college');
        }}
      >
        Choose college
      </button>
      <button
        type="button"
        onClick={() => {
          setAudience(null);
        }}
      >
        Clear
      </button>
    </div>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
});

afterEach(cleanup);

describe('parseAudience', () => {
  it('accepts valid audiences case-insensitively and rejects others', () => {
    expect(parseAudience('student')).toBe('student');
    expect(parseAudience(' College ')).toBe('college');
    expect(parseAudience('COMPANY')).toBe('company');
    expect(parseAudience('founder')).toBe('founder');
    expect(parseAudience('other')).toBeNull();
    expect(parseAudience('')).toBeNull();
    expect(parseAudience(null)).toBeNull();
  });
});

describe('AudienceProvider & useAudience', () => {
  it('starts null when neither query param nor localStorage is set', () => {
    render(
      <AudienceProvider>
        <Probe />
      </AudienceProvider>,
    );
    expect(screen.getByTestId('current').textContent).toBe('none');
  });

  it('prefers ?for= URL param over localStorage and syncs storage', () => {
    window.localStorage.setItem('iu-audience', 'student');
    window.history.replaceState(null, '', '/?for=founder#lens');
    render(
      <AudienceProvider>
        <Probe />
      </AudienceProvider>,
    );
    expect(screen.getByTestId('current').textContent).toBe('founder');
    expect(window.localStorage.getItem('iu-audience')).toBe('founder');
  });

  it('reads from localStorage when ?for= is absent or invalid', () => {
    window.localStorage.setItem('iu-audience', 'company');
    window.history.replaceState(null, '', '/?for=invalid');
    render(
      <AudienceProvider>
        <Probe />
      </AudienceProvider>,
    );
    expect(screen.getByTestId('current').textContent).toBe('company');
  });

  it('updates state, localStorage, and ?for= URL param on setAudience and clear', async () => {
    const user = userEvent.setup();
    render(
      <AudienceProvider>
        <Probe />
      </AudienceProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Choose college' }));
    expect(screen.getByTestId('current').textContent).toBe('college');
    expect(window.localStorage.getItem('iu-audience')).toBe('college');
    expect(new URLSearchParams(window.location.search).get('for')).toBe('college');

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByTestId('current').textContent).toBe('none');
    expect(window.localStorage.getItem('iu-audience')).toBeNull();
    expect(new URLSearchParams(window.location.search).get('for')).toBeNull();
  });

  it('handles storage errors gracefully and works outside a provider', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    render(
      <AudienceProvider>
        <Probe />
      </AudienceProvider>,
    );
    expect(screen.getByTestId('current').textContent).toBe('none');
    await user.click(screen.getByRole('button', { name: 'Choose college' }));
    expect(screen.getByTestId('current').textContent).toBe('college');
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByTestId('current').textContent).toBe('none');

    cleanup();
    render(<Probe />);
    await user.click(screen.getByRole('button', { name: 'Choose college' }));
    expect(screen.getByTestId('current').textContent).toBe('none');
  });

  it('registers /sw.js after load when serviceWorker is supported', () => {
    const register = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: { register },
    });
    registerServiceWorker();
    expect(register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' });

    Object.defineProperty(document, 'readyState', { configurable: true, value: 'loading' });
    register.mockClear();
    registerServiceWorker();
    expect(register).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('load'));
    expect(register).toHaveBeenCalledWith('/sw.js', { updateViaCache: 'none' });
    Object.defineProperty(document, 'readyState', { configurable: true, value: 'complete' });
  });
});
