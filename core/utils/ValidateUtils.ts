import isEmpty from 'lodash/isEmpty';

const getImageSource = (source: any, defaultSource?: any) => {
  if (source && typeof source === 'string' && source.startsWith('http')) {
    return { uri: source };
  }
  if (
    source &&
    (typeof source === 'number' ||
      (typeof source === 'object' &&
        typeof source?.uri === 'string' &&
        source?.uri?.startsWith('http')))
  ) {
    return source;
  }
  if (defaultSource) {
    return defaultSource;
  }
  return null;
};

const mergeStyle = (style: any) => {
  if (isEmpty(style)) {
    return {};
  }
  if (!Array.isArray(style)) {
    return style;
  }
  const merged = {};
  for (const item of style) {
    Object.assign(merged, item);
  }
  return merged;
};
const isPhoneNumber = (value: string) => {
  const PHONE_REGEX = /^01\d-?\d{3,4}-?\d{4}$/;
  return PHONE_REGEX.test(value);
};
const isNumber = (text: string) => {
  const reg = new RegExp(String.raw`^\d+$`);
  return reg.test(text);
};

const isImageUrl = (url: string) => {
  const imageExtensions = ['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'];
  const extension = url?.split('.').pop()?.toLowerCase() || '';
  return imageExtensions.includes(extension);
};

export const isEmail = (value: string) => {
  if (!value) {
    return false;
  }
  const emailRegex =
    /^(([^\s"(),.:;<>@[\]]+(\.[^\s"(),.:;<>@[\]]+)*)|(".+"))@(([^\s"(),.:;<>@[\]]+\.)+[^\s"(),.:;<>@[\]]{2,})$/i;
  return emailRegex.test(value);
};

function getFileName(uri: string): string {
  if (!uri?.trim()) {
    return '';
  }

  try {
    // Handle file:// URIs
    if (uri.startsWith('file://')) {
      const path = uri.replace('file://', '');
      const fileName = path.split('/').pop();
      return fileName || '';
    }

    // Handle content:// URIs
    if (uri.startsWith('content://')) {
      const path = uri.replace('content://', '');
      const fileName = path.split('/').pop();
      return fileName || '';
    }

    // Handle http/https URIs
    if (uri.startsWith('http://') || uri.startsWith('https://')) {
      const path = uri.replace('http://', '').replace('https://', '');
      const fileName = path.split('/').pop();
      return fileName || '';
    }

    // Handle other URI schemes or plain paths
    const fileName = uri.split('/').pop();
    return fileName || '';
  } catch {
    return '';
  }
}

const MAX_UPLOAD_FILE_BYTES = 100 * 1024 * 1024; // 100MB

const ALLOWED_UPLOAD_EXTENSIONS = new Set([
  'doc',
  'docx',
  'jpeg',
  'jpg',
  'mp3',
  'mp4',
  'pdf',
  'png',
  'ppt',
  'pptx',
  'rar',
  'xls',
  'xlsx',
  'zip',
]);

type UploadFile = {
  readonly name?: string;
  readonly size?: number;
  readonly uri?: string;
};

type FileValidationError = {
  readonly type: 'extension' | 'limit';
};

const getExtensionFile = (link: string) => {
  const s = link?.split('/');
  const lastPart = s?.at(-1);
  if (!lastPart) {
    return '';
  }

  const files = lastPart.split('.');
  if (files.length > 1) {
    return files?.at(-1) || '';
  }
  return '';
};

const isAllowedExtension = (path?: string) =>
  ALLOWED_UPLOAD_EXTENSIONS.has(getExtensionFile(path ?? '').toLowerCase());

/**
 * Kiểm tra file đính kèm trước khi upload. Trả null nếu hợp lệ.
 * - `limit`: file rỗng hoặc lớn hơn 100MB. Không có `size` (picker không trả)
 *   thì không chặn theo dung lượng.
 * - `extension`: đuôi file không thuộc danh sách cho phép. Xét cả `name` lẫn
 *   `uri` vì iOS image picker trả `filename` gốc (.HEIC) trong khi file thật
 *   ở `uri` đã được chuyển sang .jpg.
 */
const checkValidFile = (
  data: UploadFile | undefined,
): FileValidationError | null => {
  const size = data?.size;
  if (typeof size === 'number' && (size <= 0 || size > MAX_UPLOAD_FILE_BYTES)) {
    return { type: 'limit' };
  }
  if (!isAllowedExtension(data?.name) && !isAllowedExtension(data?.uri)) {
    return { type: 'extension' };
  }
  return null;
};

export const ValidateUtils = {
  getImageSource,
  mergeStyle,
  isEmail,
  getFileName,
  checkValidFile,
  getExtensionFile,
  isNumber,
  isImageUrl,
  isPhoneNumber,
};
