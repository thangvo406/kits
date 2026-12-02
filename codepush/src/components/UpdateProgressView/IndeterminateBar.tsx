import type { TUpdateProgressStyles } from './styles';
import type { LayoutChangeEvent } from 'react-native';

import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';

const INDETERMINATE_DURATION_MS = 1200;
// Tỉ lệ chiều rộng đoạn chạy của thanh indeterminate so với rãnh.
const INDETERMINATE_RATIO = 0.35;

type TProperties = {
  readonly styles: TUpdateProgressStyles;
};

/** Thanh chạy qua lại khi chưa biết tiến độ (chưa có tick nào / đang cài). */
function IndeterminateBar({ styles }: TProperties) {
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

export default React.memo(IndeterminateBar);
