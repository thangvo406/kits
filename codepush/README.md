# @kits/codepush

Bộ tích hợp CodePush (OTA update) dùng lại được cho các app React Native:

- **Native** — quyết định CodePush có hoạt động không và chọn bundle JS lúc launch.
- **JS** — gate chặn màn hình đầu cho tới khi check/tải/cài update xong, check lại
  khi app quay về foreground, hỏi người dùng trước khi tải giữa phiên.
- **UI mặc định** — màn tiến độ tải/cài và popup hỏi cập nhật; app có thể ghi đè.

Bọc [`react-native-codepush-sdk`](https://github.com/picassio/RN-CodePush) (peer dependency).

## Hành vi theo loại build

| Build | `isCodePushEnabled()` | Bundle JS lúc launch | Gate |
|---|---|---|---|
| Debug | `false` | Metro | Bỏ qua — vào app ngay, không gọi server |
| Release | `true` | Bundle OTA nếu có, ngược lại bundle đóng gói sẵn | Check → tải → cài → restart |

Native là nguồn duy nhất quyết định:
- **Android**: `ApplicationInfo.FLAG_DEBUGGABLE` của app (do buildType `debuggable`
  sinh ra — `debug` = true, `release` = false; không set tay).
- **iOS**: macro `DEBUG` của cấu hình build.

## Yêu cầu

- React Native **0.76+**, New Architecture bật (đã chạy trên 0.81).
- Yarn 3+ (cài từ git qua `#workspace=`), `nodeLinker: node-modules`.
- Một CodePush server tương thích `react-native-codepush-sdk` + deployment key cho
  từng nền tảng.

### Peer dependencies

```sh
yarn add react-native-codepush-sdk@1.1.4 react-native-fs react-native-zip-archive \
  @react-native-async-storage/async-storage react-native-device-info react-native-restart \
  react-native-mmkv
```

Cùng với `@kits/core` (cùng repo, cùng tag — xem bước 1) — kit dùng `ScaleSize` và
`FileManager` của nó làm mặc định.

## Cài đặt

### 1. Thêm package

Cài từ repo git `kits` (Yarn workspace). `@kits/core` và `@kits/codepush` luôn
ghim **cùng một tag**:

```json
{
  "dependencies": {
    "@kits/codepush": "https://github.com/thangvo406/kits.git#workspace=@kits/codepush&tag=v1.0.1",
    "@kits/core": "https://github.com/thangvo406/kits.git#workspace=@kits/core&tag=v1.0.1"
  }
}
```

Repo `kits` public — cài qua HTTPS không cần đăng nhập, CI không cần bước nào thêm.

```sh
yarn install
cd ios && pod install
```

Kiểm tra autolinking đã nhận package:

```sh
npx react-native config | grep -A3 '@kits/codepush'
```

### 2. Patch SDK

`react-native-codepush-sdk@1.1.4` cần patch để tăng `readTimeout` khi tải bundle
(mặc định 15s của RNFS quá ngắn cho mạng chậm) — kit truyền `downloadReadTimeoutMs`
(mặc định 300000) qua config. Patch chỉ sửa đúng phần này, không phụ thuộc file
nào của app. Copy [`patches/react-native-codepush-sdk+1.1.4.patch`](patches/react-native-codepush-sdk+1.1.4.patch)
(nằm trong thư mục kit này) vào `patches/` của app và bật `patch-package`:

```json
{ "scripts": { "postinstall": "patch-package" } }
```

### 3. Jest

Kit ship TypeScript gốc — `jest.config.js` phải cho phép transpile:

```js
transformIgnorePatterns: [
  'node_modules/(?!(jest-)?react-native|@react-native|@kits)',
],
```

## Tích hợp native

### Android — `MainApplication.kt`

```kotlin
import com.kits.codepush.CodePushBundle

override val reactNativeHost: ReactNativeHost =
  object : DefaultReactNativeHost(this) {
    // ...

    // Release: bundle OTA nếu có; null → RN dùng bundle trong APK (Debug → Metro).
    override fun getJSBundleFile(): String? =
      CodePushBundle.bundleFile(this@MainApplication)
  }
```

Không cần đăng ký package thủ công — autolinking lo `CodePushKitPackage`. Cần
biết cờ ở native thì gọi `CodePushBundle.isEnabled(context)`.

### iOS — `AppDelegate.swift`

```swift
import kits_codepush

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    bundleURL()
  }

  override func bundleURL() -> URL? {
    guard CodePushBundle.isEnabled else {
      return RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
    }
    return CodePushBundle.bundleURL()
      ?? Bundle.main.url(forResource: "main", withExtension: "jsbundle")
  }
}
```

App dùng Objective-C (`AppDelegate.mm`):

```objc
#import <kits-codepush/CodePushBundle.h>

- (NSURL *)bundleURL
{
  if (!CodePushBundle.isEnabled) {
    return [[RCTBundleURLProvider sharedSettings] jsBundleURLForBundleRoot:@"index"];
  }
  return CodePushBundle.bundleURL
      ?: [[NSBundle mainBundle] URLForResource:@"main" withExtension:@"jsbundle"];
}
```

> Bỏ mọi `#if DEBUG` tự viết quanh việc chọn bundle — `CodePushBundle` đã xử lý.

## Tích hợp JS

Bọc root app bằng `CodePushKitProvider`. Đặt **bên trong** Redux/PersistGate (nếu
storage cần) và **bao ngoài** navigator, để navigator chưa mount cho tới khi gate mở.

```tsx
import type { TCodePushKitConfig, TCodePushKitTexts } from '@kits/codepush';

import { CodePushKitProvider } from '@kits/codepush';
import SplashScreen from 'react-native-splash-screen';

import { AppStorage } from './storage'; // export const AppStorage = createMMKV({ id: '...' })

// Khai báo ở cấp module — KHÔNG tạo trong render, tránh tạo reference mới mỗi lần.
const onUpdateStart = () => {
  SplashScreen.hide();
};

const CONFIG: TCodePushKitConfig = {
  deploymentKeyAndroid: 'xxx',
  deploymentKeyIOS: 'yyy',
  serverUrl: 'https://code-push.example.com', // KHÔNG có dấu / cuối
};

function App() {
  const { t } = useTranslation();

  const texts = useMemo<TCodePushKitTexts>(
    () => ({
      installingTitle: t('code_push.installing_title'),
      updateAvailableDesc: t('code_push.update_available_desc'),
      updateAvailableTitle: t('code_push.update_available_title'),
      updateLater: t('code_push.update_later'),
      updateNow: t('code_push.update_now'),
      updateRequiredDesc: t('code_push.update_required_desc'),
      updatingDescription: t('code_push.updating_description'),
      updatingTitle: t('code_push.updating_title'),
    }),
    [t],
  );

  return (
    <CodePushKitProvider
      config={CONFIG}
      onUpdateStart={onUpdateStart}
      storage={AppStorage}
      updateTexts={texts}
    >
      <RootNavigator />
    </CodePushKitProvider>
  );
}
```

### Props của `CodePushKitProvider`

| Prop | Bắt buộc | Mô tả |
|---|---|---|
| `config` | ✓ | `deploymentKeyAndroid`, `deploymentKeyIOS`, `serverUrl`, `downloadReadTimeoutMs?` |
| `storage` | | Instance MMKV của app (vd `AppStorage`) — kit tự gọi `getString`/`set` để lưu hash bản đã cài. Không truyền → MMKV riêng của kit (id `kits-codepush`) |
| `updateTexts` | | `Partial<TCodePushKitTexts>` — chuỗi hiển thị cho UI mặc định (popup hỏi cập nhật + màn tiến độ); key thiếu lấy từ `DEFAULT_TEXTS` (tiếng Anh) |
| `logger` | | `(tag, message) => void`. Không truyền → ghi file qua `FileManager.appendLog` của `@kits/core` |
| `onUpdateStart` | | Gọi ngay trước khi hiện màn tiến độ lúc launch — thường để ẩn splash native |
| `onUpdateAvailable` | | `(update, confirm) => void` — thay popup mặc định khi phát hiện update giữa phiên |
| `renderProgress` | | `({ phase, progress }) => ReactNode` — thay màn tiến độ mặc định |
| `theme` | | `Partial<TCodePushKitTheme>` — `background`, `primary`, `track`, `text`, `textSecondary`, `statusBarStyle`; key thiếu lấy từ `DEFAULT_THEME` |
| `scale` | | `(size: number) => number`. Không truyền → `ScaleSize` của `@kits/core` |
| `sourceImageUpdate` | | Ảnh nền màn tiến độ, nên trùng splash native (vd `{ uri: 'img_splash_screen' }`) |
| `minDownloadKbps` | | Tốc độ tải tối thiểu (KB/s) còn chấp nhận chờ khi tải bundle lúc launch — dưới mức này thì bỏ cuộc, mở app bằng bundle cũ. Mặc định `20` (`MIN_DOWNLOAD_KBPS`) |
| `debug` | | `{ mockUpdateScreen?, forceReinstall? }` — chỉ dùng khi dev, xem bên dưới |

> **Storage:** app đã từng lưu hash vào MMKV của mình thì nên truyền đúng instance
> đó. Đổi sang MMKV mặc định của kit, máy cũ sẽ không thấy hash cũ và cài lại bản
> hiện tại một lần.
>
> **Timeout tải** = `packageSize / minDownloadKbps` + 30s overhead, tối thiểu 30s
> (xem `getDownloadTimeoutMs`). Chỉ `minDownloadKbps` cấu hình được; overhead và
> mức tối thiểu là hằng nội bộ.

### Ghi đè UI

Dùng dialog sẵn có của app thay popup mặc định:

```tsx
<CodePushKitProvider
  // ...
  onUpdateAvailable={(update, confirm) =>
    AppNavigator.showCodePushAvailable({
      isMandatory: update.isMandatory,
      onConfirm: confirm,
    })
  }
  renderProgress={({ phase, progress }) => (
    <MyUpdateScreen isInstalling={phase === 'installing'} progress={progress} />
  )}
/>
```

Giữ UI mặc định nhưng khớp design của app:

```tsx
<CodePushKitProvider
  // ...
  // scale mặc định là ScaleSize của @kits/core — chỉ truyền khi cần hàm khác
  sourceImageUpdate={{ uri: 'img_splash_screen' }}
  theme={{ background: Colors.white, primary: Colors.green01, text: Colors.gray01 }}
/>
```

### API khác

| Export | Mô tả |
|---|---|
| `isCodePushEnabled()` | `boolean`, đọc đồng bộ từ native (Debug `false`, Release `true`). Không có native (Jest) → `!__DEV__` |
| `useBundleLabel()` | Hook trả nhãn bundle OTA đang chạy (vd `'v3'`), `''` nếu là bundle gốc hoặc Debug. Phải dùng **bên trong** `CodePushKitProvider` (cần context của SDK) |
| `useCodePushGate(options)` | Hook headless nếu muốn tự dựng gate thay `CodePushKitProvider` (vẫn phải bọc `CodePushProvider` của SDK) |
| `UpdateProgressView`, `UpdatePrompt` | UI mặc định, dùng lại được trong `renderProgress` / dialog riêng |
| `DEFAULT_TEXTS`, `DEFAULT_THEME` | Giá trị mặc định để merge |
| `getDownloadTimeoutMs`, `withTimeout`, `STORE_BUNDLE_LABEL` | Utils |

Hiển thị phiên bản ở màn Profile:

```ts
import { useBundleLabel } from '@kits/codepush';

const bundleLabel = useBundleLabel();
const version = bundleLabel ? `${appVersion} (${bundleLabel})` : appVersion;
```

## Luồng hoạt động

1. **Cold start** (Release): gate chặn navigator → `initialize` + `checkForUpdate`
   (timeout 8s). Không có update / lỗi / hết giờ → mở app luôn, **không bao giờ chặn
   app vì OTA**.
2. Có update → ẩn splash (`onUpdateStart`) → màn tiến độ → tải (timeout tính theo
   `packageSize`, tốc độ tối thiểu 20 KB/s) → cài → restart. Code mới chạy từ lần launch này.
3. **Quay lại foreground**: chỉ check, không tự tải. Có update → `onUpdateAvailable`
   (hoặc popup mặc định). Người dùng đồng ý mới tải + restart.
   - Bản thường: hỏi tối đa một lần mỗi phiên.
   - Bản bắt buộc (`isMandatory`): popup không đóng được; tải lỗi thì hỏi lại ngay.

## Phát hành bản OTA

- Bundle OTA chỉ áp dụng cho app có **cùng `appVersion`** (binary version) với lúc
  release — đổi native code thì phải ra bản store mới.
- Build bundle bằng `react-native bundle` cho từng nền tảng, nén zip rồi upload lên
  server với deployment key tương ứng (staging/production):

  ```sh
  npx react-native bundle --platform ios --dev false --entry-file index.js \
    --bundle-output build/ios/main.jsbundle --assets-dest build/ios
  (cd build/ios && zip -r ../ios_release.zip .)
  # upload ios_release.zip lên CodePush server theo API của server
  ```

## Debug options (chỉ dùng khi dev — KHÔNG commit giá trị `true`)

| Option | Tác dụng |
|---|---|
| `mockUpdateScreen` | Chạy màn tiến độ giả 0 → 100% → installing → vào app. Không gọi server. Chạy được cả Debug |
| `forceReinstall` | Chạy pipeline thật kể cả khi đã ở bản mới nhất. Không restart sau khi cài để tránh vòng lặp |

## Cấu trúc thư mục

```
codepush/
├── package.json · kits-codepush.podspec · README.md · patches/
├── android/ · ios/                      # TurboModule + CodePushBundle (chọn bundle lúc launch)
└── src/
    ├── index.ts                         # public API — barrel DUY NHẤT
    ├── native/
    │   ├── NativeCodePushKit.ts         # codegen spec (jsSrcsDir = src/native)
    │   └── CodePushNativeToReact.ts     # cầu nối native → JS (isEnabled)
    ├── constants/index.ts               # timeout, key, mock, DEFAULT_TEXTS, DEFAULT_THEME + adapter mặc định (logger/scale/storage)
    ├── types/index.ts                   # toàn bộ type public
    ├── utils/index.ts                   # withTimeout, getDownloadTimeoutMs, STORE_BUNDLE_LABEL, errorToMessage
    ├── hooks/
    │   ├── useCodePushGate.ts
    │   └── useBundleLabel.ts
    └── components/
        ├── index.ts                     # barrel — ngoài components chỉ import từ đây
        ├── CodePushKitProvider.tsx      # public: bọc SDK Provider
        ├── CodePushKitGate.tsx          # nội bộ: phase → render
        ├── UpdateProgressView/          # index.tsx · IndeterminateBar.tsx · styles.ts
        └── UpdatePrompt/                # index.tsx · styles.ts
```

Quy ước:
- App chỉ import từ `@kits/codepush` (`src/index.ts`). Trong kit, import thẳng file
  bằng đường dẫn tương đối — không đi qua barrel, không dùng alias của app.
- Ngoài thư mục `components/` chỉ import component từ `components/index.ts`; file
  bên trong `components/` import thẳng lẫn nhau (tránh vòng import qua barrel).
- Phụ thuộc một chiều: `components → hooks → native / utils / constants → types`.
- Chỉ `native/CodePushNativeToReact.ts` đọc TurboModule; phần còn lại gọi qua nó.
- Codegen chỉ quét `src/native` — file spec phải tên `Native*.ts` và nằm ở đây.
- Test đặt cạnh file: `utils/index.test.ts`, `hooks/useCodePushGate.test.ts`.

## Quy tắc cho kit

Xem README gốc của repo `kits` (peer dependencies, không import code app, phát
triển song song với app, quy ước tag).

## Troubleshooting

| Triệu chứng | Nguyên nhân / cách xử lý |
|---|---|
| `isCodePushEnabled()` là `true` ở iOS Debug | Pod không nhận macro `DEBUG`. Kiểm tra `GCC_PREPROCESSOR_DEFINITIONS` của cấu hình Debug có `DEBUG=1` |
| JS báo không tìm thấy native module `CodePushKit` | Chưa `pod install` / chưa rebuild native sau khi thêm package. Kiểm `npx react-native config` |
| App cài lại cùng một bản và restart liên tục | `storage` không bền vững (in-memory) hoặc `set` lỗi. Dùng MMKV hoặc storage đồng bộ tương đương. Kit lưu hash ở key `CODE_PUSH_LAST_RESTART_HASH_KEY` |
| Swift báo `No such module 'kits_codepush'` | Chưa `pod install` lại sau khi thêm package. Hoặc import qua bridging header: `#import <kits-codepush/CodePushBundle.h>` rồi bỏ dòng `import kits_codepush` |
| Tải update luôn timeout | Thiếu patch `readTimeout` của SDK, hoặc mạng thực tế chậm hơn `minDownloadKbps` (mặc định 20 KB/s) — hạ prop này xuống |
| Release vẫn chạy bundle cũ sau khi cài | Chưa gọi `CodePushBundle` ở `AppDelegate`/`MainApplication` — native không trỏ tới bundle OTA |
| Màn hình trắng lúc mở app | Splash bị ẩn trước khi gate mở. Chỉ ẩn splash trong `onUpdateStart` hoặc ở màn đầu tiên sau gate |
