const spfx = require('@microsoft/eslint-config-spfx/lib/flat-profiles/react');

module.exports = [
  ...spfx,
  { ignores: ['sharepoint/solution/**'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parserOptions: { tsconfigRootDir: __dirname } }
  },
  {
    files: ['ux-review/**/*.ts', 'ux-review/**/*.tsx'],
    languageOptions: { parserOptions: { project: './ux-review/tsconfig.json' } }
  }
];
