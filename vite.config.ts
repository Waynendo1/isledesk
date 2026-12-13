import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths let the same build run at a domain root or under a
  // GitHub Pages project path such as /isledesk/.
  base: './',
  plugins: [react()],
  test: { include: ['tests/**/*.test.ts'] },
});