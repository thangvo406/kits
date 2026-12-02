import type {
   TCodePushKitImageUpdateSource,
   TCodePushKitScale,
   TCodePushKitTexts,
   TCodePushKitTheme,
} from "../../types";

import React, { useMemo } from "react";
import { Image, StatusBar, StyleSheet, Text, View } from "react-native";

import { PERCENT_MAX } from "../../constants";
import IndeterminateBar from "./IndeterminateBar";
import { createStyles } from "./styles";

type TProperties = {
   readonly isInstalling: boolean;
   readonly progress: number;
   readonly scale: TCodePushKitScale;
   readonly sourceImageUpdate?: TCodePushKitImageUpdateSource;
   readonly theme: TCodePushKitTheme;
   readonly updateTexts: TCodePushKitTexts;
};

function UpdateProgressView({
   isInstalling,
   progress,
   scale,
   sourceImageUpdate,
   theme,
   updateTexts,
}: TProperties) {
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
                  <View
                     style={[styles.fill, { width: `${clampedProgress}%` }]}
                  />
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
