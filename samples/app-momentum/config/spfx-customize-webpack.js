const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const path = require('node:path');

module.exports = function (configuration) {
  const file = path.join(__dirname, '..', 'src', 'assets', 'third-party-notices.json');
  const inventory = JSON.parse(readFileSync(file, 'utf8'));
  const text = [
    inventory.description,
    ...inventory.groups.map(group => `${group.packages.join(', ')}\n\n${group.notice}`),
    `Upstream declarations without a root license file:\n${inventory.missingLicenseFiles.join('\n')}`
  ].join('\n\n');
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 20);
  configuration.plugins.push({
    apply(compiler) {
      compiler.hooks.thisCompilation.tap('MomentumNotices', compilation => {
        compilation.fileDependencies.add(file);
        compilation.hooks.processAssets.tap({
          name: 'MomentumNotices',
          stage: compiler.webpack.Compilation.PROCESS_ASSETS_STAGE_ADDITIONS
        }, () => {
          compilation.emitAsset(`momentum-third-party-notices_${hash}.txt`, new compiler.webpack.sources.RawSource(text));
        });
      });
    }
  });
};
