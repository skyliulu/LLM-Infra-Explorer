import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';
import katex from 'katex';
import {LESSONS,LESSON_IDS,validLesson,invalidateResults} from '../src/components/transformer-lab/course-model.js';
import {i18n} from '../src/components/transformer-lab/i18n.js';
import {sanitizeSettings,createShareHash,readSharedSettings} from '../src/lib/experiment-sharing.js';
import {normalizeChapterHash} from '../src/lib/chapter-routing.js';
const root=path.resolve('src/components/transformer-lab');
const readDir=name=>Object.fromEntries(fs.readdirSync(path.join(root,name)).filter(file=>file.endsWith('.py')||file==='corpus.txt').map(file=>[file,fs.readFileSync(path.join(root,name,file),'utf8')]));
const references=readDir('reference'),starters={...references,...readDir('starters')};
function keys(object){return Object.entries(object).flatMap(([key,value])=>[key,...(value&&typeof value==='object'&&!Array.isArray(value)?keys(value).map(child=>key+'.'+child):[])]).sort();}
assert.deepEqual(keys(i18n.zh),keys(i18n.en));
for(const lesson of LESSONS){assert(validLesson(lesson.id));assert(lesson.files.every(file=>Object.hasOwn(references,file)));assert(lesson.deps.every(id=>LESSON_IDS.indexOf(id)<LESSON_IDS.indexOf(lesson.id)));for(const formula of[lesson.shape,lesson.formula])katex.renderToString(formula,{throwOnError:true,strict:'error'});const copy=i18n.zh.lessons[lesson.id];assert(copy.purpose&&copy.contract&&copy.steps.length>=3&&copy.pitfall&&copy.tests);}
for(const invalid of[null,'all','demo','bad',0,{}])assert(!validLesson(invalid));
const scores=Object.fromEntries(LESSON_IDS.map(id=>[id,{passed:1,total:1}]));
assert.deepEqual(Object.keys(invalidateResults(scores,'layers.py')),['tensors','bpe','rope']);
assert.deepEqual(Object.keys(invalidateResults(scores,'attention.py')),['tensors','bpe','primitives','rope','ffn']);
assert.deepEqual(invalidateResults(scores,'runtime.py'),{});
const settings={'TransformerLab.lesson':'block'};assert.deepEqual(readSharedSettings('transformerlab',createShareHash('transformerlab',settings)),settings);assert.deepEqual(sanitizeSettings('transformerlab',{'TransformerLab.lesson':'bad','TransformerLab.files':{}}),{});
assert.equal(normalizeChapterHash('#sglangwalkthrough'),'#transformerlab');assert.equal(normalizeChapterHash('#sglangwalkthrough?section=sw-coding'),'#transformerlab?section=lab-workspace');
const upstream=JSON.parse(fs.readFileSync(path.join(root,'upstream/provenance.json'),'utf8'));
assert.equal(upstream.revision,'3f4ff2976e9fea4ffeb6fcbf69f48dcae44684a3');
for(const[file,sha]of Object.entries(upstream.files))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'upstream',file))).digest('hex'),sha,file);
const runtime=path.resolve('public/pyodide'),provenance=JSON.parse(fs.readFileSync(path.join(runtime,'provenance.json'),'utf8'));
for(const name of['numpy','regex']){const source=provenance.packages[name].source,file=source.split('/').at(-1);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(runtime,file))).digest('hex'),provenance.files[file]);}
const{loadPyodide}=await import(pathToFileURL(path.join(runtime,'pyodide.mjs')).href);
const py=await loadPyodide({indexURL:runtime+path.sep});await py.loadPackage(['numpy','regex']);
py.FS.mkdirTree('/workspace/mytransformer');py.runPython("import os,sys\nos.chdir('/workspace')\nsys.path.insert(0,'/workspace')");
py.runPython(fs.readFileSync(path.join(root,'grader.py'),'utf8'));py.globals.set('golden_json',fs.readFileSync(path.join(root,'golden.json'),'utf8'));
function mount(files){for(const[file,code]of Object.entries(files))py.FS.writeFile('/workspace/'+(['demo.py','corpus.txt'].includes(file)?file:'mytransformer/'+file),code,{encoding:'utf8'});py.runPython("for _key in list(sys.modules):\n    if _key=='mytransformer' or _key.startswith('mytransformer.'):\n        del sys.modules[_key]");}
function grade(files,stage='all'){mount(files);py.globals.set('course_stage',stage);return JSON.parse(py.runPython('json.dumps(run_course(course_stage,json.loads(golden_json)),ensure_ascii=False)'));}
const reference=grade(references);if(reference.passed!==reference.total)console.log(reference.results.filter(r=>!r.passed));assert.equal(reference.total,27);assert.equal(reference.passed,27);
assert.equal(grade(starters).passed,0,'unfinished files must fail, without reference substitution');
const mutations=[
 ['tensors','tensor_ops.py','return grouped.transpose(0, 2, 1, 3)','return grouped'],
 ['bpe','tokenizer.py','pair = min(counts, key=', 'pair = max(counts, key='],
 ['primitives','layers.py','x @ self.weight.T','x @ self.weight'],
 ['rope','rope.py','even * cos - odd * sin','even * cos + odd * sin'],
 ['attention','attention.py','/ np.sqrt(q.shape[-1])','/ q.shape[-1]'],
 ['ffn','ffn.py','silu(self.w1(x)) * self.w3(x)','silu(self.w1(x)) + self.w3(x)'],
 ['block','block.py','return x + self.ffn(self.ffn_norm(x))','return self.ffn(self.ffn_norm(x))'],
 ['lm','model.py','if temperature == 0:','if True:'],
 ['lm','model.py','output = np.concatenate([output, next_id[:, None]], axis=1)','next_id = np.argmax(logits, axis=-1)\n            output = np.concatenate([output, next_id[:, None]], axis=1)'],
 ['lm','model.py','window = output[:, -self.config.context_length:]','window = output'],
 ['lm','model.py','return self.lm_head(self.final_norm(hidden))','return self.final_norm(hidden)'],
];
for(const[stage,file,before,after]of mutations){assert(references[file].includes(before));const result=grade({...references,[file]:references[file].replace(before,after)},stage);assert(result.passed<result.total,stage+' mutation was not caught');}
const brokenDependency=grade({...references,'layers.py':starters['layers.py']},'block');assert.equal(brokenDependency.passed,0);assert(brokenDependency.results.some(r=>r.location?.file==='layers.py'),'a real dependency error should be locatable');
mount(references);const stdout=py.runPython("_output=LimitedOutput()\nwith contextlib.redirect_stdout(_output):\n    exec(compile(Path('demo.py').read_text(),'demo.py','exec'),{'__name__':'__main__'})\n_output.getvalue()");assert(stdout.includes('Decoder logits [B,T,V]:'));assert(stdout.includes('Greedy ids after 3 steps:'));
console.log(`PASS Transformer Lab: ${reference.total} forward cases including 4 pinned upstream golden fixtures; 11 algorithm mutations, unfinished/dependency failures, full demo, source/license/runtime provenance, 8 bilingual lessons and strict sharing.`);
