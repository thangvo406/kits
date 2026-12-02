import NativeCodePushKit from './NativeCodePushKit';

// Đọc một lần lúc load module (đồng bộ qua JSI). Fallback `!__DEV__` khi không
// có native module (vd Jest).
const IS_ENABLED: boolean =
  NativeCodePushKit?.getConstants().isEnabled ?? !__DEV__;

/**
 * CodePush chỉ hoạt động ở build release. Giá trị do native quyết định — cùng
 * logic chọn bundle lúc launch (CodePushBundle.kt / CodePushBundle.m).
 */
export function isCodePushEnabled(): boolean {
  return IS_ENABLED;
}
