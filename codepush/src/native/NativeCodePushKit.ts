import type { TurboModule } from 'react-native';

import { TurboModuleRegistry } from 'react-native';

/**
 * Spec TurboModule — codegen sinh `NativeCodePushKitSpec` (Android/iOS) từ file
 * này, nên tên file, `interface Spec` và tên module phải giữ đúng dạng.
 */
export interface Spec extends TurboModule {
  getConstants(): {
    /** Debug → false (chạy Metro), Release → true. Do native quyết định. */
    isEnabled: boolean;
  };
}

// `get` (không phải `getEnforcing`) để môi trường không có native (Jest) không
// crash — isCodePushEnabled tự fallback.
export default TurboModuleRegistry.get<Spec>('CodePushKit');
