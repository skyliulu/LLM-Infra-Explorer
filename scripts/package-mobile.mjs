import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {zipSync, strToU8} from 'fflate';

const root=path.resolve('dist');
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');
function walk(dir){return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]);}
const files=walk(root).filter(f=>!['mobile-content.zip','version.json','release.json'].includes(path.relative(root,f))).sort();
const inputs=Object.fromEntries(files.map(f=>[path.relative(root,f).split(path.sep).join('/'),fs.readFileSync(f)]));
inputs['index.html']=Buffer.from(inputs['index.html'].toString().replace(/<meta name="llm-infra-build"[^>]*>/g,''));
const id=digest(Object.entries(inputs).map(([name,data])=>`${name}:${digest(data)}`).join('\n')).slice(0,20);
let commit='local';try{commit=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim();}catch{}
const builtAt=new Date().toISOString();
const html=inputs['index.html'].toString().replace(/<meta name="llm-infra-build"[^>]*>/g,'');
inputs['index.html']=strToU8(html.replace('</head>',`<meta name="llm-infra-build" content="${id}" /></head>`));
const hashes=Object.fromEntries(Object.entries(inputs).map(([name,data])=>[name,digest(data)]));
const release={schema:1,id,commit,builtAt,files:hashes};
inputs['release.json']=strToU8(JSON.stringify(release));
const zip=zipSync(Object.fromEntries(Object.entries(inputs).map(([name,data])=>[name,[data,{mtime:new Date('2026-01-01T00:00:00Z')}]])),{level:6});
const manifest={schema:1,minShellVersion:1,id,commit,builtAt,bundle:'mobile-content.zip',sha256:digest(zip),bytes:zip.length,unpackedBytes:Object.values(inputs).reduce((n,b)=>n+b.length,0),fileCount:Object.keys(inputs).length};
fs.writeFileSync(path.join(root,'index.html'),inputs['index.html']);
fs.writeFileSync(path.join(root,'release.json'),inputs['release.json']);
fs.writeFileSync(path.join(root,'mobile-content.zip'),zip);
fs.writeFileSync(path.join(root,'version.json'),JSON.stringify(manifest,null,2)+'\n');
console.log(`Offline content ${id}: ${manifest.fileCount} files, ${(zip.length/1048576).toFixed(1)} MiB, SHA256 ${manifest.sha256}`);
