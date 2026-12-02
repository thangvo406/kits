#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Nguồn duy nhất quyết định CodePush có hoạt động hay không, dùng chung cho
/// native (chọn bundle lúc launch — AppDelegate.bundleURL) và JS (qua
/// TurboModule CodePushKit). Song song với CodePushBundle.kt bên Android.
@interface CodePushBundle : NSObject

/// Debug → NO (chạy Metro), Release → YES. Theo macro DEBUG của cấu hình build.
@property (class, nonatomic, readonly) BOOL isEnabled;

/// URL bundle OTA nếu CodePush đang bật và file tồn tại, không rỗng; ngược lại
/// nil để caller fallback về main.jsbundle.
+ (nullable NSURL *)bundleURL;

@end

NS_ASSUME_NONNULL_END
