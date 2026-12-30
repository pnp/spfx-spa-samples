const spfx = require('@microsoft/eslint-config-spfx/lib/flat-profiles/react');

module.exports = [
  ...spfx,
  { ignores: ['sharepoint/solution/**', 'review/**', 'tests/**', 'playwright.config.ts', 'vite.config.ts'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parserOptions: { tsconfigRootDir: __dirname } },
    rules: {
      // ETags/leases protect writes; serialized UI guards are mutable ref properties.
      'require-atomic-updates': ['error', { allowProperties: true }],
      'no-void': ['error', { allowAsStatement: true }]
    }
  }
];
