import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 680,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Rule 5: Normalize Windows path separators so chunks never collapse into index.js
          const n = id.split('\\').join('/');
          if (
            n.includes('/node_modules/react/') ||
            n.includes('/node_modules/react-dom/') ||
            n.includes('/node_modules/scheduler/')
          ) {
            return 'vendor-react';
          }
          if (n.includes('/node_modules/three/')) {
            return 'vendor-three';
          }
          if (
            n.includes('/src/graphics/') ||
            n.includes('/src/components/VaultOrreryStage3D')
          ) {
            return 'graphics-aaa';
          }
          if (
            n.includes('/src/components/WorkbenchDeepSuite') ||
            n.includes('/src/components/NttLatticeLabPanel') ||
            n.includes('/src/components/HandshakeMoscaChart') ||
            n.includes('/src/components/QuicTransportBenchPanel') ||
            n.includes('/src/components/WorkbenchTab') ||
            n.includes('/src/engines/pqcEngine') ||
            n.includes('/src/engines/nttLatticeEngine') ||
            n.includes('/src/engines/pureCryptoPrimitives') ||
            n.includes('/src/engines/webCryptoLab') ||
            n.includes('/src/i18n/translations')
          ) {
            return 'workbench-deep';
          }
          return undefined;
        }
      }
    }
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
});
