import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const textFile = /\.(?:astro|cjs|css|html|js|json|jsonc|jsx|md|mdx|mjs|ps1|scss|svg|ts|tsx|txt|ya?ml)$/i;
const prohibited = /\u2014|&(?:mdash|#(?:0*8212|x0*2014));/i;

export function findWritingViolations(text) {
  return text.split(/\r?\n/).flatMap((line, index) => prohibited.test(line) ? [index + 1] : []);
}

export async function validateWritingStyle({ repositoryRoot }) {
  const { stdout } = await execute('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
    cwd: repositoryRoot, encoding: 'utf8',
  });
  const files = [...new Set(stdout.split('\0').filter(filename => textFile.test(filename)))];
  const violations = [];
  for (const filename of files) {
    const text = await readFile(path.join(repositoryRoot, filename), 'utf8');
    for (const line of findWritingViolations(text)) violations.push(`${filename}:${line}`);
  }
  if (violations.length) {
    throw new Error(`Em dashes are not allowed in authored text. Use ordinary punctuation or ASCII hyphens:\n${violations.join('\n')}`);
  }
  return { fileCount: files.length };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const result = await validateWritingStyle({ repositoryRoot });
  console.log(`Writing style validated for ${result.fileCount} text files.`);
}
