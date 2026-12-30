import { execFile } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterEach, expect, it } from 'vitest';
import { findWritingViolations, validateWritingStyle } from '../../scripts/validate-writing-style.mjs';

const execute = promisify(execFile);
const directories = [];
afterEach(async () => {
  for (const directory of directories.splice(0)) await rm(directory, { recursive: true, force: true });
});

it('rejects literal and HTML-encoded em dashes while allowing ordinary punctuation', () => {
  const variants = [String.fromCodePoint(0x2014), ...['mdash;', '#8212;', '#x2014;'].map(entity => '&' + entity)];
  for (const punctuation of variants) {
    expect(findWritingViolations(`First line.\nTooling${punctuation}not a closed language.`)).toEqual([2]);
  }
  expect(findWritingViolations('Standard tooling, editable source. No closed language - no lock-in.')).toEqual([]);
});

it('checks authored files, ignores dependency output, and reports violations without changing text', async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'spa-writing-'));
  directories.push(root);
  await execute('git', ['init', '--quiet', root]);
  await mkdir(path.join(root, 'node_modules'));
  await writeFile(path.join(root, '.gitignore'), 'node_modules/\n');
  const original = `# Introduction\nStandard tooling${String.fromCodePoint(0x2014)}editable output.\n`;
  const file = path.join(root, 'README.md');
  await writeFile(file, original);
  await writeFile(path.join(root, 'node_modules', 'ignored.md'), original);
  await expect(validateWritingStyle({ repositoryRoot: root })).rejects.toThrow('README.md:2');
  expect(await readFile(file, 'utf8')).toBe(original);
  await writeFile(file, '# Introduction\nStandard tooling. Editable output.\n');
  await expect(validateWritingStyle({ repositoryRoot: root })).resolves.toEqual({ fileCount: 1 });
});
