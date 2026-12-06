import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/soulbound-tactical-card-arena/' : '/',
  plugins: [react()],
  server: { port: 5173 },
}));
