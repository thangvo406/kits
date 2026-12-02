import { ValidateUtils } from './ValidateUtils';

const { checkValidFile, getExtensionFile } = ValidateUtils;

const MB = 1024 * 1024;

describe('ValidateUtils.getExtensionFile', () => {
  it('returns the extension of the last path segment', () => {
    expect(getExtensionFile('file:///tmp/a.b/report.PDF')).toBe('PDF');
    expect(getExtensionFile('photo.jpg')).toBe('jpg');
  });

  it('returns empty string when there is no extension', () => {
    expect(getExtensionFile('content://media/123')).toBe('');
    expect(getExtensionFile('')).toBe('');
  });
});

// Hành vi giữ nguyên như branch dev: bytesToSize chia theo cơ số 1e6, nên
// ngưỡng chặn thực tế là ~100.000.000 byte. Không kiểm tra extension.
describe('ValidateUtils.checkValidFile', () => {
  it('accepts files under the size limit', () => {
    expect(checkValidFile({ name: 'report.pdf', size: 2 * MB })).toBeNull();
    expect(checkValidFile({ name: 'clip.mp4', size: 99_000_000 })).toBeNull();
  });

  it('rejects files of about 100MB or more', () => {
    expect(checkValidFile({ name: 'big.zip', size: 150_000_000 })).toEqual({
      type: 'limit',
    });
  });

  it('rejects empty files', () => {
    expect(checkValidFile({ name: 'empty.pdf', size: 0 })).toEqual({
      type: 'limit',
    });
  });

  it('does not block on size when the picker gives no size', () => {
    expect(checkValidFile({ name: 'report.pdf' })).toBeNull();
  });

  it('does not check the extension', () => {
    expect(checkValidFile({ name: 'script.exe', size: MB })).toBeNull();
    expect(checkValidFile({ name: 'noext', size: MB })).toBeNull();
    expect(checkValidFile({ name: 'IMG_0001.HEIC', size: MB })).toBeNull();
  });
});
