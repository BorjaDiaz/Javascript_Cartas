'use strict';

const { defineConfig } = require('@playwright/test');

/*
 * Pruebas de extremo a extremo: abren index.html de verdad en Chrome (sin servidor).
 * Primera vez: npx playwright install chromium
 * Si ya tienes Chrome y prefieres usarlo: CHROME_PATH=/ruta/a/chrome npm run test:e2e
 */
module.exports = defineConfig({
  testDir: 'tests/e2e',
  reporter: 'list',
  use: {
    launchOptions: process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {},
  },
});
