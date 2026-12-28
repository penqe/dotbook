import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.dotbook.app",
  appName: "dotbook",
  webDir: "dist",
  ios: {
    contentInset: "automatic",
  },
  android: {
    backgroundColor: "#f7f3e8",
  },
};

export default config;
