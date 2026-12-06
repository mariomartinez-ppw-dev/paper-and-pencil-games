import js from '@eslint/js';
import globals from 'globals';

export default [
  {
    ignores: ['dist/**', 'output/playwright/**'],
  },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ['public/sw.js'],
    languageOptions: {
      globals: {
        ...globals.serviceworker,
        __BUILD_FILES__: 'readonly',
      },
    },
  },
  {
    files: ['scripts/**/*.js', 'test/**/*.js', 'vite.config.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
];
