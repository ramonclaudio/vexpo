// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'convex/_generated/*'],
  },
  {
    files: ['convex/**'],
    rules: {
      'expo/no-dynamic-env-var': 'off',
    },
  },
]);
