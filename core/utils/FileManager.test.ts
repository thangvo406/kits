import fs from 'react-native-fs';
import { configureCore } from './config';
import { FileManager } from './FileManager';

jest.mock('react-native-fs', () => ({
  appendFile: jest.fn(() => Promise.resolve()),
  DocumentDirectoryPath: '/docs',
  exists: jest.fn(() => Promise.resolve(true)),
  mkdir: jest.fn(() => Promise.resolve()),
  stat: jest.fn(() => Promise.resolve({ size: 10 })),
  unlink: jest.fn(() => Promise.resolve()),
  writeFile: jest.fn(() => Promise.resolve()),
}));

const mockedFs = jest.mocked(fs);

const WRITES = 1000;

describe('FileManager', () => {
  beforeAll(() => {
    configureCore({ appFolder: 'test_app' });
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('resolves paths from the configured app folder', () => {
    expect(FileManager.pathFileLog).toBe('/docs/test_app/log_app.txt');
  });

  it('writes logs in call order and creates the folder only once', async () => {
    let last: Promise<void> = Promise.resolve();
    for (let index = 0; index < WRITES; index += 1) {
      last = FileManager.appendLog('T', `msg-${index}`);
    }
    await last;

    const written = mockedFs.appendFile.mock.calls.map(([, message]) =>
      String(message).split('  ').at(-1),
    );
    expect(written).toHaveLength(WRITES);
    expect(written[0]).toBe('msg-0');
    expect(written.at(-1)).toBe(`msg-${WRITES - 1}`);
    expect(mockedFs.mkdir).toHaveBeenCalledTimes(1);
    expect(mockedFs.mkdir).toHaveBeenCalledWith('/docs/test_app/', {
      NSURLIsExcludedFromBackupKey: true,
    });
    // Kích thước chỉ được kiểm tra định kỳ, không phải mỗi lần ghi.
    expect(mockedFs.stat.mock.calls.length).toBeLessThanOrEqual(WRITES / 50);
  });

  it('rewrites the log from scratch once it exceeds the size limit', async () => {
    mockedFs.stat.mockResolvedValue({ size: 600 * 1024 } as never);
    let last: Promise<void> = Promise.resolve();
    for (let index = 0; index < 50; index += 1) {
      last = FileManager.appendLog('T', `big-${index}`);
    }
    await last;
    expect(mockedFs.writeFile).toHaveBeenCalledTimes(1);
  });

  it('never rejects when the native write fails', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    mockedFs.appendFile.mockRejectedValueOnce(new Error('ENOENT'));
    await expect(FileManager.appendLog('T', 'x')).resolves.toBeUndefined();
    warn.mockRestore();
  });
});
