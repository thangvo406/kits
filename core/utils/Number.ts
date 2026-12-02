import { getCoreLocale } from './config';

const formatterCache = new Map<string, Intl.NumberFormat>();

function _pattern(useTime = false, withDash = false) {
  const p =
    `${(useTime ? Date.now() : Math.random()).toString(16)}0000000`.slice(
      2,
      10,
    );
  return withDash ? `-${p.slice(0, 4)}-${p.slice(4, 8)}` : p;
}

function nextUUID() {
  return (
    _pattern(true) + _pattern(false, true) + _pattern(false, true) + _pattern()
  );
}

const isNumber = (text: string) => {
  const reg = new RegExp(String.raw`^\d+$`);
  return reg.test(text);
};

/**
 * Format số theo locale lấy từ configureCore({ getLocale }), mặc định ko-KR.
 * Ví dụ: 1234567.5 → "1,234,567.5". Trả '' nếu không phải số.
 * Lưu ý: text đã render chỉ đổi theo ngôn ngữ mới khi component re-render.
 */
const formatNumber = (
  value: number | string | undefined,
  options?: Intl.NumberFormatOptions,
): string => {
  if (value === undefined || value === '') {
    return '';
  }
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric)) {
    return '';
  }
  const locale = getCoreLocale();
  // Tạo Intl.NumberFormat tốn kém; dùng lại một instance cho mỗi locale+options.
  const key = `${locale}|${JSON.stringify(options ?? {})}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options);
    formatterCache.set(key, formatter);
  }
  return formatter.format(numeric);
};

export default {
  nextUUID,
  isNumber,
  formatNumber,
};
