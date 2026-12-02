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

describe('ValidateUtils.checkValidFile', () => {
  it('accepts an allowed file within the size limit', () => {
    expect(checkValidFile({ name: 'report.pdf', size: 2 * MB })).toBeNull();
    expect(checkValidFile({ name: 'clip.MP4', size: 100 * MB })).toBeNull();
  });

  it('rejects files larger than 100MB', () => {
    expect(checkValidFile({ name: 'big.zip', size: 100 * MB + 1 })).toEqual({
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

  it('rejects disallowed or missing extensions', () => {
    expect(checkValidFile({ name: 'script.exe', size: MB })).toEqual({
      type: 'extension',
    });
    expect(checkValidFile({ name: 'noext', size: MB })).toEqual({
      type: 'extension',
    });
  });

  it('accepts when the uploaded uri has an allowed extension (HEIC converted to JPG)', () => {
    expect(
      checkValidFile({
        name: 'IMG_0001.HEIC',
        size: MB,
        uri: 'file:///tmp/react-native-image-crop-picker/ABC.jpg',
      }),
    ).toBeNull();
  });

  it('checks size before extension', () => {
    expect(checkValidFile({ name: 'big.exe', size: 200 * MB })).toEqual({
      type: 'limit',
    });
  });
});
