import { configureCore } from './config';
import NumberUtils from './Number';

const { formatNumber } = NumberUtils;

describe('NumberUtils.formatNumber', () => {
  afterEach(() => {
    configureCore({ getLocale: () => undefined });
  });

  it('formats with the default ko-KR locale', () => {
    expect(formatNumber(1_234_567.5)).toBe('1,234,567.5');
    expect(formatNumber('2500')).toBe('2,500');
  });

  it('returns empty string for non-numeric input', () => {
    expect(formatNumber(undefined)).toBe('');
    expect(formatNumber('')).toBe('');
    expect(formatNumber('abc')).toBe('');
    expect(formatNumber(Number.NaN)).toBe('');
  });

  it('uses the locale from configureCore and reacts to changes', () => {
    configureCore({ getLocale: () => 'de-DE' });
    expect(formatNumber(1_234_567.5)).toBe('1.234.567,5');
    configureCore({ getLocale: () => 'en-US' });
    expect(formatNumber(1_234_567.5)).toBe('1,234,567.5');
  });
});
