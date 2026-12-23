import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // The API only accepts known origins, so fail loudly rather than move to another port.
  server: { port: 5173, strictPort: true },
});
