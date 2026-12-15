import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { LINKS } from '../../src/content/links';
import {
  buildChapterKitUrl,
  buildChapterWhatsAppInvite,
  buildQrMatrix,
  getPosterBenefits,
  parseChapterKitParams,
} from '../../src/core/chapter-kit';

/** Rasterizes a boolean QR matrix into an RGBA buffer with quiet zone for jsQR decoding. */
function rasterizeQr(
  matrix: readonly (readonly boolean[])[],
  scale = 6,
  quiet = 4,
): {
  data: Uint8ClampedArray;
  width: number;
  height: number;
} {
  const modules = matrix.length + quiet * 2;
  const size = modules * scale;
  const data = new Uint8ClampedArray(size * size * 4);
  data.fill(255);
  for (let r = 0; r < matrix.length; r += 1) {
    const row = matrix[r];
    if (!row) continue;
    for (let c = 0; c < row.length; c += 1) {
      if (!row[c]) continue;
      for (let dy = 0; dy < scale; dy += 1) {
        for (let dx = 0; dx < scale; dx += 1) {
          const px = ((r + quiet) * scale + dy) * size + ((c + quiet) * scale + dx);
          data[px * 4] = 20;
          data[px * 4 + 1] = 20;
          data[px * 4 + 2] = 20;
          data[px * 4 + 3] = 255;
        }
      }
    }
  }
  return { data, width: size, height: size };
}

describe('core/chapter-kit & scannable QR verification', () => {
  it('parses URL params, builds kit URLs, benefits, and WhatsApp invite', () => {
    const parsed = parseChapterKitParams('?college=IIT+Delhi&city=New+Delhi&lead=Ananya');
    expect(parsed).toEqual({ college: 'IIT Delhi', city: 'New Delhi', lead: 'Ananya' });
    expect(parseChapterKitParams('')).toEqual({
      college: 'Your College Name',
      city: 'India',
      lead: 'Campus Chapter Lead',
    });

    expect(buildChapterKitUrl(parsed)).toBe(
      '/chapter-kit.html?college=IIT+Delhi&city=New+Delhi&lead=Ananya',
    );
    expect(buildChapterKitUrl({ college: '', city: '', lead: '' })).toBe('/chapter-kit.html');

    expect(getPosterBenefits()).toHaveLength(4);
    const invite = buildChapterWhatsAppInvite(parsed);
    expect(invite).toContain('IIT Delhi');
    expect(invite).toContain(LINKS.memberSignupForm);
  });

  it('encodes LINKS.memberSignupForm into a QR matrix that jsQR decodes accurately', () => {
    const matrix = buildQrMatrix(LINKS.memberSignupForm);
    expect(matrix.length).toBeGreaterThanOrEqual(21);
    const img = rasterizeQr(matrix);
    const decoded = jsQR(img.data, img.width, img.height);
    expect(decoded?.data).toBe(LINKS.memberSignupForm);
  });
});
