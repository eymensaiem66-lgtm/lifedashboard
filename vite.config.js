import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// `--mode preview` makes one self-contained page with no cloud code in it.
export default defineConfig(({ mode }) => {
  const one = mode === 'preview';
  return {
    base: './',
    define: { __PREVIEW__: JSON.stringify(one) },
    resolve: one ? { alias: [{ find: /^(\.|\.\.)\/cloud\.js$/, replacement: new URL('./src/no-cloud.js', import.meta.url).pathname }] } : {},
    publicDir: one ? false : 'public',
    plugins: [preact(), ...(one ? [viteSingleFile()] : [])],
    build: { outDir: one ? 'dist-preview' : 'dist', target: 'es2022', chunkSizeWarningLimit: 900, ...(one ? {} : { rollupOptions: { input: ['index.html', 'capture.html'] } }) },
  };
});
