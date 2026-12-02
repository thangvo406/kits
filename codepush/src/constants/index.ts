import type {
  TCodePushKitLogger,
  TCodePushKitScale,
  TCodePushKitStorage,
  TCodePushKitTexts,
  TCodePushKitTheme,
} from '../types';

import { ScaleSize } from '@kits/core';
import { FileManager } from '@kits/core/utils/FileManager';
import { createMMKV } from 'react-native-mmkv';

/**
 * Key lưu hash bản đã cài. GIỮ NGUYÊN giá trị: app đã chạy bản cũ (trước khi
 * tách kit) lưu đúng key này, đổi đi thì máy đó sẽ cài lại bản hiện tại.
 */
export const LAST_INSTALLED_HASH_KEY = 'CODE_PUSH_LAST_RESTART_HASH_KEY';

export const PERCENT_MAX = 100;

/** Check chặn màn hình đầu nên phải nhanh; hết hạn thì mở app luôn. */
export const CHECK_TIMEOUT_MS = 8000;

// Timeout tải bundle lúc launch (xem getDownloadTimeoutMs trong utils/index.ts):
// chấp nhận chờ tới khi tốc độ tụt dưới MIN_DOWNLOAD_KBPS, cộng thêm
// DOWNLOAD_TIMEOUT_BUFFER_MS cho overhead. MIN_DOWNLOAD_KBPS là mặc định của prop
// `minDownloadKbps`; các hằng còn lại là nội bộ — app không cấu hình.
export const MIN_DOWNLOAD_KBPS = 20;
export const DOWNLOAD_TIMEOUT_BUFFER_MS = 30_000;
export const MIN_DOWNLOAD_TIMEOUT_MS = 30_000;
export const DEFAULT_DOWNLOAD_READ_TIMEOUT_MS = 300_000;

// Màn tiến độ giả (debug.mockUpdateScreen).
export const MOCK_TICK_MS = 200;
export const MOCK_STEP_PERCENT = 7;
export const MOCK_INSTALL_MS = 2500;

// ── UI mặc định: app ghi đè qua prop `updateTexts` / `theme`. ─────────────────

/** Chuỗi mặc định (tiếng Anh) cho UI của kit; app ghi đè qua prop `updateTexts`. */
export const DEFAULT_TEXTS: TCodePushKitTexts = {
  installingTitle: 'Installing the update',
  updateAvailableDesc:
    'A new version of the app is ready. Updating takes a few seconds and the app restarts when it is done.',
  updateAvailableTitle: 'Update available',
  updateLater: 'Later',
  updateNow: 'Update now',
  updateRequiredDesc:
    'A required update is available. Please update to continue using the app.',
  updatingDescription:
    'Downloading the latest version. The app will restart automatically when it is done.',
  updatingTitle: 'Updating the app',
};

/** Nguồn màu duy nhất của kit; app ghi đè qua prop `theme`. */
export const DEFAULT_THEME: TCodePushKitTheme = {
  background: '#022047',
  primary: '#FFFFFF',
  statusBarStyle: 'light-content',
  text: '#FFFFFF',
  textSecondary: 'rgba(255, 255, 255, 0.85)',
  track: 'rgba(255, 255, 255, 0.2)',
};

// ── Adapter mặc định khi app không truyền prop (chỗ duy nhất import @kits/core
// và react-native-mmkv). ───────────────────────────────────────────────────

/** Không truyền `scale` → dùng ScaleSize của @kits/core. */
export const DEFAULT_SCALE: TCodePushKitScale = ScaleSize;

/** Không truyền `logger` → ghi ra file log qua FileManager của @kits/core. */
export const DEFAULT_LOGGER: TCodePushKitLogger = (tag, message) => {
  void FileManager.appendLog(`CodePush ${tag}`, message);
};

/** Id MMKV riêng của kit khi app không truyền `storage`. */
const DEFAULT_STORAGE_ID = 'kits-codepush';

let defaultStorage: TCodePushKitStorage | undefined;

/**
 * Không truyền `storage` → MMKV riêng của kit, chỉ tạo khi thật sự cần. Lưu ý:
 * hash đã lưu trong storage khác của app (nếu có) sẽ không đọc được ở đây.
 */
export const getDefaultStorage = (): TCodePushKitStorage => {
  defaultStorage ??= createMMKV({ id: DEFAULT_STORAGE_ID });
  return defaultStorage;
};
