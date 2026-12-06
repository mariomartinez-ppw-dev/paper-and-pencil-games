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
    files: ['scripts/**/*.{js,mjs}', 'test/**/*.js', 'vite.config.js'],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    files: ['scripts/playwright/hex-qa-flow.mjs'],
    languageOptions: {
      globals: globals.browser,
    },
  },
];
