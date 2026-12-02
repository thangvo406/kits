import type { TCodePushKitScale, TCodePushKitTheme } from '../../types';

import { StyleSheet } from 'react-native';

const BACKDROP = 'rgba(0, 0, 0, 0.5)';
const CARD_MAX_WIDTH = 360;

/** Style phụ thuộc theme + scale nên tạo bằng hàm, gọi trong useMemo. */
export function createStyles(
  theme: TCodePushKitTheme,
  scale: TCodePushKitScale,
) {
  return StyleSheet.create({
    actions: {
      flexDirection: 'row',
      gap: scale(12),
      justifyContent: 'flex-end',
      marginTop: scale(20),
    },
    backdrop: {
      alignItems: 'center',
      backgroundColor: BACKDROP,
      flex: 1,
      justifyContent: 'center',
      padding: scale(24),
    },
    button: {
      borderRadius: scale(8),
      paddingHorizontal: scale(16),
      paddingVertical: scale(10),
    },
    card: {
      backgroundColor: theme.background,
      borderRadius: scale(12),
      maxWidth: scale(CARD_MAX_WIDTH),
      padding: scale(20),
      width: '100%',
    },
    description: {
      color: theme.textSecondary,
      fontSize: scale(14),
      lineHeight: scale(20),
      marginTop: scale(8),
    },
    laterText: {
      color: theme.textSecondary,
      fontSize: scale(14),
      fontWeight: '600',
    },
    primaryButton: {
      backgroundColor: theme.primary,
    },
    title: {
      color: theme.text,
      fontSize: scale(17),
      fontWeight: '700',
    },
    updateText: {
      color: theme.background,
      fontSize: scale(14),
      fontWeight: '600',
    },
  });
}
