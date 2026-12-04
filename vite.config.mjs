import {createHash} from 'node:crypto';
import {readFileSync,existsSync} from 'node:fs';
import {defineConfig} from 'vite';

export default defineConfig(() => ({
  define: {
    __MARKET_NDC_SHA256__: JSON.stringify(existsSync(new URL('./public/data/market-ndc-index.json',import.meta.url))?createHash('sha256').update(readFileSync(new URL('./public/data/market-ndc-index.json',import.meta.url))).digest('hex'):null),
    __MARKET_INDEX_SHA256__: JSON.stringify(existsSync(new URL('./public/data/market-index.json',import.meta.url))?createHash('sha256').update(readFileSync(new URL('./public/data/market-index.json',import.meta.url))).digest('hex'):null),
    __MARKET_STAGO_HISTORY_SHA256__: JSON.stringify(createHash('sha256')
      .update(readFileSync(new URL('./src/stago-history/runtime.json', import.meta.url)))
      .digest('hex')),
    __RELEASE_CONTENT_SHA256__: JSON.stringify(createHash('sha256')
      .update(readFileSync(new URL('./public/data/release.json', import.meta.url)))
      .digest('hex')),
  },
}));
