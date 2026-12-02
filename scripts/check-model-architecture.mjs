import assert from 'node:assert/strict';
import fs from 'node:fs';
import katex from 'katex';
import {ARCHITECTURE,deriveArchitecture,FORMULAS} from '../src/components/model-architecture/model.js';
import {i18n} from '../src/components/model-architecture/i18n.js';
const pin='9b4e9788e4a3a731f7567338ed15d3ec549ce03b';
const base='https://raw.githubusercontent.com/deepseek-ai/DeepSeek-V3/'+pin+'/inference/';
const config=await fetch(base+'configs/config_671B.json').then(r=>{assert(r.ok);return r.json()});
const source=await fetch(base+'model.py').then(r=>{assert(r.ok);return r.text()});
for(const [local,key] of Object.entries({layers:'n_layers',denseLayers:'n_dense_layers',hidden:'dim',vocab:'vocab_size',routed:'n_routed_experts',active:'n_activated_experts',shared:'n_shared_experts'}))assert.equal(ARCHITECTURE[local],config[key]);
assert.match(source,/self\.ffn = MLP\(args\.dim, args\.inter_dim\) if layer_id < args\.n_dense_layers else MoE\(args\)/);
assert.match(source,/x = x \+ self\.attn\(self\.attn_norm\(x\), start_pos, freqs_cis, mask\)/);
assert.match(source,/x = x \+ self\.ffn\(self\.ffn_norm\(x\)\)/);
assert.match(source,/for layer in self\.layers:\s+h = layer\(h, start_pos, freqs_cis, mask\)/);
assert.match(source,/self\.norm\(h\)\[:, -1\]/);
let cases=0;
for(let layer=0;layer<config.n_layers;layer++)for(let token=0;token<3;token++)for(let expert=0;expert<4;expert++){
 const m=deriveArchitecture({layer,token,expert});assert.equal(m.moe,layer>=config.n_dense_layers);
 assert.equal(m.previous,layer===0?null:layer-1);assert.equal(m.next,layer===60?null:layer+1);
 assert.equal(m.window.length,3);assert(m.window.some(x=>x.id===layer&&x.selected));
 m.window.forEach((b,i)=>{assert.equal(b.moe,b.id>=config.n_dense_layers);assert.equal(b.selected,b.id===layer);if(i)assert.equal(b.id,m.window[i-1].id+1);});
 assert.equal(m.routes.filter(r=>r.selected).length,1);assert.equal(m.experts.filter(e=>e.active).length,2);
 for(const e of m.experts){assert.equal(e.active,m.routes[token].ids.includes(e.id));assert.deepEqual(e.tokens,m.routes.filter(r=>r.ids.includes(e.id)).map(r=>r.id));assert.equal(e.selected,e.id===expert);}
 assert.deepEqual(m.routes.map(r=>r.ids),[[0,2],[1,2],[0,3]]);cases++;
}
assert.equal(deriveArchitecture({layer:-10,token:99,expert:-5}).layer,0);
assert.equal(deriveArchitecture({layer:99}).layer,60);
assert.equal(deriveArchitecture({layer:NaN}).layer,3);
assert.deepEqual(Object.keys(i18n.zh).sort(),Object.keys(i18n.en).sort());
for(const [key,value] of Object.entries(i18n.en))assert(!/[\u3400-\u9fff]/.test(value),'Untranslated English key: '+key);
for(const formula of Object.values(FORMULAS))katex.renderToString(formula,{throwOnError:true,strict:'error'});
console.log(JSON.stringify({passed:true,cases,sourcePin:pin,sourceChecked:['config counts','Block FFN selection','ordered two residuals','sequential layers','final normalization last row'],languages:Object.keys(i18n.zh).length}));
