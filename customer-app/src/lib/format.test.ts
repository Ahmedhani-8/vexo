import { describe, expect, it } from 'vitest';
import { formatEstimatedMinutes, formatMinutes, formatMoney } from './format';

describe('formatMoney', () => {
  it('formats ILS with two decimals and a leading symbol', () => {
    expect(formatMoney(15)).toBe('₪15.00');
    expect(formatMoney(20)).toBe('₪20.00');
    expect(formatMoney(150)).toBe('₪150.00');
  });

  it('accepts string amounts', () => {
    expect(formatMoney('15')).toBe('₪15.00');
  });

  it('keeps western digits and the ₪ symbol in every locale', () => {
    expect(formatMoney(15, 'ar')).toBe('₪15.00');
    expect(formatMoney(15, 'en')).toBe('₪15.00');
  });

  it('does not mix currency with a time unit', () => {
    const result = formatMoney(20);
    expect(result).not.toContain('min');
  });
});

describe('formatEstimatedMinutes', () => {
  it('renders a single estimate as localized approximate text', () => {
    expect(formatEstimatedMinutes(30, null, 'en')).toBe('Approximately 30 min');
    expect(formatEstimatedMinutes(30, null, 'ar')).toBe('30 دقيقة تقريبًا');
  });

  it('renders a range with an en dash', () => {
    expect(formatEstimatedMinutes(20, 30, 'en')).toBe('20–30 min');
    expect(formatEstimatedMinutes(20, 30, 'ar')).toBe('20–30 دقيقة');
  });

  it('treats equal bounds as a single estimate', () => {
    expect(formatEstimatedMinutes(45, 45, 'en')).toBe('Approximately 45 min');
  });

  it('returns an empty string when no value is present', () => {
    expect(formatEstimatedMinutes(null, null, 'en')).toBe('');
    expect(formatEstimatedMinutes(undefined, undefined, 'ar')).toBe('');
  });

  it('never outputs raw tilde or duplicated unit artifacts', () => {
    const single = formatEstimatedMinutes(30, null, 'en');
    const range = formatEstimatedMinutes(20, 30, 'en');
    expect(single).not.toContain('~');
    expect(range).not.toContain('~');
    expect(single).not.toContain('min min');
    expect(range).not.toContain('min min');
  });
});

describe('formatMinutes', () => {
  it('still formats plain minute counts without tildes', () => {
    expect(formatMinutes(25)).toBe('25 min');
    expect(formatMinutes(90)).toBe('1 h 30 min');
  });
});
