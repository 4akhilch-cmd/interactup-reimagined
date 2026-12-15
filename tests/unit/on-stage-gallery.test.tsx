/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen } from '@testing-library/react';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { ON_STAGE_POSTERS } from '../../src/core/on-stage-data';
import { OnStageGallery } from '../../src/features/OnStageGallery/OnStageGallery';

afterEach(cleanup);

describe('<OnStageGallery />', () => {
  it('renders all 8 real InteractUp event posters with lazy WebP assets and honest alt text', () => {
    expect(ON_STAGE_POSTERS.length).toBe(8);
    for (const poster of ON_STAGE_POSTERS) {
      const file = path.join(process.cwd(), 'public', poster.src.replace(/^\//, ''));
      expect(existsSync(file)).toBe(true);
      expect(poster.alt.length).toBeGreaterThan(20);
    }

    render(<OnStageGallery />);
    expect(
      screen.getByRole('heading', { level: 3, name: /On stage — real InteractUp events/i }),
    ).toBeTruthy();
    expect(screen.getByText(/Source: interactup\.in\/assets\/gallery/i)).toBeTruthy();
    const imgs = screen.getAllByRole('img');
    expect(imgs).toHaveLength(8);
    for (const img of imgs) {
      expect(img.getAttribute('loading')).toBe('lazy');
    }
  });
});
