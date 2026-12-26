import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base so the build works from any sub-folder (e.g. /react-app/).
export default defineConfig({ base: './', plugins: [react()] });
