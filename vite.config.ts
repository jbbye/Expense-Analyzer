import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Keep the parent-folder command convenient while the actual app remains
// organized in ./expense-analyzer.
export default defineConfig({
  root: 'expense-analyzer',
  plugins: [react()],
});
