import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vite';

const styles = fileURLToPath(new URL('../src/styles', import.meta.url));

export default defineConfig({
  publicDir: false,
  server: { fs: { allow: [import.meta.dirname, styles] } },
  css: { preprocessorOptions: { scss: { loadPaths: [styles] } } },
});
