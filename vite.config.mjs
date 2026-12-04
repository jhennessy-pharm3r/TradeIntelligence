import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';

export default defineConfig(() => ({
  // Copy only the explicitly staged Stago release; research files under public/ are not shipped.
  publicDir: '.stago-public',
  define: {
    __MARKET_STAGO_HISTORY_SHA256__: JSON.stringify(createHash('sha256')
      .update(readFileSync(new URL('./src/stago-history/runtime.json', import.meta.url)))
      .digest('hex')),
    __RELEASE_CONTENT_SHA256__: JSON.stringify(createHash('sha256')
      .update(readFileSync(new URL('./public/data/release.json', import.meta.url)))
      .digest('hex')),
  },
}));
