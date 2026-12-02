import type {
   TCodePushGatePhase,
   TCodePushKitDebugOptions,
   TCodePushKitLogger,
   TCodePushKitStorage,
   TCodePushKitUpdate,
   TCodePushKitUpdateHandler,
} from "../types";

import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import { useCodePush } from "react-native-codepush-sdk";

import {
   CHECK_TIMEOUT_MS,
   DEFAULT_LOGGER,
   DOWNLOAD_TIMEOUT_BUFFER_MS,
   getDefaultStorage,
   LAST_INSTALLED_HASH_KEY,
   MIN_DOWNLOAD_KBPS,
   MOCK_INSTALL_MS,
   MOCK_STEP_PERCENT,
   MOCK_TICK_MS,
   PERCENT_MAX,
} from "../constants";
import CodePushNativeToReact from "../native/CodePushNativeToReact";
import { errorToMessage, getDownloadTimeoutMs, withTimeout } from "../utils";

export type TUseCodePushGateOptions = {
   readonly debug?: TCodePushKitDebugOptions;
   readonly logger?: TCodePushKitLogger;
   readonly minDownloadKbps?: number;
   readonly onUpdateAvailable: TCodePushKitUpdateHandler;
   readonly onUpdateStart?: () => void;
   /** Instance MMKV (vd AppStorage). Không truyền → MMKV riêng của kit. */
   readonly storage?: TCodePushKitStorage;
};

