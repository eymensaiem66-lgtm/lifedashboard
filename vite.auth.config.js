import { defineConfig } from 'vite';
export default defineConfig({ publicDir: false, build: { outDir: 'electron/auth', emptyOutDir: true, lib: { entry: 'electron/auth-page.js', formats: ['iife'], name: 'LDAuth', fileName: () => 'auth.js' } } });
