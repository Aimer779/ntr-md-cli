import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    cli: 'src/cli/index.ts',
  },
  clean: true,
  dts: true,
  format: ['esm'],
  platform: 'node',
  splitting: false,
  sourcemap: true,
  target: 'node20',
});