export function useCodePushGate(options: TUseCodePushGateOptions) {
   const { codePush } = useCodePush();
   const isMockScreen = options.debug?.mockUpdateScreen === true;
   const isGateActive = CodePushNativeToReact.isEnabled() || isMockScreen;

   const [phase, setPhase] = useState<TCodePushGatePhase>(
      isGateActive ? "checking" : "ready",
   );
   const [progress, setProgress] = useState(0);

   const optionsRef = useRef(options);
   optionsRef.current = options;

   const hasStartedRef = useRef(false);
   const isSyncingRef = useRef(false);
   const hasOpenedGateRef = useRef(false);
   const hasPromptedUpdateRef = useRef(false);
   const mandatoryPromptHashRef = useRef<string | undefined>(undefined);
   const isMountedRef = useRef(true);

   useEffect(
      () => () => {
         isMountedRef.current = false;
      },
      [],
   );

   const log = useCallback((tag: string, message: string) => {
      (optionsRef.current.logger ?? DEFAULT_LOGGER)(tag, message);
   }, []);

   const getStorage = useCallback(
      () => optionsRef.current.storage ?? getDefaultStorage(),
      [],
   );

   const isAlreadyApplied = useCallback(
      (update: TCodePushKitUpdate, currentHash?: string) =>
         optionsRef.current.debug?.forceReinstall !== true &&
         (update.packageHash === currentHash ||
            update.packageHash ===
               getStorage().getString(LAST_INSTALLED_HASH_KEY)),
      [getStorage],
   );

   /**
    * BƯỚC 1 — chỉ hỏi server có bản mới không, KHÔNG tải. Tách khỏi bước tải vì
    * lúc resume chỉ được hỏi; tải tốn mạng/pin, phải đợi người dùng đồng ý.
    *
    * Trả về bản đáng cài, hoặc `undefined` khi không có / đã cài rồi.
    */
   const checkForUpdate = useCallback(async () => {
      // checkForUpdate của SDK throw 'Already checking for update' nếu bị gọi
      // lồng nhau, nên chặn chồng lấn giữa startup và các lần resume.
      if (!codePush || isSyncingRef.current) {
         return undefined;
      }
      isSyncingRef.current = true;
      try {
         await withTimeout(codePush.initialize(), CHECK_TIMEOUT_MS);
         const current = await codePush.getCurrentPackage();
         const update = await withTimeout(
            codePush.checkForUpdate(),
            CHECK_TIMEOUT_MS,
         );
         log(
            "checkForUpdate",
            JSON.stringify({ currentHash: current?.packageHash, update }),
         );
         return !update || isAlreadyApplied(update, current?.packageHash)
            ? undefined
            : update;
      } finally {
         isSyncingRef.current = false;
      }
   }, [codePush, isAlreadyApplied, log]);

   /**
    * BƯỚC 2 — tải và cài một bản đã biết chắc là có. Trả về true nếu cài xong.
    * `isBlocking` quyết định có dựng màn tiến độ hay không.
    */
   const downloadAndInstall = useCallback(
      async (update: TCodePushKitUpdate, isBlocking: boolean) => {
         if (!codePush || isSyncingRef.current) {
            return false;
         }
         isSyncingRef.current = true;
         try {
            if (isBlocking && isMountedRef.current) {
               setPhase("downloading");
               setProgress(0);
            }

            const downloadTimeoutMs = getDownloadTimeoutMs(
               update.packageSize,
               optionsRef.current.minDownloadKbps ?? MIN_DOWNLOAD_KBPS,
               DOWNLOAD_TIMEOUT_BUFFER_MS,
            );
            log("downloadTimeoutMs", String(downloadTimeoutMs));

            const downloadPromise = codePush.downloadUpdate(
               update,
               ({
                  receivedBytes,
                  totalBytes,
               }: {
                  receivedBytes: number;
                  totalBytes: number;
               }) => {
                  // Response gzip/chunked không có Content-Length nên native báo
                  // totalBytes = -1 — lấy packageSize server trả làm mẫu số thay thế.
                  const expectedBytes =
                     totalBytes > 0 ? totalBytes : update.packageSize;
                  if (isBlocking && expectedBytes > 0 && isMountedRef.current) {
                     setProgress(
                        Math.min(
                           PERCENT_MAX,
                           Math.round(
                              (receivedBytes / expectedBytes) * PERCENT_MAX,
                           ),
                        ),
                     );
                  }
               },
            );
            // Promise.race bỏ rơi downloadPromise khi timeout — vẫn phải bắt lỗi
            // của nó để không thành unhandled rejection.
            downloadPromise.catch((error: unknown) => {
               log("downloadUpdate rejection", errorToMessage(error));
            });

            const localPackage = await withTimeout(
               downloadPromise,
               downloadTimeoutMs,
            );

            // Download qua LAN có thể xong trong vài chục ms, còn installUpdate (copy
            // bundle + ghi AsyncStorage + POST lên server) tốn tới vài giây — tách
            // phase để giai đoạn đó có trạng thái riêng.
            if (isBlocking && isMountedRef.current) {
               setPhase("installing");
            }
            await codePush.installUpdate(localPackage);

            // Chốt hash: kể cả khi SDK ghi currentPackage thất bại, launch sau vẫn
            // không cài lại cùng một bản.
            getStorage().set(LAST_INSTALLED_HASH_KEY, update.packageHash);
            return true;
         } finally {
            isSyncingRef.current = false;
         }
      },
      [codePush, getStorage, log],
   );

   // Startup: chạy đúng một lần, chặn navigator tới khi xong.
   useEffect(() => {
      if (!isGateActive || hasStartedRef.current) {
         return;
      }

      if (isMockScreen) {
         hasStartedRef.current = true;
         setPhase("downloading");
         optionsRef.current.onUpdateStart?.();

         let percent = 0;
         let installTimer: ReturnType<typeof setTimeout> | undefined;
         const tick = setInterval(() => {
            percent = Math.min(percent + MOCK_STEP_PERCENT, PERCENT_MAX);
            setProgress(percent);
            if (percent >= PERCENT_MAX) {
               clearInterval(tick);
               setPhase("installing");
               installTimer = setTimeout(() => {
                  hasOpenedGateRef.current = true;
                  setPhase("ready");
               }, MOCK_INSTALL_MS);
            }
         }, MOCK_TICK_MS);

         return () => {
            clearInterval(tick);
            if (installTimer) {
               clearTimeout(installTimer);
            }
         };
      }

      if (!codePush) {
         return;
      }
      hasStartedRef.current = true;

      // Chỉ đánh dấu đã mở cổng khi thật sự mở, vì cờ này quyết định có
      // restartApp() hay không.
      const openGate = () => {
         if (!isMountedRef.current) {
            return;
         }
         hasOpenedGateRef.current = true;
         setPhase("ready");
      };

      const runStartup = async () => {
         try {
            const update = await checkForUpdate();
            if (!update) {
               openGate();
               return;
            }
            if (isMountedRef.current) {
               optionsRef.current.onUpdateStart?.();
            }
            const hasInstalled = await downloadAndInstall(update, true);
            if (!isMountedRef.current) {
               return;
            }
            // forceReinstall không restart: guard chống trùng đang tắt nên restart
            // sẽ thành vòng lặp cài lại ở mỗi launch.
            if (
               hasInstalled &&
               !hasOpenedGateRef.current &&
               optionsRef.current.debug?.forceReinstall !== true
            ) {
               codePush.restartApp();
               return;
            }
            openGate();
         } catch (error) {
            // Update lỗi thì vẫn phải vào được app bằng bundle hiện tại.
            log("startup gate failed", errorToMessage(error));
            openGate();
         }
      };

      void runStartup();
   }, [
      checkForUpdate,
      codePush,
      downloadAndInstall,
      isGateActive,
      isMockScreen,
      log,
   ]);

   /**
    * Người dùng đã bấm "Cập nhật ngay": giờ mới tải, và được chặn UI bằng màn
    * tiến độ vì chính họ vừa chọn. Cài xong restart luôn. Tải hỏng thì trả app
    * lại (`ready`) và mở lại cờ "đã hỏi" để lần sau còn hỏi được.
    *
    * Trả về true nếu đã cài xong (app đang restart), false nếu hỏng.
    */
   const startConfirmedUpdate = useCallback(
      async (update: TCodePushKitUpdate) => {
         if (!codePush) {
            return false;
         }
         try {
            if (await downloadAndInstall(update, true)) {
               codePush.restartApp();
               return true;
            }
         } catch (error: unknown) {
            log("confirmed update failed", errorToMessage(error));
         }
         hasPromptedUpdateRef.current = false;
         if (isMountedRef.current) {
            setPhase("ready");
         }
         return false;
      },
      [codePush, downloadAndInstall, log],
   );

   /**
    * - Bản thường: hỏi MỘT lần mỗi phiên.
    * - Bản bắt buộc: không bị chặn bởi lần "Để sau" của bản thường; tải hỏng thì
    *   hỏi lại ngay để người dùng không lách được việc cập nhật.
    */
   const promptUpdate = useCallback(
      (update: TCodePushKitUpdate) => {
         const { isMandatory, packageHash } = update;

         const show = () => {
            optionsRef.current.onUpdateAvailable(update, () => {
               void startConfirmedUpdate(update).then(
                  (hasInstalled: boolean) => {
                     if (!hasInstalled && isMandatory && isMountedRef.current) {
                        show();
                     }
                  },
               );
            });
         };

         if (isMandatory) {
            if (mandatoryPromptHashRef.current === packageHash) {
               return;
            }
            mandatoryPromptHashRef.current = packageHash;
            show();
            return;
         }

         // Popup bắt buộc đang mở thì không chồng thêm popup bản thường lên.
         if (hasPromptedUpdateRef.current || mandatoryPromptHashRef.current) {
            return;
         }
         hasPromptedUpdateRef.current = true;
         show();
      },
      [startConfirmedUpdate],
   );

   // Resume: JS instance vẫn sống nên startup không chạy lại. CHỈ check, không
   // tải — người dùng đang dùng dở app, có bản mới thì hỏi.
   useEffect(() => {
      if (!CodePushNativeToReact.isEnabled()) {
         return;
      }
      const subscription = AppState.addEventListener(
         "change",
         (nextState: any) => {
            if (nextState !== "active" || !hasOpenedGateRef.current) {
               return;
            }
            checkForUpdate()
               .then((update: any) => {
                  if (update && isMountedRef.current) {
                     promptUpdate(update);
                  }
               })
               .catch((error: unknown) => {
                  log("resume check failed", errorToMessage(error));
               });
         },
      );
      return () => {
         subscription.remove();
      };
   }, [checkForUpdate, log, promptUpdate]);

   return { phase, progress };
}
