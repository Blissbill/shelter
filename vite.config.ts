import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  base: "/shelter/",
  build:{rolldownOptions:{output:{codeSplitting:{groups:[{name:"storage",test:/[\\/]node_modules[\\/](dexie|zod)[\\/]/}]}}}},
  plugins: [
    react(),
    tailwind(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["apple.png"],
      manifest: {
        name: "SHELTER - Character Sheet",
        lang: "ru", short_name: "SHELTER",
        theme_color: "#101113",
        background_color: "#101113",
        display: "standalone",
        orientation: "any",
        scope: "/shelter/",
        start_url: "/shelter/",
        icons: [192, 512].map((n) => ({
          src: "icon" + n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
          purpose: "any maskable",
        })),
      },
      workbox: { globPatterns: ["**/*.{js,css,html,woff2,png,svg,woff}"] },
    }),
  ],
});

