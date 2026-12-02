# kits

Các kit React Native dùng chung giữa các app. Không publish npm — app cài thẳng
từ repo này qua **Yarn workspaces + git**, ghim theo tag.

| Kit | Mô tả |
|---|---|
| [`@kits/core`](core/README.md) | `ScaleSize` + utils (`DeviceUtils`, `FileManager`, `ValidateUtils`, `CommonUtils`, `NumberUtils`) |
| [`@kits/codepush`](codepush/README.md) | CodePush OTA: native chọn bundle + JS gate + UI mặc định (bọc `react-native-codepush-sdk`) |

## Cài vào app

Yêu cầu: Yarn 3+ với `nodeLinker: node-modules`. Repo public nên cài qua HTTPS
không cần đăng nhập, SSH key hay token — kể cả trên CI.

```json
{
  "dependencies": {
    "@kits/codepush": "https://github.com/thangvo406/kits.git#workspace=@kits/codepush&tag=v1.0.1",
    "@kits/core": "https://github.com/thangvo406/kits.git#workspace=@kits/core&tag=v1.0.1"
  }
}
```

```sh
yarn install
cd ios && pod install   # khi dùng kit có native (codepush)
```

- Các kit trong cùng app luôn ghim **cùng một tag**.
- `yarn.lock` ghi commit hash — commit lockfile để mọi máy cài đúng một bản.
- Kit ship TypeScript gốc: Metro tự transpile; Jest cần thêm `@kits` vào
  `transformIgnorePatterns`.
- Nâng version: đổi `tag=vX.Y.Z` ở cả các dòng `@kits/*` → `yarn install`.
- Dùng URL `https://`, **không** dùng `git+ssh://`: SSH đòi key đăng ký trên GitHub
  kể cả với repo public. Không bao giờ nhét token vào URL — nó sẽ vào `yarn.lock`.

## Phát triển kit song song với app

Cần sửa kit và thử ngay trong app: clone repo này cạnh app, tạm trỏ dependency của
app sang bản local:

```json
"@kits/codepush": "portal:../kits/codepush",
"@kits/core": "portal:../kits/core"
```

```sh
yarn install   # portal là symlink — sửa code trong kit thấy ngay
```

Repo `kits` nằm **ngoài** thư mục app và không có `node_modules`, nên các công cụ
đi theo symlink sang `../kits` sẽ không tìm thấy `react` / `react-native`. Tạm
thêm (không commit):

- **Metro** (`metro.config.js` của app) — theo dõi thư mục kits và resolve
  dependency từ `node_modules` của app:

  ```js
  const path = require('path');
  // ...
  config.watchFolders = [path.resolve(__dirname, '../kits')];
  config.resolver.nodeModulesPaths = [path.resolve(__dirname, 'node_modules')];
  ```

- **TypeScript**: chạy `tsc --noEmit --preserveSymlinks` (hoặc tạm thêm
  `"preserveSymlinks": true` vào `tsconfig.json`).

Xong thì commit + tag bản mới ở repo `kits`, trả dependency của app về URL git với
tag mới, gỡ cấu hình tạm ở trên. **Không commit `portal:` vào app.**

## Phát hành phiên bản

```sh
# cập nhật "version" trong core/package.json và codepush/package.json (cùng số)
git commit -am "release: v1.1.0"
git tag v1.1.0
git push && git push --tags
```

Semver: đổi API/props hoặc native → tăng major/minor; sửa lỗi → patch. Đổi native
(Kotlin/ObjC, podspec, codegen spec) thì app phải `pod install` + rebuild, không
đẩy qua OTA được.

## Quy tắc cho kit

1. Chỉ khai báo `peerDependencies` — không `dependencies` (tránh `react` /
   `react-native` bị cài hai bản).
2. Không import code của app; mọi phụ thuộc app truyền vào qua props/adapter/config.
3. Kit cần kit khác thì khai báo peer dependency (`"@kits/core": "*"`), không import
   đường dẫn tương đối `../core`.
4. Giữ `"private": true` ở mọi `package.json` — chặn lỡ tay `npm publish`; cài từ
   git không cần bỏ cờ này.
5. Không có `devDependencies` ở repo này: Yarn cài workspace từ git sẽ chạy install
   trong bản clone, repo càng nhẹ cài càng nhanh. Typecheck/lint chạy ở app dùng kit.
