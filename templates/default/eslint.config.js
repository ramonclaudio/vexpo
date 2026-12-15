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
  {
    rules: {
      'no-restricted-globals': [
        'error',
        {
          name: 'localStorage',
          message:
            'Use createStorage and useStore from src/lib/storage.ts, or clearStorage(). Direct localStorage calls leave its in-memory cache stale.',
        },
      ],
    },
  },
  {
    files: ['src/lib/storage.ts'],
    rules: {
      'no-restricted-globals': 'off',
    },
  },
]);
