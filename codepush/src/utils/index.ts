import { MIN_DOWNLOAD_TIMEOUT_MS } from '../constants';

/** Bundle đang chạy là bản kèm theo store, chưa nhận OTA nào. */
export const STORE_BUNDLE_LABEL = '';

export const withTimeout = async <T>(
  task: Promise<T>,
  ms: number,
): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      task,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error('CodePush timeout'));
        }, ms);
      }),
    ]);
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
};

/**
 * Timeout tải bundle theo TỔNG thời gian, tính động theo packageSize.
 *
 * Không dùng kiểu "reset khi có progress": RNFS trên iOS chỉ bắn
 * DownloadProgress qua self.bridge, mà New Architecture (bridgeless) thì
 * self.bridge luôn nil — progress event không bao giờ tới JS dù native vẫn tải
 * khỏe. RNFS iOS cũng tải vào file tạm rồi mới move sang toFile nên không poll
 * dung lượng được.
 *
 * `minDownloadKbps` là tốc độ tối thiểu chấp nhận; `bufferMs` cộng thêm cho
 * overhead (mở kết nối, ghi file, cài đặt).
 */
export const getDownloadTimeoutMs = (
  packageSize: number,
  minDownloadKbps: number,
  bufferMs: number,
): number => {
  if (packageSize <= 0) {
    return MIN_DOWNLOAD_TIMEOUT_MS;
  }
  const transferMs = (packageSize / (minDownloadKbps * 1024)) * 1000;
  return Math.max(MIN_DOWNLOAD_TIMEOUT_MS, transferMs + bufferMs);
};

/** Chuỗi log đầy đủ (message + stack) cho lỗi bất kỳ — dùng khi ghi logger. */
export const errorToMessage = (error: unknown): string =>
  error instanceof Error
    ? `${error.message}\n${error.stack ?? ''}`
    : String(error);
