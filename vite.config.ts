import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_PROXY_TARGET = process.env.VITE_API_PROXY_TARGET || 'https://api-server.alifi-eg.com';

const apiProxy = {
  '/api': {
    target: API_PROXY_TARGET,
    changeOrigin: true,
    secure: true,
  },
  '/uploads': {
    target: API_PROXY_TARGET,
    changeOrigin: true,
    secure: true,
  },
  '/health': {
    target: API_PROXY_TARGET,
    changeOrigin: true,
    secure: true,
  },
} as const;

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5174,
    proxy: { ...apiProxy },
  },
  preview: {
    port: 5174,
    proxy: { ...apiProxy },
  },
});
