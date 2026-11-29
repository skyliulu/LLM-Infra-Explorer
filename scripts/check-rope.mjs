import {deriveRoPECalculation,ROPE_PROJECTION_DEFAULTS,validRoPEProjectionConfig} from '../src/components/rope/calculation-model.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import katex from 'katex';
import { BASE, HEAD_DIM, FREQUENCIES, ROPE_DEFAULTS, FORMULAS, rotate, dot, norm, applyRoPE, deriveRoPEModel, normalizeRoPEConfig, validRoPEConfig, vectorTex, pairTex, softmax } from '../src/components/rope/model.js';
const close = (a, b, message) => assert(Math.abs(a - b) < 1e-10, `${message}: ${a} != ${b}`);
const vectorClose = (a, b, message) => a.forEach((v, i) => close(v, b[i], message));
// Independent polar-coordinate oracle: not the matrix implementation under test.
function polarRotate([x, y], angle) { const radius = Math.hypot(x, y), phase = Math.atan2(y, x) + angle; return [radius * Math.cos(phase), radius * Math.sin(phase)]; }
let cases = 0;
for (let x = -3; x <= 4; x++) for (let y = -3; y <= 4; y++) for (const degrees of [-180, -90, -30, 0, 30, 90, 180]) {
  const a = degrees * Math.PI / 180, v = [x, y], result = rotate(v, a);
  vectorClose(result, polarRotate(v, a), 'Polar oracle');
  vectorClose(result, rotate([x, 0], a).map((value, i) => value + rotate([0, y], a)[i]), 'Linearity');
  vectorClose(rotate(result, -a), v, 'Inverse / transpose'); close(norm(result), norm(v), 'Norm'); cases++;
}
vectorClose(rotate([3, 2], Math.PI / 2), [-2, 3], 'Quarter-turn fixture');
assert.equal(BASE, 10000); assert.equal(HEAD_DIM, 8); assert.deepEqual(FREQUENCIES, [1, .1, .01, .001]);
for (const content of ['aligned', 'mixed', 'opposite']) for (let position = 0; position <= 16; position++) for (let gap = 0; gap <= 12; gap++) for (const shift of [0, 3, 32]) {
  const model = deriveRoPEModel({ content, position, gap, shift });
  close(model.positions.raw, model.positions.shiftedRaw, 'Translation invariant');
  close(model.positions.raw, model.positions.relativeRaw, 'Relative operator identity');
  close(norm(model.positions.q), norm(model.positions.qRotated), 'Head norm');
  const phases = content === 'aligned' ? [0, 0, 0, 0] : content === 'opposite' ? [Math.PI, Math.PI, Math.PI, Math.PI] : [Math.PI / 3, -Math.PI / 2, Math.PI / 4, -Math.PI / 6];
  close(model.positions.raw, FREQUENCIES.reduce((sum, frequency, i) => sum + Math.cos(phases[i] + gap * frequency), 0), 'Independent trigonometric score');
  cases++;
}
for (const distance of [0, 6, 63, 628, 6283, 8192]) for (const content of ['aligned', 'mixed', 'opposite']) {
  const model = deriveRoPEModel({ distance, content });
  close(model.frequencyRaw, dot(model.positions.q, applyRoPE(model.positions.k, distance)), 'All pairs contribute');
  model.frequencies.forEach((row, i) => { close(row.period, 2 * Math.PI / FREQUENCIES[i], 'Period'); close(row.turns, distance / row.period, 'Turns'); });
}
const nearReturn = deriveRoPEModel({distance:6});
assert(nearReturn.frequencies[0].contribution > .95 && nearReturn.frequencies[1].contribution < .83, 'A fast near-return is not a return for slower pairs');
const farther = deriveRoPEModel({distance:6}), middle = deriveRoPEModel({distance:3});
assert(farther.frequencyRaw > middle.frequencyRaw, 'Total score is not monotonic in distance');
for (const attentionRoPE of [false, true]) for (const attentionContent of ['mixed', 'aligned']) {
  const model = deriveRoPEModel({attentionRoPE, attentionContent}), {rows, q, output} = model.attention;
  close(rows.reduce((sum, row) => sum + row.weight, 0), 1, 'Softmax sums to one');
  const directScores = rows.map(row => dot(q, row.rotatedKey) / Math.sqrt(8));
  const denominator = directScores.reduce((sum, score) => sum + Math.exp(score), 0);
  rows.forEach((row, i) => { close(row.score, directScores[i], 'Scaled score'); close(row.weight, Math.exp(directScores[i])/denominator, 'Independent softmax'); assert(row.token <= model.attention.queryPosition); });
  close(output, rows.reduce((sum, row) => sum + row.value * Math.exp(row.score)/denominator, 0), 'Weighted V');
  if (!attentionRoPE && attentionContent === 'aligned') rows.forEach(row => { close(row.raw, 4, 'Identical content baseline'); close(row.weight, 1/6, 'Uniform baseline'); });
}
vectorClose(softmax([1000,1000]), [.5,.5], 'Stable softmax');
assert(validRoPEConfig({...ROPE_DEFAULTS}));
for (const bad of [{...ROPE_DEFAULTS, angle:NaN},{...ROPE_DEFAULTS,x:9},{...ROPE_DEFAULTS,position:.5},{...ROPE_DEFAULTS,distance:8193},{...ROPE_DEFAULTS,playing:true},{...ROPE_DEFAULTS,content:'unknown'}]) assert(!validRoPEConfig(bad));
assert(validRoPEConfig(normalizeRoPEConfig({x:Infinity,angle:999,shift:-4,distance:NaN,unexpected:true})));
for(const input of ['base','contrast'])for(let query=0;query<4;query++)for(const shift of [0,7,32])for(const head of [0,1])for(let key=0;key<4;key++){
 const config={input,query,shift};assert(validRoPEProjectionConfig(config));const {inspection}=deriveRoPECalculation(config,head,key);
 for(const pair of [inspection.q,inspection.k]){const [x,y]=pair.input,a=pair.position;close(pair.rotated[0],Math.hypot(x,y)*Math.cos(Math.atan2(y,x)+a),'Moved actual-Q/K polar x');close(pair.rotated[1],Math.hypot(x,y)*Math.sin(Math.atan2(y,x)+a),'Moved actual-Q/K polar y');}
}
for(const bad of [{...ROPE_PROJECTION_DEFAULTS,query:4},{...ROPE_PROJECTION_DEFAULTS,shift:1.5},{...ROPE_PROJECTION_DEFAULTS,input:'bad'},{...ROPE_PROJECTION_DEFAULTS,head:1}])assert(!validRoPEProjectionConfig(bad));
const source=fs.readFileSync(new URL('../src/components/RoPE.jsx',import.meta.url),'utf8');
const content=source.match(/export const i18n = ([\s\S]*?);\n\nfunction Range/)[1];
const copy=Function(`return (${content})`)();
assert.deepEqual(Object.keys(copy.zh).sort(), Object.keys(copy.en).sort());
for (const text of [...Object.values(FORMULAS),vectorTex([3,2]),pairTex([1,0])]) katex.renderToString(text,{throwOnError:true});
assert(vectorTex([3,2]).includes(String.fromCharCode(92,92)), 'Numeric column vectors have real LaTeX row separators');
assert(!source.includes('})String.raw'), 'No literal template helper inside numeric formulas');
console.log(`PASS RoPE: ${cases} independent rotation/position cases; inverse, norms, linearity, frequencies, non-monotonic score, causal attention, softmax/V, bounded config, ${Object.keys(copy.zh).length} bilingual keys and strict LaTeX.`);
