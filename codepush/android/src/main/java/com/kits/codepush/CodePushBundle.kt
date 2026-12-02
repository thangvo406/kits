package com.kits.codepush

import android.content.Context
import android.content.pm.ApplicationInfo
import java.io.File

/**
 * Nguồn duy nhất quyết định CodePush có hoạt động hay không, dùng chung cho
 * native (chọn bundle lúc launch — MainApplication.getJSBundleFile) và JS (qua
 * CodePushKitModule.getConstants).
 *
 * Debug luôn chạy bundle từ Metro nên CodePush chỉ bật ở build release. Đọc cờ
 * FLAG_DEBUGGABLE của app (AGP sinh từ buildType `debuggable`) thay vì
 * BuildConfig.DEBUG: BuildConfig của module library không phản ánh chắc chắn
 * buildType của app. Song song với CodePushBundle.m bên iOS.
 */
object CodePushBundle {
  /** Bundle OTA do react-native-codepush-sdk cài vào (RNFS.DocumentDirectoryPath = filesDir). */
  private const val BUNDLE_RELATIVE_PATH = "CustomCodePush/current.bundle"

  @JvmStatic
  fun isEnabled(context: Context): Boolean =
    (context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) == 0

  /**
   * Đường dẫn bundle OTA nếu CodePush đang bật và file tồn tại, không rỗng;
   * ngược lại trả null để RN fallback về bundle đóng trong APK (hoặc Metro ở debug).
   */
  @JvmStatic
  fun bundleFile(context: Context): String? {
    if (!isEnabled(context)) {
      return null
    }
    val bundle = File(context.filesDir, BUNDLE_RELATIVE_PATH)
    return if (bundle.exists() && bundle.length() > 0) bundle.absolutePath else null
  }
}
