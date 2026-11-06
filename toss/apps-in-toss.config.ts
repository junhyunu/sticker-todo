import { defineConfig } from '@apps-in-toss/web-framework/config';

export default defineConfig({
  appName: 'todaydo',
  permissions: [],
  navigationBar: {
    withBackButton: true,
    withTitle: true,
    theme: 'light',
  },
  webView: {
    bounces: false,
    overScrollMode: 'never',
  },
  webBundleDir: 'dist',
});
