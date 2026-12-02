import { useEffect, useState } from 'react';
import { useCodePush } from 'react-native-codepush-sdk';

import { isCodePushEnabled } from './isCodePushEnabled';
import { STORE_BUNDLE_LABEL } from './utils';

/**
 * Nhãn bundle OTA đang chạy (vd `'v3'`), `''` nếu đang chạy bundle gốc của
 * store. Debug luôn `''`: bundle chạy từ Metro nên nhãn OTA cũ còn lưu trong
 * máy là sai. Phải dùng bên trong `CodePushKitProvider`.
 */
export function useBundleLabel(): string {
  const { codePush } = useCodePush();
  const [label, setLabel] = useState(STORE_BUNDLE_LABEL);

  useEffect(() => {
    if (!isCodePushEnabled() || !codePush) {
      return;
    }
    let isActive = true;
    codePush
      .getCurrentPackage()
      .then(current => {
        if (isActive) {
          setLabel(current?.label ?? STORE_BUNDLE_LABEL);
        }
      })
      .catch(() => {
        // Thiếu nhãn bundle không đáng để hỏng cả dòng hiển thị phiên bản.
      });
    return () => {
      isActive = false;
    };
  }, [codePush]);

  return label;
}
