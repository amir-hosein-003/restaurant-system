import baseConfig from './base.js';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default [
  ...baseConfig,

  {
    files: ['**/*.{js,jsx,ts,tsx}'],

    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },

    rules: {
      ...reactHooks.configs.recommended.rules,

      'react-hooks/incompatible-library': 'off',

      'react-refresh/only-export-components': 'off',
    },
  },
];