// Cấu hình phụ thuộc app. Kit không được import code/thư viện riêng của app
// (i18next, tên app...), nên app truyền vào qua configureCore() — gọi một lần
// ở cấp module của App.tsx, TRƯỚC mọi lần dùng FileManager / formatNumber.

export type CoreConfig = {
  /** Thư mục con trong DocumentDirectory chứa file của app, vd 'my_app'. */
  readonly appFolder: string;
  /** Locale cho NumberUtils.formatNumber, vd () => i18next.language. */
  readonly getLocale: () => string | undefined;
};

const DEFAULT_LOCALE = 'vi-VN';

let config: CoreConfig = {
  appFolder: 'app',
  getLocale: () => DEFAULT_LOCALE,
};

export const configureCore = (next: Partial<CoreConfig>) => {
  config = { ...config, ...next };
};

export const getCoreConfig = (): CoreConfig => config;

export const getCoreLocale = (): string => config.getLocale() || DEFAULT_LOCALE;
