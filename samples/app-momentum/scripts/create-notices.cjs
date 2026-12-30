const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..');
if (!process.env.npm_execpath) throw new Error('Generate notices through npm run build or npm test.');
const directories = [...new Set(execFileSync(process.execPath, [
  process.env.npm_execpath, 'ls', '--omit=dev', '--all', '--parseable'
], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
  .trim().split(/\r?\n/).filter(Boolean))]
  .filter(directory => path.relative(root, directory) !== '').sort();
if (!directories.length) throw new Error('No installed production dependencies were found; run npm ci.');
const groups = new Map();
const missing = [];
for (const directory of directories) {
  const manifestPath = path.join(directory, 'package.json');
  if (!fs.existsSync(manifestPath)) throw new Error(`Missing installed dependency: ${directory}`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const files = fs.readdirSync(directory).filter(name => /^(licen[cs]e|copying)(\.(txt|md))?$/i.test(name)).sort();
  if (!files.length) {
    missing.push(`${manifest.name}@${manifest.version} (${manifest.license || 'license not declared'})`);
    continue;
  }
  const notice = files.map(file => fs.readFileSync(path.join(directory, file), 'utf8').trim()).join('\n\n');
  const group = groups.get(notice) || { packages: [], notice };
  group.packages.push(`${manifest.name}@${manifest.version}`);
  groups.set(notice, group);
}
const result = {
  description: 'License texts from installed production dependencies. This attribution inventory is a superset of the tree-shaken packaged code; SharePoint-provided framework modules remain governed by their own terms.',
  groups: [...groups.values()].map(group => ({ ...group, packages: [...new Set(group.packages)].sort() })),
  missingLicenseFiles: missing
};
fs.writeFileSync(path.join(root, 'src', 'assets', 'third-party-notices.json'), JSON.stringify(result, null, 2) + '\n');
console.log(`Collected ${result.groups.length} distinct production license texts.`);
if (missing.length) console.log(`Recorded ${missing.length} upstream license declarations without a root license file; these are disclosed alongside the notices.`);
