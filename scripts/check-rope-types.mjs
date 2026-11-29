import fs from 'node:fs';import assert from 'node:assert/strict';import katex from 'katex';
import{ROPE_TYPES,TYPES_DEFAULTS,TYPES_DIM,TYPES_L0,TYPES_BASE,TYPE_FORMULAS,deriveRoPETypes,validRoPETypesConfig,normalizeRoPETypesConfig}from'../src/components/rope/types-model.js';
const near=(a,b)=>assert(Math.abs(a-b)<1e-10*Math.max(1,Math.abs(b)),`${a} != ${b}`);let cases=0;
for(const type of ROPE_TYPES)for(const factor of [1,2,4,8])for(const table of ['short','long'])for(let pair=0;pair<8;pair++)for(const gap of [0,1,6,8192,32768]){
 const m=deriveRoPETypes({type,factor,table,pair,gap});assert(validRoPETypesConfig(m.config));assert.equal(m.rows.length,8);assert(m.rows.every(r=>r.ratio>0&&r.ratio<=1+1e-12&&Number.isFinite(r.angle)));near(Math.hypot(...m.q),m.amplitude);near(Math.hypot(...m.k),m.amplitude);near(m.q[0]*m.k[0]+m.q[1]*m.k[1],m.selected.score);near(m.cacheRows[0].cos,m.amplitude);near(m.cacheRows[0].sin,0);
 if(type==='default'||factor===1){near(m.amplitude,1);m.rows.forEach(r=>near(r.scaled,r.frequency));}
 if(type==='linear')m.rows.forEach(r=>near(r.ratio,1/factor));
 if(type==='dynamic'){near(m.rows[0].ratio,1);near(m.rows[7].ratio,1/(factor*factor-factor+1));}
 if(type==='yarn'){assert.equal(m.yarnLow,3);assert.equal(m.yarnHigh,7);m.rows.slice(0,4).forEach(r=>near(r.ratio,1));near(m.rows[7].ratio,1/factor);near(m.amplitude,1+.1*Math.log(factor));}
 if(type==='llama3'){m.rows.slice(0,6).forEach(r=>near(r.ratio,1));near(m.rows[7].ratio,1/factor);assert(m.rows[6].ratio>=1/factor&&m.rows[6].ratio<=1);}
 if(type==='longrope'){near(m.amplitude,Math.sqrt(1+Math.log(factor)/Math.log(TYPES_L0)));m.rows.forEach((r,i)=>near(r.ratio,1/m.rescaleFactors[i]));if(table==='short')m.rows.forEach(r=>near(r.ratio,1));else{near(m.rows[0].ratio,1);near(m.rows[7].ratio,1/factor);assert.deepEqual(m.configPreview.long_factor,m.longFactors);}}
 cases++;
}
near(deriveRoPETypes({type:'yarn',factor:8}).amplitude,1.2079441541679836);near(deriveRoPETypes({type:'longrope',factor:8}).amplitude,Math.sqrt(16/13));
for(const bad of [{...TYPES_DEFAULTS,type:'learned'},{...TYPES_DEFAULTS,factor:0},{...TYPES_DEFAULTS,pair:8},{...TYPES_DEFAULTS,gap:NaN},{...TYPES_DEFAULTS,table:'auto'},{...TYPES_DEFAULTS,playing:true}])assert(!validRoPETypesConfig(bad));assert(validRoPETypesConfig(normalizeRoPETypesConfig({type:'bad',pair:Infinity,gap:-2,extra:true})));
for(const f of Object.values(TYPE_FORMULAS))katex.renderToString(f,{throwOnError:true});
const jsx=fs.readFileSync(new URL('../src/components/rope/RoPETypes.jsx',import.meta.url),'utf8'),copy=Function('return '+jsx.match(/export const i18n = ([\s\S]*?);\nconst SOURCE_STAGES/)[1])();assert.deepEqual(Object.keys(copy.zh).sort(),Object.keys(copy.en).sort());for(const [lang,strings]of Object.entries(copy))for(const [key,value]of Object.entries(strings))assert(typeof value==='string'&&value.length,lang+key);
const flag=process.argv.indexOf('--fixtures');if(flag>=0){const fixtures=[];for(const type of ROPE_TYPES)for(const factor of [1,2,4,8])for(const table of ['short','long']){const m=deriveRoPETypes({type,factor,table});fixtures.push({type,factor,table,dim:TYPES_DIM,base:TYPES_BASE,length:TYPES_L0,frequencies:m.rows.map(r=>r.scaled),amplitude:m.amplitude,longFactors:m.longFactors,shortFactors:m.shortFactors});}fs.writeFileSync(process.argv[flag+1],JSON.stringify(fixtures,null,2));}
console.log(`PASS RoPE types: ${cases} configurations, independent band/amplitude anchors, cache/geometry/identity boundaries, strict config, ${Object.keys(copy.zh).length} bilingual keys and math.`);
