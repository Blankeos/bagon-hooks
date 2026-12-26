import { defineConfig, type Options } from 'tsup';

const shared: Options = {
  format: 'esm',
  target: 'esnext',
  platform: 'browser',
};

export default defineConfig([
  {
    ...shared,
    entry: { index: 'src/index.ts' },
    clean: true,
    dts: true,
    define: { 'import.meta.env.DEV': 'false' },
    esbuildOptions(options) {
      options.drop = ['console', 'debugger'];
    },
  },
  // Keeps the warnings, for the `development` export condition.
  {
    ...shared,
    entry: { dev: 'src/index.ts' },
    define: { 'import.meta.env.DEV': 'true' },
  },
]);
