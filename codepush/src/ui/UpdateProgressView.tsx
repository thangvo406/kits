import type {
  CodePushKitScale,
  CodePushKitImageUpdateSource,
  CodePushKitTexts,
  CodePushKitTheme,
} from '../types';
import type { LayoutChangeEvent } from 'react-native';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PERCENT_MAX } from '../defaults';

const INDETERMINATE_DURATION_MS = 1200;
// Tỉ lệ chiều rộng đoạn chạy của thanh indeterminate so với rãnh.
const INDETERMINATE_RATIO = 0.35;

type Styles = ReturnType<typeof createStyles>;

type Properties = {
  readonly isInstalling: boolean;
  readonly progress: number;
  readonly scale: CodePushKitScale;
  readonly sourceImageUpdate?: CodePushKitImageUpdateSource;
  readonly updateTexts: CodePushKitTexts;
  readonly theme: CodePushKitTheme;
};

/** Thanh chạy qua lại khi chưa biết tiến độ (chưa có tick nào / đang cài). */
function IndeterminateBar({ styles }: { readonly styles: Styles }) {
  const [trackWidth, setTrackWidth] = useState(0);
  const [isReducedMotion, setIsReducedMotion] = useState(false);
  const offset = useRef(new Animated.Value(0)).current;
  const segmentWidth = trackWidth * INDETERMINATE_RATIO;

  useEffect(() => {
    let isActive = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(isEnabled => {
      if (isActive) {
        setIsReducedMotion(isEnabled);
      }
    });
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    if (trackWidth <= 0 || isReducedMotion) {
      return;
    }
    offset.setValue(-segmentWidth);
    const animation = Animated.loop(
      Animated.timing(offset, {
        duration: INDETERMINATE_DURATION_MS,
        easing: Easing.inOut(Easing.quad),
        toValue: trackWidth,
        useNativeDriver: true,
      }),
    );
    animation.start();
    return () => {
      animation.stop();
    };
  }, [isReducedMotion, offset, segmentWidth, trackWidth]);

  const onLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  return (
    <View onLayout={onLayout} style={styles.track}>
      <Animated.View
        style={[
          styles.fill,
          { width: segmentWidth },
          isReducedMotion
            ? styles.reducedMotion
            : { transform: [{ translateX: offset }] },
        ]}
      />
    </View>
  );
}

/**
 * Màn tiến độ OTA mặc định. Truyền `sourceImageUpdate` trùng ảnh splash native để từ
 * splash chuyển sang không bị nháy màn khác.
 */
function UpdateProgressView({
  isInstalling,
  progress,
  scale,
  sourceImageUpdate,
  updateTexts,
  theme,
}: Properties) {
  const styles = useMemo(() => createStyles(theme, scale), [scale, theme]);
  const clampedProgress = Math.min(Math.max(progress, 0), PERCENT_MAX);

  // Download qua mạng nội bộ có thể xong trước khi callback progress kịp fire.
  // Thanh 0% đứng im trông như lỗi, nên lúc đó (và suốt bước install) cho thanh
  // chạy indeterminate.
  const hasProgress = !isInstalling && clampedProgress > 0;

  return (
    <View style={styles.container} testID="update-progress-view">
      <StatusBar barStyle={theme.statusBarStyle} />
      {sourceImageUpdate ? (
        <Image
          accessibilityIgnoresInvertColors
          resizeMode="cover"
          source={sourceImageUpdate}
          style={StyleSheet.absoluteFill}
        />
      ) : undefined}
      <View style={styles.progressArea}>
        {hasProgress ? (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${clampedProgress}%` }]} />
          </View>
        ) : (
          <IndeterminateBar styles={styles} />
        )}
        <View style={styles.statusRow}>
          <Text numberOfLines={1} style={styles.status}>
            {isInstalling
              ? updateTexts.installingTitle
              : updateTexts.updatingTitle}
          </Text>
          {hasProgress ? (
            <Text style={styles.percent} testID="update-progress-percent">
              {`${clampedProgress}%`}
            </Text>
          ) : undefined}
        </View>
      </View>
    </View>
  );
}

export default React.memo(UpdateProgressView);

function createStyles(theme: CodePushKitTheme, scale: CodePushKitScale) {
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
