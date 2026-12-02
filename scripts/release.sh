#!/usr/bin/env bash
#
# Phát hành một bản kits: nâng version mọi workspace theo tag → commit → tag →
# push. App cài kit theo tag (#workspace=@kits/<ten>&tag=vX.Y.Z) nên tag là thứ
# app thật sự dùng; version trong package.json chỉ để khớp (podspec đọc nó).
#
# Dùng:
#   yarn release "<commit message>" <tag> [--yes] [--no-push]
#   vd: yarn release "feat(codepush): add minDownloadKbps prop" v1.1.0
#
#   "<commit message>"  message của commit + annotated tag (bọc trong nháy)
#   <tag>               dạng vX.Y.Z, chưa tồn tại ở local/origin; X.Y.Z thành
#                       "version" của mọi kit
#   --yes, -y           bỏ bước hỏi xác nhận
#   --no-push           chỉ commit + tag ở local, không push
#   --help, -h          in hướng dẫn
#
#   Chi tiết + cách chọn số tag: README.md → "Phát hành phiên bản".

set -euo pipefail

usage() {
  sed -n '7,19p' "$0" | sed 's/^# \{0,1\}//'
}

die() {
  echo "✖ $*" >&2
  exit 1
}

info() {
  echo "→ $*"
}

# ── Tham số ──────────────────────────────────────────────────────────────────

[[ $# -ge 2 ]] || { usage; exit 1; }

MESSAGE="$1"
TAG="$2"
shift 2

ASSUME_YES=false
PUSH=true
for arg in "$@"; do
  case "$arg" in
    -y | --yes) ASSUME_YES=true ;;
    --no-push) PUSH=false ;;
    -h | --help) usage; exit 0 ;;
    *) die "Tham số không hợp lệ: $arg" ;;
  esac
done

[[ -n "${MESSAGE// /}" ]] || die "Commit message không được rỗng"
[[ "$TAG" =~ ^v([0-9]+)\.([0-9]+)\.([0-9]+)$ ]] ||
  die "Tag phải có dạng vX.Y.Z (vd v1.1.0), nhận được: '$TAG'"
VERSION="${TAG#v}"

# ── Kiểm tra repo ────────────────────────────────────────────────────────────

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

command -v node >/dev/null || die "Cần node để cập nhật package.json"
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || die "$ROOT không phải git repo"

BRANCH="$(git rev-parse --abbrev-ref HEAD)"
[[ "$BRANCH" == "main" ]] || die "Phải phát hành từ nhánh main (đang ở '$BRANCH')"

git rev-parse -q --verify "refs/tags/$TAG" >/dev/null &&
  die "Tag $TAG đã tồn tại ở local — chọn tag khác (tag đã phát hành thì không dời)"

if $PUSH; then
  info "Kiểm tra origin…"
  git fetch --quiet origin main
  git ls-remote --exit-code --tags origin "refs/tags/$TAG" >/dev/null 2>&1 &&
    die "Tag $TAG đã có trên origin"
  BEHIND="$(git rev-list --count HEAD..origin/main)"
  [[ "$BEHIND" == "0" ]] ||
    die "main local đang thiếu $BEHIND commit của origin/main — pull/rebase trước"
fi

# ── Nâng version mọi workspace ───────────────────────────────────────────────

WORKSPACES="$(node -p "require('./package.json').workspaces.join('\n')")"
[[ -n "$WORKSPACES" ]] || die "Không đọc được workspaces trong package.json"

# Chỉ thay giá trị "version" đầu tiên, giữ nguyên định dạng/thụt lề của file.
bump_version() {
  node -e '
    const fs = require("fs");
    const [file, version] = process.argv.slice(1);
    const source = fs.readFileSync(file, "utf8");
    const pattern = /("version"\s*:\s*")[^"]*(")/;
    if (!pattern.test(source)) {
      console.error(`Không thấy "version" trong ${file}`);
      process.exit(1);
    }
    fs.writeFileSync(file, source.replace(pattern, `$1${version}$2`));
  ' "$1" "$2"
}

for workspace in $WORKSPACES; do
  bump_version "$workspace/package.json" "$VERSION"
  info "$workspace → $VERSION"
done

# ── Xác nhận ─────────────────────────────────────────────────────────────────

git add -A
echo
echo "Sẽ commit trên '$BRANCH':"
git status --short
echo
echo "  message : $MESSAGE"
echo "  tag     : $TAG"
echo "  push    : $PUSH"
echo

if ! $ASSUME_YES; then
  read -r -p "Tiếp tục? [y/N] " answer
  [[ "$answer" =~ ^[Yy]$ ]] || { git reset --quiet; die "Đã huỷ (đã bỏ stage, thay đổi vẫn còn trong working tree)"; }
fi

# ── Commit + tag + push ──────────────────────────────────────────────────────

if git diff --cached --quiet; then
  info "Không có thay đổi để commit — gắn tag vào HEAD hiện tại"
else
  git commit --quiet -m "$MESSAGE"
  info "Commit $(git rev-parse --short HEAD)"
fi

git tag -a "$TAG" -m "$MESSAGE"
info "Tag $TAG → $(git rev-parse --short "$TAG^{commit}")"

if $PUSH; then
  git push --quiet origin "$BRANCH"
  git push --quiet origin "$TAG"
  info "Đã push $BRANCH + $TAG lên origin"
else
  info "Bỏ qua push — khi sẵn sàng: git push origin $BRANCH && git push origin $TAG"
fi

# ── Hướng dẫn cho app ────────────────────────────────────────────────────────

REPO_URL="$(git remote get-url origin 2>/dev/null | sed -E 's#^git@github.com:#https://github.com/#; s#//[^@/]+@#//#')"
echo
echo "Cập nhật app (package.json), mọi @kits/* cùng một tag:"
for workspace in $WORKSPACES; do
  name="$(node -p "require('./$workspace/package.json').name")"
  echo "  \"$name\": \"$REPO_URL#workspace=$name&tag=$TAG\","
done
echo "rồi: yarn install (+ cd ios && pod install nếu kit có native thay đổi)"
