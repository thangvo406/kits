import type {
   TCodePushKitDebugOptions,
   TCodePushKitImageUpdateSource,
   TCodePushKitLogger,
   TCodePushKitRenderProgress,
   TCodePushKitScale,
   TCodePushKitStorage,
   TCodePushKitTexts,
   TCodePushKitTheme,
   TCodePushKitUpdate,
   TCodePushKitUpdateHandler,
} from "../types";
import type { PropsWithChildren } from "react";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
   DEFAULT_LOGGER,
   DEFAULT_SCALE,
   DEFAULT_TEXTS,
   DEFAULT_THEME,
   MIN_DOWNLOAD_KBPS,
} from "../constants";
import { useCodePushGate } from "../hooks/useCodePushGate";
import UpdateProgressView from "./UpdateProgressView";
import UpdatePrompt from "./UpdatePrompt";

type TPendingPrompt = {
   readonly confirm: () => void;
   readonly update: TCodePushKitUpdate;
};

export type TCodePushKitGateProps = PropsWithChildren<{
   readonly debug?: TCodePushKitDebugOptions;
   readonly logger?: TCodePushKitLogger;
   readonly minDownloadKbps?: number;
   readonly onUpdateAvailable?: TCodePushKitUpdateHandler;
   readonly onUpdateStart?: () => void;
   readonly renderProgress?: TCodePushKitRenderProgress;
   readonly scale?: TCodePushKitScale;
   readonly sourceImageUpdate?: TCodePushKitImageUpdateSource;
   readonly storage?: TCodePushKitStorage;
   readonly theme?: Partial<TCodePushKitTheme>;
   readonly updateTexts?: Partial<TCodePushKitTexts>;
}>;

/**
 * Giữ children (navigator) chưa mount tới khi check + install update xong.
 *
 * - `checking`: chưa render gì, để splash native đứng nguyên.
 * - `downloading` / `installing`: màn tiến độ (`renderProgress` hoặc mặc định).
 * - `ready`: render children (+ popup mặc định khi có update giữa phiên).
 */
function CodePushKitGate({
   children,
   debug,
   logger = DEFAULT_LOGGER,
   minDownloadKbps = MIN_DOWNLOAD_KBPS,
   onUpdateAvailable,
   onUpdateStart,
   renderProgress,
   scale = DEFAULT_SCALE,
   sourceImageUpdate,
   storage,
   theme,
   updateTexts,
}: TCodePushKitGateProps) {
   const [pendingPrompt, setPendingPrompt] = useState<
      TPendingPrompt | undefined
   >(undefined);

   const mergedUpdateTexts = useMemo(
      () => ({ ...DEFAULT_TEXTS, ...updateTexts }),
      [updateTexts],
   );
   const mergedTheme = useMemo(() => ({ ...DEFAULT_THEME, ...theme }), [theme]);

   const showDefaultPrompt = useCallback<TCodePushKitUpdateHandler>(
      (update, confirm) => {
         setPendingPrompt({ confirm, update });
      },
      [],
   );

   const { phase, progress } = useCodePushGate({
      debug,
      logger,
      minDownloadKbps,
      onUpdateAvailable: onUpdateAvailable ?? showDefaultPrompt,
      onUpdateStart,
      storage,
   });

   useEffect(() => {
      logger("phase", phase);
   }, [logger, phase]);

   const onPromptLater = useCallback(() => {
      setPendingPrompt(undefined);
   }, []);

   const onPromptUpdate = useCallback(() => {
      setPendingPrompt((current) => {
         current?.confirm();
         return undefined;
      });
   }, []);

   if (phase === "checking") {
      return null;
   }

   if (phase === "downloading" || phase === "installing") {
      return renderProgress ? (
         <>{renderProgress({ phase, progress })}</>
      ) : (
         <UpdateProgressView
            isInstalling={phase === "installing"}
            progress={progress}
            scale={scale}
            sourceImageUpdate={sourceImageUpdate}
            theme={mergedTheme}
            updateTexts={mergedUpdateTexts}
         />
      );
   }

   return (
      <>
         {children}
         {pendingPrompt ? (
            <UpdatePrompt
               isMandatory={pendingPrompt.update.isMandatory}
               onLater={onPromptLater}
               onUpdate={onPromptUpdate}
               scale={scale}
               theme={mergedTheme}
               updateTexts={mergedUpdateTexts}
               visible
            />
         ) : undefined}
      </>
   );
}

export default CodePushKitGate;
