import fs from 'node:fs';
import path from 'node:path';
const from=path.resolve('dist'),to=path.resolve('android/app/src/main/assets/site');
if(!fs.existsSync(path.join(from,'version.json')))throw Error('Run npm run build first');
fs.rmSync(to,{recursive:true,force:true});fs.mkdirSync(to,{recursive:true});
fs.cpSync(from,to,{recursive:true,filter:f=>path.basename(f)!=='mobile-content.zip'});
console.log(`Bundled the complete course in ${to}`);
