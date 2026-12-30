const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const lock = require('../package-lock.json');
const groups = new Map();
const missing = [];
for (const [location, record] of Object.entries(lock.packages)) {
  if (!location || record.dev) continue;
  const directory = path.join(root, ...location.split('/'));
  if (!fs.existsSync(directory) && record.optional) continue;
  const manifestPath = path.join(directory, 'package.json');
  if (!fs.existsSync(manifestPath)) throw new Error(`Missing installed dependency: ${location}`);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const files = fs.readdirSync(directory).filter(name => /^(licen[cs]e|copying)(\.(txt|md))?$/i.test(name));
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
