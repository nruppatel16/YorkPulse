import { defineConfig } from "vite";

// The finished game is copied into the website's public folder and served at /play/index.html.
export default defineConfig({
  base: "./",
  build: { outDir: "../frontend/public/play", emptyOutDir: true, chunkSizeWarningLimit: 1500 },
});
