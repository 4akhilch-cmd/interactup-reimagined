import { describe, expect, it } from 'vitest';
import { SlidingWindowRateLimiter, extractClientIp } from '../../src/lib/ratelimit';

describe('lib/ratelimit', () => {
  it('extracts client IP from x-forwarded-for, x-real-ip, socket, or unknown', () => {
    expect(extractClientIp({ 'x-forwarded-for': '1.2.3.4, 5.6.7.8' })).toBe('1.2.3.4');
    expect(extractClientIp({ 'x-forwarded-for': ['9.8.7.6, 1.1.1.1'] })).toBe('9.8.7.6');
    expect(extractClientIp({ 'x-real-ip': '10.0.0.1' })).toBe('10.0.0.1');
    expect(extractClientIp({ 'x-real-ip': ['10.0.0.2'] })).toBe('10.0.0.2');
    expect(extractClientIp({}, '127.0.0.1')).toBe('127.0.0.1');
    expect(extractClientIp({})).toBe('unknown');
  });

  it('enforces sliding window per IP and bounds tracked IP memory', () => {
    let clock = 10_000;
    const limiter = new SlidingWindowRateLimiter({
      maxRequests: 2,
      windowMs: 1000,
      maxTrackedIps: 2,
      now: () => clock,
    });

    expect(limiter.check('1.1.1.1')).toMatchObject({ allowed: true, remaining: 1 });
    clock += 200;
    expect(limiter.check('1.1.1.1')).toMatchObject({ allowed: true, remaining: 0 });
    const blocked = limiter.check('1.1.1.1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetMs).toBe(800);

    expect(limiter.check('2.2.2.2').allowed).toBe(true);
    expect(limiter.check('3.3.3.3').allowed).toBe(true);

    clock += 1200;
    expect(limiter.check('1.1.1.1').allowed).toBe(true);
    clock += 1200;
    expect(limiter.check('4.4.4.4').allowed).toBe(true);

    limiter.clear();
    expect(limiter.check('1.1.1.1').remaining).toBe(1);
  });
});
