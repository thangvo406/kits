import type { TCodePushKitConfig } from "../types";
import type { TCodePushKitGateProps } from "./CodePushKitGate";
import type { ComponentProps } from "react";

import { useMemo } from "react";
import { CodePushProvider } from "react-native-codepush-sdk";

import { DEFAULT_DOWNLOAD_READ_TIMEOUT_MS } from "../constants";
import CodePushKitGate from "./CodePushKitGate";

type TSdkConfig = ComponentProps<typeof CodePushProvider>["config"];

export type TCodePushKitProviderProps = {
   readonly config: TCodePushKitConfig;
} & TCodePushKitGateProps;

function CodePushKitProvider({
   config,
   ...gateProps
}: TCodePushKitProviderProps) {
   const sdkConfig = useMemo<TSdkConfig>(
      () => ({
         // autoCheck/checkOnResume tắt — gate tự điều khiển check.
         checkFrequency: "ON_APP_START",
         deploymentKeyAndroid: config.deploymentKeyAndroid,
         deploymentKeyIOS: config.deploymentKeyIOS,
         downloadReadTimeoutMs:
            config.downloadReadTimeoutMs ?? DEFAULT_DOWNLOAD_READ_TIMEOUT_MS,
         installMode: "ON_NEXT_RESTART",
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
