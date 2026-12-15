/// <reference types="vitest/config" />

import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

function escapeUrlAttribute(value: string) {
  if (/[\r\n]/.test(value)) throw new Error("Social preview URLs must be on one line.");
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const publicUrl = env.VITE_PUBLIC_URL || "https://tilted.mrhallsclass.com";
  const shareImageUrl =
    env.VITE_SHARE_IMAGE_URL || "https://tilted.mrhallsclass.com/assets/tilted-cover.png";

  return {
    base: "./",
    build: { assetsDir: "assets/build", modulePreload: false },
    plugins: [
      react(),
      {
        name: "tilted-social-metadata",
        transformIndexHtml(html) {
          return html.replace(/__TILTED_(PUBLIC|SHARE_IMAGE)_URL__/g, (_, key) =>
            escapeUrlAttribute(key === "PUBLIC" ? publicUrl : shareImageUrl),
          );
        },
      },
    ],
    test: {
      environment: "jsdom",
      exclude: ["**/node_modules/**", "**/dist/**", "tests/e2e/**"],
      setupFiles: "./src/test/setup.ts",
    },
  };
});
