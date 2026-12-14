import {readdir,readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';

async function javascriptFiles(directory){
  const entries=await readdir(new URL(`../${directory}/`,import.meta.url),{withFileTypes:true});
  return entries.filter(entry=>entry.isFile()&&entry.name.endsWith('.js')).map(entry=>`${directory}/${entry.name}`);
}
const files=[...await javascriptFiles('src'),...await javascriptFiles('public')];
for(const file of files){
  const result=spawnSync(process.execPath,['--check',file],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
  if(result.status!==0)throw new Error(`${file}\n${result.stderr}`);
}
console.log(`Static JavaScript syntax check passed for ${files.length} files.`);


const wrangler=await readFile(new URL('../wrangler.jsonc',import.meta.url),'utf8');
if(!/"ENVIRONMENT"\s*:\s*"production"/.test(wrangler))throw new Error('wrangler.jsonc must declare ENVIRONMENT=production at top level');
if(/"ENVIRONMENT"\s*:\s*"preview"/.test(wrangler))throw new Error('wrangler.jsonc must not ship preview environment flags to production');
for(const endpoint of ['/llms.txt','/llms.en.txt','/llms.gr.txt','/llms.es.txt','/llms.el.txt']){
  if(!wrangler.includes(`"${endpoint}"`))throw new Error(`wrangler assets.run_worker_first missing ${endpoint}`);
}

const previewConfig=await readFile(new URL('../wrangler.preview.jsonc',import.meta.url),'utf8');
if(!/"ENVIRONMENT"\s*:\s*"preview"/.test(previewConfig))throw new Error('wrangler.preview.jsonc must declare ENVIRONMENT=preview');
if(/"ENVIRONMENT"\s*:\s*"production"/.test(previewConfig))throw new Error('wrangler.preview.jsonc must not declare production environment flags');

const previewWorkflow=await readFile(new URL('../.github/workflows/preview.yml',import.meta.url),'utf8');
if(/CLOUDFLARE_.*TOKEN|wrangler\s+(deploy|versions|d1)/.test(previewWorkflow))throw new Error('Preview CI must be read-only and must not use a runtime credential');

const deployWorkflow=await readFile(new URL('../.github/workflows/deploy.yml',import.meta.url),'utf8');
if(!deployWorkflow.includes('versions upload --config wrangler.interactive.json'))throw new Error('Staging must upload the public Worker without deploying');
if(/wrangler\s+(deploy|d1)|secrets\.CLOUDFLARE_API_TOKEN/.test(deployWorkflow))throw new Error('Staging must not deploy, migrate, or use the old credential');
console.log('Read-only CI and public Worker staging separation audit passed.');
