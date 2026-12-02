package com.kits.codepush

import com.facebook.react.bridge.ReactApplicationContext

/**
 * TurboModule `CodePushKit`. Chỉ export hằng số, đọc đồng bộ ở JS qua
 * getConstants() ngay lần render đầu.
 */
class CodePushKitModule(
  reactContext: ReactApplicationContext,
) : NativeCodePushKitSpec(reactContext) {

  override fun getName(): String = NAME

  override fun getTypedExportedConstants(): Map<String, Any> =
    mapOf(IS_ENABLED to CodePushBundle.isEnabled(reactApplicationContext))

  companion object {
    const val NAME = NativeCodePushKitSpec.NAME
    private const val IS_ENABLED = "isEnabled"
  }
}
