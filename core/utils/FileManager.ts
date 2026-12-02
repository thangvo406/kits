import dayjs from 'dayjs';
import fs from 'react-native-fs';
import { getCoreConfig } from './config';

const LOG_FILE_NAME = 'log_app.txt';

// Vượt ngưỡng này thì ghi lại file log từ đầu thay vì để nó phình mãi.
const MAX_LOG_BYTES = 512 * 1024;

// Kiểm tra kích thước sau mỗi N lần ghi, không stat ở mọi lần ghi (bớt gọi native).
const SIZE_CHECK_INTERVAL = 50;

// Tính lại mỗi lần gọi: appFolder đến từ configureCore(), có thể được set sau
// khi module này đã được import.
const getRootPath = () =>
  `${fs.DocumentDirectoryPath}/${getCoreConfig().appFolder}/`;

const getPathFile = (path: string) => {
  return getRootPath() + path;
};

const getLogPath = () => getPathFile(LOG_FILE_NAME);

// Thư mục đã chắc chắn tồn tại trong phiên này → khỏi mkdir lại mỗi lần ghi.
let folderReady = false;
let writesSinceSizeCheck = SIZE_CHECK_INTERVAL;

const checkExistPath = (path: string) => {
  if (!path) {
    return Promise.resolve(false);
  }
  return fs.exists(path);
};

const clearFolderCache = () => {
  folderReady = false;
  fs.unlink(getRootPath())
    .then(() => {
      console.warn('clear folder cache success');
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      console.warn('clear folder cache failed: ' + message);
    });
};

const copyFile = async (sourcePath: string, destinationPath: string) => {
  return new Promise((resolve, reject) => {
    fs.copyFile(sourcePath, destinationPath)
      .then(() => resolve({}))
      .catch((error: unknown) =>
        reject(
          error instanceof Error
            ? error
            : new Error(`copyFile failed: ${sourcePath}`),
        ),
      );
  });
};

// `mkdir` map sang createDirectoryAtPath:withIntermediateDirectories:YES — tự
// tạo thư mục cha và không lỗi khi thư mục đã có, nên gọi lại an toàn. Loại thư
// mục khỏi iCloud backup (chỉ là log/cache).
const ensureFolderApp = async () => {
  if (folderReady) {
    return;
  }
  await fs.mkdir(getRootPath(), { NSURLIsExcludedFromBackupKey: true });
  folderReady = true;
};

// Luôn resolve: không tạo được file log thì app vẫn phải chạy bình thường.
const checkExistAndCreateLog = async () => {
  try {
    await ensureFolderApp();
    const logPath = getLogPath();
    if (!(await fs.exists(logPath))) {
      await fs.writeFile(logPath, 'create file', 'utf8');
    }
  } catch (error) {
    console.warn('checkExistAndCreateLog failed', error);
  }
  return {};
};

const isLogOverSizeLimit = async (logPath: string) => {
  writesSinceSizeCheck += 1;
  if (writesSinceSizeCheck < SIZE_CHECK_INTERVAL) {
    return false;
  }
  writesSinceSizeCheck = 0;
  if (!(await fs.exists(logPath))) {
    return false;
  }
  const { size } = await fs.stat(logPath);
  return size > MAX_LOG_BYTES;
};

const writeLog = async (message: string) => {
  try {
    // appendFile fallback sang NSFileManager createFileAtPath — KHÔNG tự tạo
    // thư mục cha, thiếu thư mục là reject ENOENT.
    await ensureFolderApp();
    const logPath = getLogPath();
    if (await isLogOverSizeLimit(logPath)) {
      await fs.writeFile(logPath, message, 'utf8');
      return;
    }
    await fs.appendFile(logPath, message, 'utf8');
  } catch (error) {
    // Thư mục có thể bị xoá từ bên ngoài → lần sau thử mkdir lại.
    folderReady = false;
    // Logger không bao giờ được làm hỏng nơi gọi nó.
    console.warn('appendLog failed', error);
  }
};

// Nhiều appendLog gọi gần như cùng lúc có thể đua nhau ghi file — lần ghi sau
// đè mất lần ghi trước. Xếp hàng qua một promise chain để luôn ghi tuần tự.
let writeQueue: Promise<void> = Promise.resolve();

const appendLog = (type: string, content: string) => {
  const now = dayjs().toString();
  const message = `\n${now}  ${type}  ${content}`;
  writeQueue = writeQueue.then(() => writeLog(message));
  return writeQueue;
};

const readFile = (filePath: string) => {
  return new Promise((resolve, reject) => {
    fs.readFile(filePath, 'utf8').then(resolve).catch(reject);
  });
};

export const FileManager = {
  checkExistPath,
  checkExistAndCreateLog,
  appendLog,
  get pathFileLog() {
    return getLogPath();
  },
  copyFile,
  getPathFile,
  readFile,
  clearFolderCache,
};
