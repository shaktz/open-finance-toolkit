import { describe, expect, it } from 'vitest';
import { guessRegion } from '../config/regions';
import { currencySymbol, formatMoney, formatMonths, formatPercent } from './format/format';
import { parseNumber } from './validation/parseNumber';

const rules = { min: -1000, max: 10_000_000 };
const value = (raw: string) => {
  const parsed = parseNumber(raw, rules);
  return parsed.ok ? parsed.value : parsed.message;
};

describe('parseNumber', () => {
  it('accepts plain, western and Indian grouping', () => {
    expect(value('1234.50')).toBe(1234.5);
    expect(value(' 1,234,567 ')).toBe(1234567);
    expect(value('12,34,567.89')).toBe(1234567.89);
    expect(value('-.5')).toBe(-0.5);
  });

  it('refuses ambiguous or malformed text instead of guessing', () => {
    for (const raw of ['1,5', '1,23', 'abc', '1e5', '1.2.3', '12 000', 'NaN', 'Infinity', '-']) {
      expect(parseNumber(raw, rules).ok, raw).toBe(false);
    }
  });

  it('never fills in a required blank', () => {
    expect(parseNumber('', rules)).toEqual({ ok: false, message: 'Enter a number.' });
    expect(parseNumber('', { ...rules, optional: true })).toEqual({ ok: true, value: 0 });
  });

  it('checks limits and whole numbers', () => {
    expect(value('-1001')).toBe('Enter a number from -1,000 to 10,000,000.');
    expect(parseNumber('1.5', { ...rules, whole: true }).ok).toBe(false);
  });
});

describe('formatting', () => {
  it('uses each region’s symbol and grouping', () => {
    expect(formatMoney(1234567.891, 'IN')).toBe('₹12,34,567.89');
    expect(formatMoney(1234567.891, 'US')).toBe('$1,234,567.89');
    expect(formatMoney(1.005, 'GB')).toBe('£1.01');
    expect(formatMoney(10, 'EU', 0)).toBe('€10');
    expect(formatMoney(1234.5, 'OTHER')).toBe('1,234.50');
    expect(currencySymbol('CA')).toBe('$');
    expect(currencySymbol('OTHER')).toBeUndefined();
    expect(formatPercent(-0.001, 'US')).toBe('0%');
  });

  it('describes months', () => {
    expect(formatMonths(126)).toBe('10 years 6 months');
    expect(formatMonths(13)).toBe('1 year 1 month');
    expect(formatMonths(0)).toBe('0 months');
  });
});

describe('guessRegion', () => {
  it('prefers the time zone, then the language', () => {
    expect(guessRegion('Asia/Calcutta', 'en-US')).toBe('IN');
    expect(guessRegion('America/Toronto', 'en-US')).toBe('CA');
    expect(guessRegion('Europe/Paris', 'fr')).toBe('EU');
    expect(guessRegion('Asia/Dubai', 'en-GB')).toBe('GB');
    expect(guessRegion('Asia/Tokyo', 'ja')).toBe('OTHER');
  });
});
