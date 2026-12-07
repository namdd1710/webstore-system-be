import { describe, expect, it } from 'vitest';
import { canTransitionOrderRequest, formatOrderRequestCode } from './order-request';

describe('order request domain rules', () => {
  it('formats a zero padded code suffix with a calendar date', () => {
    expect(formatOrderRequestCode(new Date('2026-12-07T23:59:00.000Z'), 42)).toBe(
      'REQ-20261207-0042',
    );
  });

  it('allows the lead flow and rejects skipping or leaving a terminal state', () => {
    expect(canTransitionOrderRequest('new', 'contacted')).toBe(true);
    expect(canTransitionOrderRequest('contacted', 'quoted')).toBe(true);
    expect(canTransitionOrderRequest('quoted', 'converted')).toBe(true);
    expect(canTransitionOrderRequest('new', 'converted')).toBe(false);
    expect(canTransitionOrderRequest('converted', 'rejected')).toBe(false);
  });
});
