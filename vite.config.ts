import { defineConfig } from 'vite';

// No local server is used on this PC (owner's rule: the web app goes to GitHub Pages, the phone gets the APK).
export default defineConfig({
  base: './',
  // the GitHub build's number (WP_BUILD_NUMBER: the public repository's commit count, as the release tag build-<n>;
  // both workflows set it), shown on the title; '' for a build made on the PC
  define: { __BUILD__: JSON.stringify(process.env.WP_BUILD_NUMBER ?? '') },
  build: { target: 'es2022', chunkSizeWarningLimit: 1500 },
});
