import {
  accountStateError,
  classifyRefresh,
  normalizeEmail,
  refreshIdleDeadline,
} from '../../packages/modules/identity/domain/identity-rules';
import { backoffSeconds } from '../../packages/shared/src/outbox/outbox.dispatcher';

const now = new Date('2026-11-30T12:00:00Z');
const later = new Date('2026-12-01T12:00:00Z');
const earlier = new Date('2026-11-29T12:00:00Z');
const fresh = {
  sessionSurface: 'management',
  sessionRevoked: false,
  sessionAbsoluteDeadline: later,
  tokenUsed: false,
  tokenIdleDeadline: later,
};

describe('classifyRefresh', () => {
  it('rotates a fresh, unused token on its own surface', () => {
    expect(classifyRefresh(fresh, 'management', now)).toBe('rotate');
  });

  it('treats an already-used token as reuse', () => {
    expect(classifyRefresh({ ...fresh, tokenUsed: true }, 'management', now)).toBe('reuse');
  });

  it('rejects a token from another surface without treating it as reuse', () => {
    expect(classifyRefresh({ ...fresh, tokenUsed: true }, 'customer', now)).toBe('invalid');
  });

  it('rejects revoked sessions and idle or absolute expiry', () => {
    expect(classifyRefresh({ ...fresh, sessionRevoked: true }, 'management', now)).toBe('invalid');
    expect(classifyRefresh({ ...fresh, tokenIdleDeadline: earlier }, 'management', now)).toBe(
      'invalid',
    );
    expect(classifyRefresh({ ...fresh, sessionAbsoluteDeadline: now }, 'management', now)).toBe(
      'invalid',
    );
  });
});

describe('refreshIdleDeadline', () => {
  it('extends by the idle lifetime but never past the absolute deadline', () => {
    expect(refreshIdleDeadline(now, 3600, later)).toEqual(new Date('2026-11-30T13:00:00Z'));
    expect(refreshIdleDeadline(now, 7 * 24 * 3600, later)).toEqual(later);
  });
});

describe('accountStateError', () => {
  it('allows Active and maps Suspended and Disabled to 403 codes', () => {
    expect(accountStateError('Active')).toBeUndefined();
    expect(accountStateError('Suspended')).toMatchObject({
      code: 'account_suspended',
      category: 'authorization',
    });
    expect(accountStateError('Disabled')).toMatchObject({
      code: 'account_disabled',
      category: 'authorization',
    });
  });
});

describe('normalizeEmail', () => {
  it('trims and lower-cases', () => {
    expect(normalizeEmail('  Rania@Example.COM ')).toBe('rania@example.com');
  });
});

describe('outbox backoffSeconds', () => {
  it('doubles from 5 seconds and caps at one hour', () => {
    expect([1, 2, 3, 4].map(backoffSeconds)).toEqual([5, 10, 20, 40]);
    expect(backoffSeconds(20)).toBe(3600);
  });
});
