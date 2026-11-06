import aitDevtools from '@apps-in-toss/devtools/unplugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [aitDevtools.vite()],
  build: { target: 'es2022' },
});
