const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

const restrictedImports = (extraPaths = []) => [
  'error',
  {
    paths: [
      {
        name: 'react-native',
        importNames: ['ActivityIndicator', 'Animated', 'Button', 'FlatList', 'Image', 'KeyboardAvoidingView', 'Modal', 'Pressable', 'SafeAreaView', 'ScrollView', 'SectionList', 'Switch', 'Text', 'TextInput', 'TouchableHighlight', 'TouchableOpacity', 'TouchableWithoutFeedback', 'View'],
        message: 'Screens are native on iPhone and Android. Use @expo/ui inside a Host, or the components in src/components/ui.',
      },
      {
        name: 'expo-router',
        importNames: ['Redirect'],
        message: 'resolveAppGate decides which screens open. Put the screen under a Stack.Protected guard in src/app/(app)/_layout.tsx.',
      },
      ...['expo-sqlite/kv-store', '@react-native-async-storage/async-storage'].map((name) => ({
        name,
        message: 'Use createStorage and useStore from src/lib/storage.ts.',
      })),
      ...extraPaths,
    ],
    patterns: [{ group: ['@react-navigation/*'], message: 'Import from expo-router.' }],
  },
];

const unlabeledIcon = {
  selector:
    "JSXOpeningElement[name.name='Image']:has(> JSXAttribute[name.name='systemName']):not(:has(Identifier[name=/^accessibility(Hidden|Label)$/])):not(JSXElement:has(> JSXOpeningElement:has(Identifier[name='accessibilityHidden'])) JSXOpeningElement)",
  message: 'VoiceOver reads this icon aloud. Add accessibilityHidden(true) if it is decorative, or accessibilityLabel if it is not.',
};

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
  {
    files: ['src/**'],
    rules: {
      'no-restricted-imports': restrictedImports([
        {
          name: '@expo/ui/swift-ui/modifiers',
          importNames: ['font'],
          message: 'Use useDynamicFont() from src/lib/dynamic-font.ts, so text gets the app font and scales with Dynamic Type.',
        },
      ]),
      'no-restricted-syntax': ['error', unlabeledIcon],
    },
  },
  {
    files: ['src/lib/dynamic-font.ts', 'src/widgets/**'],
    rules: {
      'no-restricted-imports': restrictedImports(),
    },
  },
  {
    files: ['src/app/**'],
    ignores: ['src/app/+native-intent.tsx'],
    rules: {
      'no-restricted-syntax': [
        'error',
        unlabeledIcon,
        {
          selector: 'Program:not(:has(ExportDefaultDeclaration, ExportSpecifier[exported.name="default"]))',
          message: 'Every file in src/app is a screen or a layout. Put other code in src/components, src/hooks or src/lib.',
        },
      ],
    },
  },
]);
