# @kits/core

Kit không phụ thuộc thiết bị: `ScaleSize` (kích thước responsive) và các utils
dùng chung (`DeviceUtils`, `FileManager`, `ValidateUtils`, `CommonUtils`,
`NumberUtils`).

## Cài đặt

Không publish npm — cài thẳng từ repo git `kits` (Yarn workspace), ghim theo tag:

```json
{
  "dependencies": {
    "@kits/core": "https://github.com/thangvo406/kits.git#workspace=@kits/core&tag=v1.0.1"
  }
}
```

```sh
yarn install
```

Cần Yarn 3+ (`nodeLinker: node-modules`). Repo public — cài qua HTTPS không cần
đăng nhập.
Phát triển kit song song với app: xem README gốc của repo `kits`.

Peer dependencies app phải có: `react-native`, `react-native-device-info`,
`react-native-fs`, `dayjs`, `lodash`.

Jest — cho phép transpile TS trong package (`jest.config.js`):

```js
transformIgnorePatterns: ['node_modules/(?!(jest-)?react-native|@react-native|@kits)'],
```

## Cấu hình

Gọi **một lần ở cấp module của `App.tsx`, trước mọi lần dùng `FileManager` /
`NumberUtils.formatNumber`**. Kit không import code riêng của app (i18next, tên
app...), app truyền vào qua đây:

```ts
import { configureCore } from '@kits/core';

configureCore({
  appFolder: 'my_app', // thư mục trong DocumentDirectory chứa log_app.txt
  getLocale: () => i18next.language, // locale cho formatNumber, mặc định ko-KR
});
```

## Dùng

```ts
import { ScaleSize } from '@kits/core';
import { DeviceUtils } from '@kits/core/utils';
import { FileManager } from '@kits/core/utils/FileManager';

const styles = StyleSheet.create({
  title: { fontSize: ScaleSize(16), padding: ScaleSize(12, 16) }, // (phone, iPad)
});
```

Package không khai báo `exports`, nên import sâu (`@kits/core/utils/...`) chạy
bình thường.

## Quy tắc cho kit

Xem README gốc của repo `kits` (peer dependencies, không import code app, phát
triển song song với app, quy ước tag).
