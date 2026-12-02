import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {defineConfig} from 'vite';

export default defineConfig(() => ({
  define: {
    __RELEASE_CONTENT_SHA256__: JSON.stringify(createHash('sha256')
      .update(readFileSync(new URL('./public/data/release.json', import.meta.url)))
      .digest('hex')),
  },
}));
