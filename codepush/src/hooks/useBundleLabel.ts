import { useEffect, useState } from "react";
import { useCodePush } from "react-native-codepush-sdk";

import CodePushNativeToReact from "../native/CodePushNativeToReact";
import { STORE_BUNDLE_LABEL } from "../utils";

export function useBundleLabel(): string {
   const { codePush } = useCodePush();
   const [label, setLabel] = useState(STORE_BUNDLE_LABEL);

   useEffect(() => {
      if (!CodePushNativeToReact.isEnabled() || !codePush) {
         return;
      }
      let isActive = true;
      codePush
         .getCurrentPackage()
         .then((current) => {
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
