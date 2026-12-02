import license from './upstream/LICENSE?raw';
const reference=import.meta.glob('./reference/*',{eager:true,query:'?raw',import:'default'});
const starters=import.meta.glob('./starters/*.py',{eager:true,query:'?raw',import:'default'});
const upstream=import.meta.glob('./upstream/*',{eager:true,query:'?raw',import:'default'});
const names=entries=>Object.fromEntries(Object.entries(entries).map(([path,text])=>[path.split('/').at(-1),text]));
export const REFERENCES=names(reference);
export const STARTERS={...REFERENCES,...names(starters)};
export const UPSTREAM=names(upstream);
export const FILES=Object.keys(STARTERS).sort((a,b)=>a==='runtime.py'?1:b==='runtime.py'?-1:a.localeCompare(b));
export const PROVIDED=new Set(['runtime.py','__init__.py']);
export const UPSTREAM_SHA='3f4ff2976e9fea4ffeb6fcbf69f48dcae44684a3';
export const UPSTREAM_URL='https://github.com/yiboban/MyTransformer';
export const upstreamHref=path=>`${UPSTREAM_URL}/blob/${UPSTREAM_SHA}/${path}`;
export {license};
export function workspacePath(file){return ['demo.py','corpus.txt'].includes(file)?file:'mytransformer/'+file;}
// Code drafts are authored files, not experiment settings or share-link payloads.
export const session={files:{...STARTERS},results:{}};
