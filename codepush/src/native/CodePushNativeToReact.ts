import NativeCodePushKit from './NativeCodePushKit';

type TCodePushNativeConstants = {
  /** Debug → false (chạy Metro), Release → true. */
  readonly isEnabled: boolean;
};

/** Không có native module (vd Jest) → coi như Release khi không phải __DEV__. */
const FALLBACK_CONSTANTS: TCodePushNativeConstants = { isEnabled: !__DEV__ };

// Đọc một lần lúc load module (đồng bộ qua JSI) — getConstants() không đổi
// trong suốt vòng đời app.
const NATIVE_CONSTANTS: TCodePushNativeConstants =
  NativeCodePushKit?.getConstants() ?? FALLBACK_CONSTANTS;

/**
 * Cầu nối native → JS của kit: chỗ DUY NHẤT trong JS đọc TurboModule
 * `CodePushKit`. Phần còn lại của kit dùng object này, không import spec trực
 * tiếp.
 */
const CodePushNativeToReact = {
  /**
   * CodePush chỉ hoạt động ở build release. Giá trị do native quyết định — cùng
   * logic chọn bundle lúc launch (CodePushBundle.kt / CodePushBundle.m).
   */
  isEnabled: (): boolean => NATIVE_CONSTANTS.isEnabled,
};

export default CodePushNativeToReact;

/** Public API (giữ tên cũ): `isCodePushEnabled()`. */
export const isCodePushEnabled = CodePushNativeToReact.isEnabled;
