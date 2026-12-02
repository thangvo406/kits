#import "CodePushKit.h"

#import "CodePushBundle.h"

@implementation CodePushKit

RCT_EXPORT_MODULE(CodePushKit)

/// Chỉ trả hằng số, không đụng UIKit.
+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

- (facebook::react::ModuleConstants<JS::NativeCodePushKit::Constants::Builder>)constantsToExport
{
  return [self getConstants];
}

- (facebook::react::ModuleConstants<JS::NativeCodePushKit::Constants::Builder>)getConstants
{
  return facebook::react::typedConstants<JS::NativeCodePushKit::Constants::Builder>({
      .isEnabled = CodePushBundle.isEnabled,
  });
}

- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeCodePushKitSpecJSI>(params);
}

@end
