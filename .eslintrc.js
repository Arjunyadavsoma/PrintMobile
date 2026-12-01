module.exports = {
  root: true,
  extends: '@react-native',
  globals: {
    globalThis: 'readonly',
  },
  rules: {
    'react-native/no-inline-styles': 'off',
    // Tab-bar icon render props are the standard react-navigation pattern.
    'react/no-unstable-nested-components': ['error', {allowAsProps: true}],
  },
};
