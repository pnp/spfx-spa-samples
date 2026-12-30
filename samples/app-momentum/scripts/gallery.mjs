import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const file=join('assets','sample.json');
const entries=JSON.parse(readFileSync(file,'utf8'));
assert.equal(entries.length,1);
const [sample]=entries;
const [action,repository,branch='main',folder='samples/app-momentum']=process.argv.slice(2);
if(action){
  assert(action==='--target' && repository && /^[\w.-]+\/[\w.-]+$/.test(repository) &&
    /^[\w.-]+$/.test(branch) && /^[\w.-]+(?:\/[\w.-]+)*$/.test(folder) &&
    ![repository,branch,folder].some(v=>v.split('/').some(part=>part==='..'||part==='.')),
  'Usage: npm run gallery:target -- owner/repository [branch] [samples/app-momentum]');
  const root=`https://github.com/${repository}`;
  sample.name=`${repository.replace('/','-')}-${folder.split('/').pop()}`.toLowerCase();
  sample.url=`${root}/tree/${branch}/${folder}`;
  sample.downloadUrl=`https://pnp.github.io/download-partial/?url=${sample.url}`;
  for(const t of sample.thumbnails)t.url=`${root}/raw/${branch}/${folder}/assets/${t.name}`;
  for(const r of sample.references){
    if(r.url.startsWith('https://github.com/') && r.url.includes('/blob/'))
      r.url=`${root}/blob/${branch}/${folder}/${basename(r.url)}`;
  }
}
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const solution=JSON.parse(readFileSync(join('config','package-solution.json'),'utf8')).solution;
const manifest=JSON.parse(readFileSync(join('src','momentum-single-page-application.manifest.json'),'utf8'));
const metadata=Object.fromEntries(sample.metadata.map(({key,value})=>[key,value]));
assert.equal(metadata['SPFX-VERSION'],pkg.dependencies['@microsoft/sp-single-page-application-base']);
assert.equal(metadata['SAMPLE-TYPE'],`SPFx-${manifest.componentType}`);
assert.equal(sample.downloadUrl,`https://pnp.github.io/download-partial/?url=${sample.url}`);
assert.equal(sample.products[0],'SharePoint');
assert(sample.title && sample.shortDescription && sample.longDescription.length && sample.authors.length);
const images=sample.thumbnails;
assert.equal(new Set(images.map(t=>t.order)).size,images.length);
assert.equal(images.toSorted((a,b)=>a.order-b.order)[0].name,'preview.png');
assert.deepEqual(images.map(t=>t.name).sort(),readdirSync('assets').filter(n=>n.endsWith('.png')).sort());
const readme=readFileSync('README.md','utf8');
for(const t of images){
  assert(t.alt && t.type==='image' && t.url===`${sample.url.replace('/tree/','/raw/')}/assets/${t.name}`,t.name);
  const image=readFileSync(join('assets',t.name));
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert(image.readUInt32BE(16)>0 && image.readUInt32BE(20)>0);
  assert(readme.includes(`assets/${t.name}`),`Missing from README: ${t.name}`);
}
for(const image of solution.metadata.screenshotPaths){
  assert(existsSync(join('config',image)) && images.some(t=>t.name===basename(image)),image);
}
for(const r of sample.references.filter(r=>r.url.includes('/blob/'))){
  assert(r.url.startsWith(`${sample.url.replace('/tree/','/blob/')}/`) && existsSync(basename(r.url)),r.url);
}
if(action)writeFileSync(file,JSON.stringify(entries,null,2)+'\n');
console.log(`Verified ${images.length} gallery images, ${solution.metadata.screenshotPaths.length} catalog images and local reference targets.`);
console.log(`Check this future GitHub destination before publishing: ${sample.url}`);
