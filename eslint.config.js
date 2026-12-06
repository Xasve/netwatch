import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/', 'coverage/', '.hallmark/', 'worker.js'] },
  js.configs.recommended,
  {
    files: ['src/**'],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['scripts/**', 'test/**', '*.config.js'],
    languageOptions: { globals: globals.node },
  },
];
