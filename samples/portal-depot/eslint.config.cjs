const spfx = require('@microsoft/eslint-config-spfx/lib/flat-profiles/react');

module.exports = [
  ...spfx,
  { ignores: ['sharepoint/solution/**', 'preview-dist/**'] },
  {
    files: ['**/*.ts', '**/*.tsx'],
    languageOptions: { parserOptions: { tsconfigRootDir: __dirname } }
  },
  {
    files: ['preview/**/*.ts', 'preview/**/*.tsx'],
    languageOptions: { parserOptions: { project: './preview/tsconfig.json', tsconfigRootDir: __dirname } }
  }
];
