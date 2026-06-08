import { resolve } from "node:path";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    {
      name: "copy-extension-assets",
      async writeBundle() {
        await mkdir("dist", { recursive: true });
        const manifest = await readFile("manifest.json", "utf8");
        await writeFile("dist/manifest.json", manifest);
        await cp("icons", "dist/icons", { recursive: true });
      }
    }
  ],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, "src/popup/popup.html"),
        options: resolve(__dirname, "src/options/options.html"),
        background: resolve(__dirname, "src/background.ts")
      },
      output: {
        entryFileNames: "assets/[name].js",
        chunkFileNames: "assets/[name].js",
        assetFileNames: "assets/[name][extname]"
      }
    }
  }
});
