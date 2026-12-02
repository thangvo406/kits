import type {
  CodePushKitConfig,
  CodePushKitDebugOptions,
  CodePushKitLogger,
  CodePushKitRenderProgress,
  CodePushKitScale,
  CodePushKitImageUpdateSource,
  CodePushKitStorage,
  CodePushKitTexts,
  CodePushKitTheme,
  CodePushKitUpdate,
  CodePushKitUpdateHandler,
} from './types';
import type { ComponentProps, PropsWithChildren } from 'react';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CodePushProvider } from 'react-native-codepush-sdk';

import {
  DEFAULT_DOWNLOAD_READ_TIMEOUT_MS,
  DEFAULT_LOGGER,
  DEFAULT_SCALE,
  DEFAULT_TEXTS,
  DEFAULT_THEME,
} from './defaults';
import UpdateProgressView from './ui/UpdateProgressView';
import UpdatePrompt from './ui/UpdatePrompt';
import { useCodePushGate } from './useCodePushGate';

type SdkConfig = ComponentProps<typeof CodePushProvider>['config'];

type PendingPrompt = {
  readonly confirm: () => void;
  readonly update: CodePushKitUpdate;
};

type GateProperties = PropsWithChildren<{
  readonly debug?: CodePushKitDebugOptions;
  /** Không truyền → ghi file qua FileManager của @kits/core. */
  readonly logger?: CodePushKitLogger;
  /** Thay popup mặc định. Không truyền → kit tự hiện `UpdatePrompt`. */
  readonly onUpdateAvailable?: CodePushKitUpdateHandler;
  /** Gọi ngay trước khi hiện màn tiến độ lúc launch — thường để ẩn splash. */
  readonly onUpdateStart?: () => void;
  /** Thay màn tiến độ mặc định. */
  readonly renderProgress?: CodePushKitRenderProgress;
  /** Scale kích thước UI mặc định. Không truyền → ScaleSize của @kits/core. */
  readonly scale?: CodePushKitScale;
  /** Ảnh nền màn tiến độ, nên trùng splash native. */
  readonly sourceImageUpdate?: CodePushKitImageUpdateSource;
  /** Instance MMKV (vd AppStorage). Không truyền → MMKV riêng của kit. */
  readonly storage?: CodePushKitStorage;
  readonly updateTexts?: Partial<CodePushKitTexts>;
  readonly theme?: Partial<CodePushKitTheme>;
}>;

export type CodePushKitProviderProps = {
  readonly config: CodePushKitConfig;
} & GateProperties;

function CodePushKitGate({
  children,
  debug,
  logger = DEFAULT_LOGGER,
  onUpdateAvailable,
  onUpdateStart,
  renderProgress,
  scale = DEFAULT_SCALE,
  sourceImageUpdate,
  storage,
  updateTexts,
  theme,
}: GateProperties) {
  const [pendingPrompt, setPendingPrompt] = useState<PendingPrompt | undefined>(
    undefined,
  );

  const mergedUpdateTexts = useMemo(
    () => ({ ...DEFAULT_TEXTS, ...updateTexts }),
    [updateTexts],
  );
  const mergedTheme = useMemo(() => ({ ...DEFAULT_THEME, ...theme }), [theme]);

  const showDefaultPrompt = useCallback<CodePushKitUpdateHandler>(
    (update, confirm) => {
      setPendingPrompt({ confirm, update });
    },
    [],
  );

  const { phase, progress } = useCodePushGate({
    debug,
    logger,
    onUpdateAvailable: onUpdateAvailable ?? showDefaultPrompt,
    onUpdateStart,
    storage,
  });

  useEffect(() => {
    logger('phase', phase);
  }, [logger, phase]);

  const onPromptLater = useCallback(() => {
    setPendingPrompt(undefined);
  }, []);

  const onPromptUpdate = useCallback(() => {
    setPendingPrompt(current => {
      current?.confirm();
      return undefined;
    });
  }, []);

  if (phase === 'checking') {
    return null;
  }

  if (phase === 'downloading' || phase === 'installing') {
    return renderProgress ? (
      <>{renderProgress({ phase, progress })}</>
    ) : (
      <UpdateProgressView
        isInstalling={phase === 'installing'}
        progress={progress}
        scale={scale}
        sourceImageUpdate={sourceImageUpdate}
        updateTexts={mergedUpdateTexts}
        theme={mergedTheme}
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
          updateTexts={mergedUpdateTexts}
          theme={mergedTheme}
          visible
        />
      ) : undefined}
    </>
  );
}

function CodePushKitProvider({
  config,
  ...gateProps
}: CodePushKitProviderProps) {
  const sdkConfig = useMemo<SdkConfig>(
    () => ({
      checkFrequency: 'ON_APP_START',
      deploymentKeyAndroid: config.deploymentKeyAndroid,
      deploymentKeyIOS: config.deploymentKeyIOS,
      downloadReadTimeoutMs:
        config.downloadReadTimeoutMs ?? DEFAULT_DOWNLOAD_READ_TIMEOUT_MS,
      installMode: 'ON_NEXT_RESTART',
      serverUrl: config.serverUrl,
    }),
    [config],
  );

  return (
    <CodePushProvider
      autoCheck={false}
      checkOnResume={false}
      config={sdkConfig}
    >
      <CodePushKitGate {...gateProps} />
    </CodePushProvider>
  );
}

export default CodePushKitProvider;
