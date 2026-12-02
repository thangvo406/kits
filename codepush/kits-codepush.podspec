require "json"

package = JSON.parse(File.read(File.join(__dir__, "package.json")))

Pod::Spec.new do |s|
  s.name         = "kits-codepush"
  s.version      = package["version"]
  s.summary      = package["description"]
  s.license      = package["license"]
  s.authors      = package["author"]
  s.homepage     = package["homepage"]
  s.platforms    = { :ios => min_ios_version_supported }
  # Tag chung của repo kits (vX.Y.Z) — cài từ git qua Yarn workspace nên pod
  # luôn build từ source trong node_modules, field này chỉ để podspec hợp lệ.
  s.source       = { :git => "https://github.com/thangvo406/kits.git", :tag => "v#{s.version}" }

  s.source_files        = "ios/**/*.{h,m,mm}"
  # Chỉ CodePushBundle.h là public (Swift `import kits_codepush` thấy được);
  # CodePushKit.h kéo header C++ của codegen nên giữ private.
  s.public_header_files = "ios/CodePushBundle.h"

  # DEFINES_MODULE: sinh module map để AppDelegate.swift `import kits_codepush`
  # được cả khi pod build dạng static library.
  s.pod_target_xcconfig = { "DEFINES_MODULE" => "YES" }

  install_modules_dependencies(s)
end
