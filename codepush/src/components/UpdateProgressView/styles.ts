import type { TCodePushKitScale, TCodePushKitTheme } from '../../types';

import { StyleSheet } from 'react-native';

/** Style phụ thuộc theme + scale nên tạo bằng hàm, gọi trong useMemo. */
export function createStyles(
  theme: TCodePushKitTheme,
  scale: TCodePushKitScale,
) {
  return StyleSheet.create({
    container: {
      backgroundColor: theme.background,
      flex: 1,
    },
    fill: {
      backgroundColor: theme.primary,
      borderRadius: scale(2),
      height: '100%',
    },
    percent: {
      color: theme.text,
      fontSize: scale(13),
      fontVariant: ['tabular-nums'],
      fontWeight: '600',
      marginLeft: scale(12),
    },
    progressArea: {
      left: scale(48),
      position: 'absolute',
      right: scale(48),
      top: '80%',
    },
    reducedMotion: {
      alignSelf: 'center',
    },
    status: {
      color: theme.textSecondary,
      flex: 1,
      fontSize: scale(13),
    },
    statusRow: {
      alignItems: 'center',
      flexDirection: 'row',
      marginTop: scale(10),
    },
    track: {
      backgroundColor: theme.track,
      borderRadius: scale(2),
      height: scale(4),
      overflow: 'hidden',
      width: '100%',
    },
  });
}

export type TUpdateProgressStyles = ReturnType<typeof createStyles>;
