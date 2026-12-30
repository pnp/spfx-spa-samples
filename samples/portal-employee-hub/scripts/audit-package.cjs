const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const JSZip = require('jszip');
async function main() {
  const config = require('../config/package-solution.json');
  const file = path.join(__dirname, '..', 'sharepoint', config.paths.zippedPackage);
  const buffer = fs.readFileSync(file), zip = await JSZip.loadAsync(buffer);
  const entries = Object.values(zip.files).filter(f => !f.dir);
  const js = entries.filter(f => /\.js$/i.test(f.name));
  const sizes = await Promise.all(js.map(async f => {const bytes=await f.async('nodebuffer');return {name:f.name,bytes:bytes.length,sha256:crypto.createHash('sha256').update(bytes).digest('hex')};}));
  const allText = await Promise.all(entries.filter(f=>/\.(xml|json|js)$/i.test(f.name)).map(f=>f.async('string')));
  const text = allText.join('\n');
  for(const marker of ['b2959440-8678-4d59-ac6d-538e0f84dd39','f9c26fef-fe29-46c0-9f3a-6b9e2731023f','a23f9bd8-a8a1-460f-8d71-82211fdf08f9']) if(!text.toLowerCase().includes(marker)) throw new Error(`Missing identity ${marker}`);
  for(const marker of ['127.0.0.1:5198','VISUAL FIXTURE ONLY','fixture.invalid','/review/main.tsx']) {
    if(text.includes(marker)) throw new Error(`Development-only marker found: ${marker}`);
  }
  if(!text.includes('Mike Bostock') || !text.includes('Permission is hereby granted')) throw new Error('Packaged third-party license texts are missing.');
  if(!sizes.length) throw new Error('No JavaScript found in package.');
  if(buffer.length>10*1024*1024) throw new Error('Package exceeds 10 MiB.');
  const assets = entries.filter(f => /\.(jpg|png|gif|svg|txt)$/i.test(f.name));
  const media=await Promise.all(assets.filter(f=>!f.name.endsWith('.txt')).map(async f=>{const b=await f.async('nodebuffer');return {name:f.name,bytes:b.length,hash:crypto.createHash('sha256').update(b).digest('hex')};}));
  const duplicates=media.filter((f,i)=>media.some((other,j)=>j<i&&other.hash===f.hash)).map(f=>f.name);
  if(duplicates.length) throw new Error(`Duplicate media payloads: ${duplicates.join(', ')}`);
  if(!media.some(f=>/setup_.*\.gif$/.test(f.name)) || !media.some(f=>/setup_.*\.svg$/.test(f.name))) throw new Error('Missing provisioning motion/static assets.');
  const version=require('../package.json').version;
  if(config.solution.version!==`${version}.0` || config.solution.features.some(f=>f.version!==`${version}.0`)) throw new Error('npm/solution/feature versions differ.');
  const app=zip.file('AppManifest.xml');
  if(!app) throw new Error('AppManifest.xml is missing.');
  const appXml=await app.async('string');
  const appRoot=/<App\b[^>]*>/i.exec(appXml)?.[0] || '';
  const productId=/\bProductID="([^"]+)"/i.exec(appRoot)?.[1].replace(/[{}]/g,'').toLowerCase();
  const appVersion=/\bVersion="([^"]+)"/i.exec(appRoot)?.[1];
  if(productId!==config.solution.id.toLowerCase() || appVersion!==config.solution.version) throw new Error('Actual package product identity/version differs from the solution.');
  const component=require('../src/ms-employee-hub-single-page-application.manifest.json');
  if(component.componentType!=='SinglePageApplication' || !entries.some(f=>f.name.endsWith(`SinglePageApplication_${component.id}.xml`))) throw new Error('The SPA component definition is missing or has the wrong type.');
  const report={version,solutionVersion:config.solution.version,solutionId:config.solution.id,componentId:component.id,package:path.relative(path.join(__dirname,'..'),file),bytes:buffer.length,sha256:crypto.createHash('sha256').update(buffer).digest('hex'),javascript:sizes,rawJavascriptBytes:sizes.reduce((sum,f)=>sum+f.bytes,0),mediaBytes:media.reduce((sum,f)=>sum+f.bytes,0),duplicateMedia:duplicates,assets:assets.map(f=>f.name),largestEntryWarning:sizes.some(f=>f.bytes>1024*1024)};
  const target=path.join(__dirname,'..','release-evidence.json');
  fs.writeFileSync(target,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
