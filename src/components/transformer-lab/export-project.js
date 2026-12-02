import {zipSync,unzipSync,strToU8,strFromU8} from 'fflate';
import {FILES,REFERENCES,PROVIDED,UPSTREAM,UPSTREAM_SHA,workspacePath,license} from './project';
import grader from './grader.py?raw';
import golden from './golden.json';
const README=`# Transformer Lab — browser NumPy edition\n\nAdapted from yiboban/MyTransformer at ${UPSTREAM_SHA}, MIT.\nThe upstream assignment provides TODO scaffolds, not the completed answers here.\nCompleted NumPy references and forward-only tests were added by LLM Infra Explorer.\n\nPython 3.10+\n  python -m pip install -r requirements.txt\n  python run_tests.py --stage all\n  python demo.py\n\nStages: tensors, bpe, primitives, rope, attention, ffn, block, lm.\nThis edition has no autograd/optimizer/GPU support and recomputes the context in generation.\nThe upstream PyTorch project and its gradient/training tests are at:\nhttps://github.com/yiboban/MyTransformer/tree/${UPSTREAM_SHA}\n\nSee licenses/MyTransformer-LICENSE.txt for the preserved MIT notice.\n`;
const RUNNER=`import argparse,json\nfrom pathlib import Path\nfrom course_grader import run_course\np=argparse.ArgumentParser()\np.add_argument('--stage',default='all')\na=p.parse_args()\nr=run_course(a.stage,json.loads(Path('golden.json').read_text()))\nfor t in r['results']:\n    print(('PASS' if t['passed'] else 'FAIL')+' '+t['name'])\n    if t['error']: print(t['error'])\nprint(str(r['passed'])+'/'+str(r['total']))\nraise SystemExit(0 if r['passed']==r['total'] else 1)\n`;
export function exportProject(files,reference=false){
 const entries={
  '.transformer-lab.json':strToU8(JSON.stringify({format:'llm-infra-transformer-lab',version:1,files:FILES})),
  'README.md':strToU8(README),'requirements.txt':strToU8('numpy>=1.26\nregex>=2024.5.15\n'),
  'run_tests.py':strToU8(RUNNER),'course_grader.py':strToU8(grader),'golden.json':strToU8(JSON.stringify(golden)),
  'licenses/MyTransformer-LICENSE.txt':strToU8(license),
 };
 for(const file of FILES)entries[workspacePath(file)]=strToU8(files[file]);
 for(const[file,code]of Object.entries(UPSTREAM))if(file.endsWith('.py')||file==='ASSIGNMENT.md')entries['upstream-pytorch/'+file]=strToU8(code);
 const blob=new Blob([zipSync(entries,{level:6})],{type:'application/zip'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=reference?'transformer-lab-reference.zip':'transformer-lab-project.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export async function importProject(file){
 if(!file||file.size>2000000)throw new Error('Project ZIP is too large');
 const allowed=new Set(['.transformer-lab.json',...FILES.map(workspacePath)]);
 const entries=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:item=>allowed.has(item.name)&&item.originalSize<700000});
 const manifest=JSON.parse(strFromU8(entries['.transformer-lab.json']||new Uint8Array()));
 const names=Array.isArray(manifest.files)?manifest.files:Object.keys(manifest.files||{});
 if(manifest.format!=='llm-infra-transformer-lab'||manifest.version!==1||names.length!==FILES.length||!FILES.every(name=>names.includes(name)))throw new Error('Invalid project manifest');
 let size=0;const files={};
 for(const key of FILES){const bytes=entries[workspacePath(key)];if(!bytes)throw new Error('Missing project source');const value=strFromU8(bytes);if(value.length>200000)throw new Error('Invalid project file');size+=value.length;if(PROVIDED.has(key)&&value!==REFERENCES[key])throw new Error('Provided files differ');files[key]=value;}
 if(size>600000)throw new Error('Project is too large');
 return files;
}
