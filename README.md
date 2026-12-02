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
yarn release "<commit message>" <tag> [--yes] [--no-push]
# vd: yarn release "feat(codepush): add minDownloadKbps prop" v1.1.0
```

Chạy ở thư mục gốc repo `kits`, trên nhánh `main`.

### Tham số

| Tham số | Bắt buộc | Vị trí | Ý nghĩa |
|---|---|---|---|
| `"<commit message>"` | ✓ | thứ 1 | Message của commit phát hành, đồng thời là message của annotated tag. **Bọc trong dấu nháy** nếu có khoảng trắng. Không được rỗng. Nên theo Conventional Commits: `feat(codepush): …`, `fix(core): …`, `refactor: …`. |
| `<tag>` | ✓ | thứ 2 | Tag phát hành, dạng **`vX.Y.Z`** (có chữ `v`, đủ 3 số — vd `v1.1.0`). Phần `X.Y.Z` được ghi vào `"version"` của mọi kit. Tag phải **chưa tồn tại** ở local và trên `origin`. Đây là giá trị app dùng trong `…&tag=vX.Y.Z`. |
| `--yes` / `-y` | | sau tag | Bỏ bước hỏi `Tiếp tục? [y/N]` — dùng khi chạy trong CI hoặc đã chắc chắn. |
| `--no-push` | | sau tag | Chỉ commit + tạo tag ở **local**, không push. Dùng để xem lại trước; khi sẵn sàng: `git push origin main && git push origin <tag>`. Muốn làm lại thì xoá tag local (`git tag -d <tag>`) — commit vẫn giữ. |
| `--help` / `-h` | | sau tag | In hướng dẫn rồi thoát. Chạy `yarn release` không tham số cũng in hướng dẫn. |

Hai tham số đầu theo đúng **thứ tự** (message trước, tag sau); các cờ đặt sau tag,
thứ tự tuỳ ý và kết hợp được (`--no-push --yes`).

Chọn số tag theo semver:

| Thay đổi | Tăng | Ví dụ từ `v1.1.0` |
|---|---|---|
| Đổi tên/xoá export, đổi props theo kiểu app phải sửa code, đổi native | major | `v2.0.0` |
| Thêm prop/API mới, app cũ vẫn chạy nguyên | minor | `v1.2.0` |
| Sửa lỗi, tài liệu, refactor nội bộ | patch | `v1.1.1` |

Ví dụ:

```sh
# phát hành bình thường (có hỏi xác nhận, có push)
yarn release "feat(codepush): add minDownloadKbps prop" v1.1.0

# chỉ làm ở local để kiểm tra trước
yarn release "fix(core): handle empty locale" v1.1.1 --no-push

# CI / không hỏi
yarn release "chore: bump deps" v1.1.2 --yes
```

Script dừng (chưa đổi gì) khi: thiếu tham số, tag sai dạng, không ở `main`, tag đã
có ở local hoặc `origin`, hay `main` local đang thiếu commit của `origin/main`.

### Các bước script chạy

`scripts/release.sh` lần lượt:

1. Kiểm tra: tag dạng `vX.Y.Z`, đang ở nhánh `main`, tag chưa có ở local/origin,
   `main` local không thiếu commit của `origin/main`.
2. Nâng `"version"` của mọi workspace (đọc từ `workspaces`) thành `X.Y.Z` — giữ
   nguyên định dạng file.
3. `git add -A`, in danh sách thay đổi, hỏi xác nhận (`--yes` để bỏ qua; huỷ thì
   bỏ stage, thay đổi vẫn còn).
4. Commit với message đã nhập, tạo annotated tag, push `main` + tag
   (`--no-push` để chỉ làm ở local).
5. In sẵn các dòng `@kits/*` để dán vào `package.json` của app.

Tag đã phát hành **không dời** — app và `yarn.lock` đã ghim theo nó; sửa thì ra
tag mới.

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
