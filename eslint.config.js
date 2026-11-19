// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // design-system/, design-canvas/는 디자인 시스템·목업의 사본이라 검사하지 않는다.
    ignores: ['dist/*', 'design-system/**', 'design-canvas/**'],
  },
]);
