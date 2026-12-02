#import "CodePushBundle.h"

/// Bundle OTA do react-native-codepush-sdk cài vào Documents/.
static NSString *const kBundleRelativePath = @"CustomCodePush/current.bundle";

@implementation CodePushBundle

+ (BOOL)isEnabled
{
#if DEBUG
  return NO;
#else
  return YES;
#endif
}

+ (nullable NSURL *)bundleURL
{
  if (!self.isEnabled) {
    return nil;
  }
  NSURL *documents =
      [[NSFileManager defaultManager] URLsForDirectory:NSDocumentDirectory inDomains:NSUserDomainMask].firstObject;
  if (documents == nil) {
    return nil;
  }
  NSURL *url = [documents URLByAppendingPathComponent:kBundleRelativePath];
  NSDictionary<NSFileAttributeKey, id> *attributes =
      [[NSFileManager defaultManager] attributesOfItemAtPath:url.path error:nil];
  NSNumber *size = attributes[NSFileSize];
  if (size == nil || size.unsignedLongLongValue == 0) {
    return nil;
  }
  return url;
}

@end
