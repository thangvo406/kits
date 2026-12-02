import type {
  CodePushKitScale,
  CodePushKitTexts,
  CodePushKitTheme,
} from '../types';

import React, { useMemo } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const BACKDROP = 'rgba(0, 0, 0, 0.5)';
const CARD_MAX_WIDTH = 360;
const PRESSED_OPACITY = 0.7;

type Properties = {
  readonly isMandatory: boolean;
  /** Bản thường: bấm "Để sau" hoặc nút back Android. */
  readonly onLater: () => void;
  readonly onUpdate: () => void;
  readonly scale: CodePushKitScale;
  readonly updateTexts: CodePushKitTexts;
  readonly theme: CodePushKitTheme;
  readonly visible: boolean;
};

/**
 * Popup mặc định hỏi người dùng có cập nhật không. Bản bắt buộc không có nút
 * "Để sau" và không đóng được bằng nút back.
 */
function UpdatePrompt({
  isMandatory,
  onLater,
  onUpdate,
  scale,
  updateTexts,
  theme,
  visible,
}: Properties) {
  const styles = useMemo(() => createStyles(theme, scale), [scale, theme]);

  return (
    <Modal
      animationType="fade"
      onRequestClose={isMandatory ? undefined : onLater}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.backdrop}>
        <View style={styles.card} testID="update-prompt">
          <Text style={styles.title}>{updateTexts.updateAvailableTitle}</Text>
          <Text style={styles.description}>
            {isMandatory
              ? updateTexts.updateRequiredDesc
              : updateTexts.updateAvailableDesc}
          </Text>
          <View style={styles.actions}>
            {isMandatory ? undefined : (
              <TouchableOpacity
                accessibilityRole="button"
                activeOpacity={PRESSED_OPACITY}
                onPress={onLater}
                style={styles.button}
                testID="update-prompt-later"
              >
                <Text style={styles.laterText}>{updateTexts.updateLater}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              accessibilityRole="button"
              activeOpacity={PRESSED_OPACITY}
              onPress={onUpdate}
              style={[styles.button, styles.primaryButton]}
              testID="update-prompt-confirm"
            >
              <Text style={styles.updateText}>{updateTexts.updateNow}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default React.memo(UpdatePrompt);

function createStyles(theme: CodePushKitTheme, scale: CodePushKitScale) {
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
