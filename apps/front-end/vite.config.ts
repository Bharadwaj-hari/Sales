import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import vitePluginAutoLazy from './vite-plugin-auto-lazy';
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  plugins: [
    react(),
    vitePluginAutoLazy({
      dir: 'src/', // folder where components live
      virtualModuleId: 'virtual:lazy-components',
    }),
    tailwindcss()
  ],

  resolve: {
    alias: {
      '@assets': path.resolve(__dirname, 'src/assets'),
      '@components': path.resolve(__dirname, 'src/components'),
      '@store': path.resolve(__dirname, 'src/store'),
      '@service': path.resolve(__dirname, 'src/Service'),
      '@util': path.resolve(__dirname, 'src/util'),
      '@config': path.resolve(__dirname, 'src/Config'),
    },
  },

  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3002',
        changeOrigin: true,
      },
    },
  },

  optimizeDeps: {
    include: ['react-pdf', 'pdfjs-dist'],
  },

  build: {
    chunkSizeWarningLimit: 600, // optional: silence 500KB warning
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom')) return 'react';
            if (id.includes('@mui/material') || id.includes('@mui/icons-material')) return 'ui';
            if (id.includes('lodash') || id.includes('axios')) return 'vendor';
            if (id.includes('zustand')) return 'zustand';
          }

          if (id.includes('/src/store/')) return 'store';
          if (id.includes('/src/services/')) return 'services';
          if (id.includes('/src/utils/')) return 'utils';

          return undefined;
        },
      },
    },
  },
});
