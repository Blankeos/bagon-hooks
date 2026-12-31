import path from 'node:path';
import { defineConfig } from 'vite';

// Markdown
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';

// Solid
import solid from '@solidjs/vite-plugin';

// Vike
import vike from 'vike/plugin';

export default defineConfig({
  resolve: {
    alias: {
      src: path.resolve(import.meta.dirname, '../src'),
      dev: path.resolve(import.meta.dirname, '../dev'),
    },
  },
  plugins: [
    {
      // Leaves the JSX in, so Solid compiles it like any other component.
      ...mdx({
        jsx: true,
        elementAttributeNameCase: 'html',
        stylePropertyNameCase: 'css',
        providerImportSource: 'dev/components/markdown/markdown.context',
        remarkPlugins: [remarkGfm],
      }),
      enforce: 'pre',
    },
    {
      name: 'Replace env variables',
      transform(code, id) {
        if (id.includes('node_modules')) {
          return code;
        }
        return code
          .replace(/process\.env\.SSR/g, 'false')
          .replace(/process\.env\.DEV/g, 'true')
          .replace(/process\.env\.PROD/g, 'false')
          .replace(/process\.env\.NODE_ENV/g, '"development"')
          .replace(/import\.meta\.env\.SSR/g, 'false')
          .replace(/import\.meta\.env\.DEV/g, 'true')
          .replace(/import\.meta\.env\.PROD/g, 'false')
          .replace(/import\.meta\.env\.NODE_ENV/g, '"development"');
      },
    },
    vike(),
    solid({ ssr: true, extensions: ['.mdx', '.md'] }),
  ],
  server: {
    port: 3000,
  },
  build: {
    target: 'esnext',
  },
});
