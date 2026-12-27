import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      onwarn(warning, warn) {
        if (
          warning.code === 'INVALID_ANNOTATION' &&
          warning.id?.includes('node_modules/zod/')
        ) {
          return;
        }
        warn(warning);
      },
      output: {
        manualChunks(id) {
          // Keeps the lazily loaded chart code in cacheable pieces under 500 kB.
          if (/node_modules\/(d3-|@reduxjs\/|redux|immer\/|reselect\/|victory-vendor\/|decimal\.js-light\/)/.test(id)) {
            return 'chart-vendor';
          }
          if (id.includes('node_modules/zod/')) return 'zod';
          if (/src[\\/](features[\\/](check-in-out|bookings|residents|rooms)[\\/]store|store[\\/])/.test(id)) {
            return 'domain-stores';
          }
          return undefined;
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
