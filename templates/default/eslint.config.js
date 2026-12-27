const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'convex/**/_generated/*'],
  },
  {
    files: ['convex/**'],
    rules: {
      'expo/no-dynamic-env-var': 'off',
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "MemberExpression[object.object.name='components'][object.property.name='betterAuth'][property.name='adapter']",
          message:
            'Use the typed helpers in convex/authAdapter.ts. The raw adapter returns any, so callers end up guessing its shape with casts.',
        },
      ],
    },
  },
  {
    files: ['convex/authAdapter.ts'],
    rules: {
      'no-restricted-syntax': 'off',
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
