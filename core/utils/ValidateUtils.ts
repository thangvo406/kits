import isEmpty from "lodash/isEmpty";

const getImageSource = (source: any, defaultSource?: any) => {
   if (source && typeof source === "string" && source.startsWith("http")) {
      return { uri: source };
   }
   if (
      source &&
      (typeof source === "number" ||
         (typeof source === "object" &&
            typeof source?.uri === "string" &&
            source?.uri?.startsWith("http")))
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
   const imageExtensions = ["jpg", "jpeg", "png", "gif", "bmp", "webp"];
   const extension = url?.split(".").pop()?.toLowerCase() || "";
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
      return "";
   }

   try {
      // Handle file:// URIs
      if (uri.startsWith("file://")) {
         const path = uri.replace("file://", "");
         const fileName = path.split("/").pop();
         return fileName || "";
      }

      // Handle content:// URIs
      if (uri.startsWith("content://")) {
         const path = uri.replace("content://", "");
         const fileName = path.split("/").pop();
         return fileName || "";
      }

      // Handle http/https URIs
      if (uri.startsWith("http://") || uri.startsWith("https://")) {
         const path = uri.replace("http://", "").replace("https://", "");
         const fileName = path.split("/").pop();
         return fileName || "";
      }

      // Handle other URI schemes or plain paths
      const fileName = uri.split("/").pop();
      return fileName || "";
   } catch {
      return "";
   }
}

const MAX_UPLOAD_FILE_BYTES = 100 * 1024 * 1024; // 100MB

const ALLOWED_UPLOAD_EXTENSIONS = new Set([
   "doc",
   "docx",
   "jpeg",
   "jpg",
   "mp3",
   "mp4",
   "pdf",
   "png",
   "ppt",
   "pptx",
   "rar",
   "xls",
   "xlsx",
   "zip",
]);

type UploadFile = {
   readonly name?: string;
   readonly size?: number;
   readonly uri?: string;
};

type FileValidationError = {
   readonly type: "extension" | "limit";
};

const bytesToSize = (bytes: number) => {
   const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
   if (bytes == 0) {
      return "n/a";
   }
   const i = Number.parseInt(
      Math.floor(Math.log(bytes) / Math.log(1e6)).toString(),
      10,
   );
   // if (i == 0) {
   //    return bytes + ' ' + sizes[i];
   // }
   return {
      value: (bytes / Math.pow(1e6, i)).toFixed(1),
      unit: sizes[i],
   };
};

const getExtensionFile = (link: string) => {
   const s = link?.split("/");
   const lastPart = s?.at(-1);
   if (!lastPart) {
      return "";
   }

   const files = lastPart.split(".");
   if (files.length > 1) {
      return files?.at(-1) || "";
   }
   return "";
};

const isAllowedExtension = (path?: string) =>
   ALLOWED_UPLOAD_EXTENSIONS.has(getExtensionFile(path ?? "").toLowerCase());

const checkValidFile = (data: any): FileValidationError | null => {
   const size = bytesToSize(data?.size);
   let isLimitSize = true;
   if (size != "n/a" && typeof size == "object" && "unit" in size) {
      isLimitSize =
         size.unit == "MB"
            ? Number.parseFloat(size.value) >= MAX_UPLOAD_FILE_BYTES
            : false;
   }
   if (isLimitSize) {
      return {
         type: "limit",
      };
   }
   if (!isAllowedExtension(data?.name) && !isAllowedExtension(data?.uri)) {
      return { type: "extension" };
   }
   return null;
};

/**
 * Converts Vietnamese text with diacritics to non-diacritic form and replaces spaces with underscores
 * @param str - The Vietnamese string to convert
 * @returns string - The converted string without diacritics and spaces replaced with underscores
 * @example
 * convertToSlug('Xin chào Việt Nam') // returns 'Xin_chao_Viet_Nam'
 * convertToSlug('Tiếng Việt') // returns 'Tieng_Viet'
 * convertToSlug('TIẾNG VIỆT') // returns 'TIENG_VIET'
 */
export function removeVietnamese(str: string, isRemoveSpace = true): string {
   if (!str) {
      return "";
   }

   // First remove the diacritics
   str = str.replaceAll(/[àáâãăạảấầẩẫậắằẳẵặ]/g, "a");
   str = str.replaceAll(/[èéêẹẻẽếềểễệ]/g, "e");
   str = str.replaceAll(/[ìíĩỉị]/g, "i");
   str = str.replaceAll(/[òóôõơọỏốồổỗộớờởỡợ]/g, "o");
   str = str.replaceAll(/[ùúũưụủứừửữự]/g, "u");
   str = str.replaceAll(/[ýỳỵỷỹ]/g, "y");
   str = str.replaceAll("đ", "d");
   str = str.replaceAll(/[ÀÁÂÃĂẠẢẤẦẨẪẬẮẰẲẴẶ]/g, "A");
   str = str.replaceAll(/[ÈÉÊẸẺẼẾỀỂỄỆ]/g, "E");
   str = str.replaceAll(/[ÌÍĨỈỊ]/g, "I");
   str = str.replaceAll(/[ÒÓÔÕƠỌỎỐỒỔỖỘỚỜỞỠỢ]/g, "O");
   str = str.replaceAll(/[ÙÚŨƯỤỦỨỪỬỮỰ]/g, "U");
   str = str.replaceAll(/[ÝỲỴỶỸ]/g, "Y");
   str = str.replaceAll("Đ", "D");

   if (isRemoveSpace) {
      // Then replace spaces with underscores and remove any other special characters
      str = str
         .replaceAll(/\s+/g, "_") // Replace spaces with _
         .replaceAll(/[^\w-]+/g, "") // Remove all non-word chars (fixed escape)
         .replaceAll(/--+/g, "_") // Replace multiple - with single _
         .replace(/^-+/, "") // Trim - from start of text
         .replace(/-+$/, ""); // Trim - from end of text
   }
   return str;
}

export const ValidateUtils = {
   getImageSource,
   mergeStyle,
   isEmail,
   removeVietnamese,
   getFileName,
   checkValidFile,
   getExtensionFile,
   isNumber,
   isImageUrl,
   isPhoneNumber,
};
