import type { ReactNode } from 'react';
import type { ImageSourcePropType, StatusBarStyle } from 'react-native';
import type { UpdatePackage } from 'react-native-codepush-sdk';

/** Bản cập nhật server trả về (re-export từ SDK để app không import SDK). */
export type TCodePushKitUpdate = UpdatePackage;

/**
 * Storage ĐỒNG BỘ và BỀN VỮNG — truyền thẳng instance MMKV (vd `AppStorage`),
 * kit tự gọi getString/set. Lưu hash bản đã cài để launch sau không cài lại
 * cùng một bản — storage in-memory sẽ gây vòng lặp restart.
 */
export type TCodePushKitStorage = {
  readonly getString: (key: string) => string | undefined;
  readonly set: (key: string, value: string) => void;
};

/** Release không có debugger nên app nên ghi log ra file. */
export type TCodePushKitLogger = (tag: string, message: string) => void;

export type TCodePushKitConfig = {
  readonly deploymentKeyAndroid: string;
  readonly deploymentKeyIOS: string;
  /** Thời gian tối đa RNFS chờ tải bundle (cần patch SDK). Mặc định 300000. */
  readonly downloadReadTimeoutMs?: number;
  /** KHÔNG có dấu / cuối. */
  readonly serverUrl: string;
};

export type TCodePushKitTexts = {
  readonly installingTitle: string;
  readonly updateAvailableDesc: string;
  readonly updateAvailableTitle: string;
  readonly updateLater: string;
  readonly updateNow: string;
  readonly updateRequiredDesc: string;
  readonly updatingDescription: string;
  readonly updatingTitle: string;
};

export type TCodePushKitTheme = {
  readonly background: string;
  /** Màu thanh tiến độ, nút chính của popup. */
  readonly primary: string;
  readonly statusBarStyle: StatusBarStyle;
  readonly text: string;
  readonly textSecondary: string;
  /** Màu rãnh thanh tiến độ. */
  readonly track: string;
};

export type TCodePushKitScale = (size: number) => number;

export type TCodePushGatePhase =
  | 'checking'
  | 'downloading'
  | 'installing'
  | 'ready';

export type TCodePushKitProgressState = {
  readonly phase: 'downloading' | 'installing';
  /** 0–100. 0 khi chưa có tick nào (UI nên hiện thanh indeterminate). */
  readonly progress: number;
};

export type TCodePushKitDebugOptions = {
  /**
   * Bỏ qua guard "đã cài bản này": chạy lại pipeline thật kể cả khi đã ở bản
   * mới nhất. Không restart sau khi cài để tránh vòng lặp. KHÔNG commit true.
   */
  readonly forceReinstall?: boolean;
  /**
   * Chạy màn tiến độ giả (0 → 100% → installing → vào app), không gọi server.
   * Chạy cả ở Debug. KHÔNG commit true.
   */
  readonly mockUpdateScreen?: boolean;
};

/**
 * Hỏi người dùng có cập nhật không. Gọi `confirm()` khi họ đồng ý — kit sẽ tải,
 * hiện màn tiến độ, cài rồi restart.
 */
export type TCodePushKitUpdateHandler = (
  update: TCodePushKitUpdate,
  confirm: () => void,
) => void;

export type TCodePushKitRenderProgress = (
  state: TCodePushKitProgressState,
) => ReactNode;

export type TCodePushKitImageUpdateSource = ImageSourcePropType;
