import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // CodeSandbox serves the preview from https://<id>-5173.csb.app, a host Vite rejects by default.
  server: { allowedHosts: ['.csb.app'] },
});
