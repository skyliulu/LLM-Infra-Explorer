import {SGLANG_FUNCTIONS} from './sglang-functions.js';

// Exact source lines; gaps are explicit and long lines wrap only in presentation.
export function getSGLangExcerpt(id, range) {
  const source = SGLANG_FUNCTIONS[id];
  const ranges = id === 'rope-init' ? [[111,114],[129,129]]
    : id === 'type-yarn' ? [[593,594],[604,612]]
    : id === 'rope-native' ? [[235,236],[242,244],[251,253]]
    : id === 'rope-cuda' ? [[326,332],[338,338]]
    : id === 'rope-freq' ? [[149,157]]
    : id === 'linear-apply' ? [[143,143]]
    : id === 'qkv-init' ? [[824,834]]
    : [range];
  const original = source.code.split('\n');
  const selected = ranges.flatMap(([start,end]) => Array.from({length:end-start+1},(_,i)=>({number:start+i,text:original[start+i-source.start]})));
  const indent = Math.min(...selected.filter(line=>line.text.trim()).map(line=>line.text.match(/^ */)[0].length));
  return ranges.flatMap(([start,end],index)=>[
    ...(index ? [{number:null,text:'…'}] : []),
    ...Array.from({length:end-start+1},(_,i)=>({number:start+i,text:original[start+i-source.start].slice(indent)})),
  ]);
}
