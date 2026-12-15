/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearLocalEnquiries,
  loadLocalEnquiries,
  LOCAL_ENQUIRIES_KEY,
  recordLocalEnquiry,
} from '../../src/core/local-enquiries';
import { CampusEnquiry } from '../../src/features/CampusEnquiry/CampusEnquiry';

interface OpsModule {
  renderLocalEnquiriesPanel: (container: HTMLElement | null, webhookConnected: boolean) => void;
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('Ops "This device" local enquiries panel (before & after Sheet webhook)', () => {
  it('stores at most the last 10 enquiries in localStorage and supports Clear', () => {
    for (let i = 1; i <= 12; i += 1) {
      recordLocalEnquiry({
        type: 'college',
        name: `Faculty ${String(i)}`,
        org: `College ${String(i)}`,
        city: 'Pune',
        trackId: '',
        message: 'Chapter request',
      });
    }
    const items = loadLocalEnquiries();
    expect(items).toHaveLength(10);
    expect(items[0]?.name).toBe('Faculty 12');

    clearLocalEnquiries();
    expect(loadLocalEnquiries()).toHaveLength(0);
  });

  it('records a CampusEnquiry submission and displays it in /ops "This device" when webhook is unset, then clears it', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, delivered: false, whatsapp: 'https://wa.me/1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(<CampusEnquiry />);
    await user.type(screen.getByLabelText('Your name'), 'Dr. Meera Nair');
    await user.type(screen.getByLabelText('Campus email'), 'meera@college.edu.in');
    await user.type(screen.getByLabelText('College / institution'), "St. Xavier's College");
    await user.type(screen.getByLabelText('City'), 'Pune');
    await user.type(
      screen.getByLabelText('What would you like to launch?'),
      'Campus chapter & debates.',
    );
    await user.click(screen.getByRole('button', { name: 'Request a campus chapter' }));

    const opsPath = '../../public/ops.js';
    const opsMod = (await import(/* @vite-ignore */ opsPath)) as OpsModule;
    const container = document.createElement('section');
    document.body.appendChild(container);

    // State 1: webhook NOT set
    opsMod.renderLocalEnquiriesPanel(container, false);
    expect(container.textContent).toContain('This device');
    expect(container.textContent).toContain(
      'Only on this device. Connect the Sheet to collect from everyone.',
    );
    expect(container.textContent).toContain("St. Xavier's College");
    expect(container.textContent).toContain('Dr. Meera Nair');

    const clearBtn = container.querySelector('button');
    expect(clearBtn?.textContent).toBe('Clear');
    vi.useFakeTimers();
    clearBtn?.click();
    // Rows collapse and undo toast appears before localStorage is cleared
    expect(container.querySelector('.ops-local-list-collapsing')).not.toBeNull();
    expect(container.textContent).toContain('Enquiries cleared');
    expect(window.localStorage.getItem(LOCAL_ENQUIRIES_KEY)).not.toBeNull();

    // Clicking Undo restores the rows and cancels the clear
    const undoBtn = container.querySelector<HTMLButtonElement>('.ops-undo-btn');
    expect(undoBtn?.textContent).toBe('Undo');
    undoBtn?.click();
    expect(container.querySelector('.ops-local-list-collapsing')).toBeNull();
    expect(container.querySelector('.ops-undo-toast')).toBeNull();
    expect(window.localStorage.getItem(LOCAL_ENQUIRIES_KEY)).not.toBeNull();

    // Clicking Clear again and waiting 5 s commits the removal
    clearBtn?.click();
    vi.advanceTimersByTime(5000);
    vi.useRealTimers();
    expect(window.localStorage.getItem(LOCAL_ENQUIRIES_KEY)).toBeNull();
    expect(container.textContent).toContain('No enquiries submitted from this browser yet');

    // State 2: webhook IS set
    opsMod.renderLocalEnquiriesPanel(container, true);
    expect(container.textContent).toContain('Connected — rows go to your Sheet');
    expect(container.textContent).not.toContain('Only on this device');

    container.remove();
  });
});
