import type {
   TCodePushKitScale,
   TCodePushKitTexts,
   TCodePushKitTheme,
} from "../../types";

import React, { useMemo } from "react";
import { Modal, Text, TouchableOpacity, View } from "react-native";

import { createStyles } from "./styles";

const PRESSED_OPACITY = 0.7;

type TProperties = {
   readonly isMandatory: boolean;
   /** Bản thường: bấm "Để sau" hoặc nút back Android. */
   readonly onLater: () => void;
   readonly onUpdate: () => void;
   readonly scale: TCodePushKitScale;
   readonly updateTexts: TCodePushKitTexts;
   readonly theme: TCodePushKitTheme;
   readonly visible: boolean;
};

function UpdatePrompt({
   isMandatory,
   onLater,
   onUpdate,
   scale,
   updateTexts,
   theme,
   visible,
}: TProperties) {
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
               <Text style={styles.title}>
                  {updateTexts.updateAvailableTitle}
               </Text>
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
                        <Text style={styles.laterText}>
                           {updateTexts.updateLater}
                        </Text>
                     </TouchableOpacity>
                  )}
                  <TouchableOpacity
                     accessibilityRole="button"
                     activeOpacity={PRESSED_OPACITY}
                     onPress={onUpdate}
                     style={[styles.button, styles.primaryButton]}
                     testID="update-prompt-confirm"
                  >
                     <Text style={styles.updateText}>
                        {updateTexts.updateNow}
                     </Text>
                  </TouchableOpacity>
               </View>
            </View>
         </View>
      </Modal>
   );
}

export default React.memo(UpdatePrompt);
