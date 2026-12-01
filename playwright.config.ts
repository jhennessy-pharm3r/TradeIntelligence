import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'*.spec.ts',outputDir:'test-results',retries:0,
  use:{baseURL:'http://127.0.0.1:4173',launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:undefined,screenshot:'only-on-failure'},
  webServer:{command:'npm exec vite preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173',reuseExistingServer:false}
});
