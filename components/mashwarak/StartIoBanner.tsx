import React, { useState } from "react";
import { Platform, View } from "react-native";

let NativeBanner: React.ComponentType<Record<string, unknown>> | null = null;
if (Platform.OS === "android") {
  try {
    // Resolve the native view only on Android; it is not registered on other platforms.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { requireNativeComponent } = require("react-native") as typeof import("react-native");
    NativeBanner = requireNativeComponent("StartIoBanner") as React.ComponentType<Record<string, unknown>>;
  } catch {
    NativeBanner = null;
  }
}

export function StartIoBanner() {
  const [visible, setVisible] = useState(true);
  if (Platform.OS !== "android" || !NativeBanner || !visible) return null;
  return (
    <View style={{ height: 50, width: "100%", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      <NativeBanner style={{ width: "100%", height: 50 }} onAdFailed={() => setVisible(false)} onAdLoaded={() => setVisible(true)} />
    </View>
  );
}
