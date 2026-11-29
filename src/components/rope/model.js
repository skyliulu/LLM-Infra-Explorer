export const ROPE_DEFAULTS = Object.freeze({ x: 3, y: 2, angle: 30, position: 1, gap: 2, shift: 3, content: 'aligned', distance: 6, attentionRoPE: true, attentionContent: 'mixed' });
export const HEAD_DIM = 8;
export const BASE = 10000;
export const FREQUENCIES = Array.from({ length: HEAD_DIM / 2 }, (_, i) => BASE ** (-2 * i / HEAD_DIM));
export const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
export const rotate = ([x, y], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
export const norm = v => Math.hypot(...v);
export const format = (value, digits = 3) => (Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value).toFixed(digits);
export const vectorTex = values => String.raw`\begin{bmatrix}${values.map(value => format(value)).join(String.fromCharCode(92, 92))}\end{bmatrix}`;
export const pairTex = values => String.raw`\left(${values.map(value => format(value)).join(String.raw`,\,`)}\right)`;
const integer = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
export function validRoPEConfig(c) {
  return Boolean(c && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).length === Object.keys(ROPE_DEFAULTS).length
    && integer(c.x, -3, 4) && integer(c.y, -3, 4) && integer(c.angle, -180, 180)
    && integer(c.position, 0, 16) && integer(c.gap, 0, 12) && integer(c.shift, 0, 32)
    && ['aligned', 'mixed', 'opposite'].includes(c.content) && integer(c.distance, 0, 8192)
    && typeof c.attentionRoPE === 'boolean' && ['mixed', 'aligned'].includes(c.attentionContent)
    && Object.keys(c).every(key => Object.hasOwn(ROPE_DEFAULTS, key)));
}
export function normalizeRoPEConfig(input = {}) {
  const c = { ...ROPE_DEFAULTS, ...input };
  for (const [key, lo, hi] of [['x', -3, 4], ['y', -3, 4], ['angle', -180, 180], ['position', 0, 16], ['gap', 0, 12], ['shift', 0, 32], ['distance', 0, 8192]]) {
    c[key] = Number.isFinite(c[key]) ? Math.min(hi, Math.max(lo, Math.round(c[key]))) : ROPE_DEFAULTS[key];
  }
  if (!['aligned', 'mixed', 'opposite'].includes(c.content)) c.content = ROPE_DEFAULTS.content;
  if (!['mixed', 'aligned'].includes(c.attentionContent)) c.attentionContent = ROPE_DEFAULTS.attentionContent;
  if (typeof c.attentionRoPE !== 'boolean') c.attentionRoPE = ROPE_DEFAULTS.attentionRoPE;
  return Object.fromEntries(Object.keys(ROPE_DEFAULTS).map(key => [key, c[key]]));
}
export function applyRoPE(vector, position) {
  return FREQUENCIES.flatMap((frequency, i) => rotate(vector.slice(i * 2, i * 2 + 2), position * frequency));
}
export const softmax = scores => {
  const max = Math.max(...scores), exp = scores.map(score => Math.exp(score - max)), total = exp.reduce((a, b) => a + b, 0);
  return exp.map(value => value / total);
};
export function contentVectors(preset) {
  const q = FREQUENCIES.flatMap(() => [1, 0]);
  const phases = preset === 'mixed' ? [Math.PI / 3, -Math.PI / 2, Math.PI / 4, -Math.PI / 6] : FREQUENCIES.map(() => preset === 'opposite' ? Math.PI : 0);
  const k = phases.flatMap(phase => rotate([1, 0], phase));
  return { q, k };
}
export function deriveRoPEModel(input) {
  const config = normalizeRoPEConfig(input);
  const angle = config.angle * Math.PI / 180;
  const horizontal = rotate([config.x, 0], angle), vertical = rotate([0, config.y], angle);
  const { q, k } = contentVectors(config.content);
  const m = config.position, n = m + config.gap;
  const qRotated = applyRoPE(q, m), kRotated = applyRoPE(k, n);
  const qShifted = applyRoPE(q, m + config.shift), kShifted = applyRoPE(k, n + config.shift);
  const positionPairs = FREQUENCIES.map((_, i) => {
    const q = qRotated.slice(2 * i, 2 * i + 2), k = kRotated.slice(2 * i, 2 * i + 2);
    const qs = qShifted.slice(2 * i, 2 * i + 2), ks = kShifted.slice(2 * i, 2 * i + 2);
    const angle = (a, b) => Math.acos(Math.min(1, Math.max(-1, dot(a, b) / (norm(a) * norm(b))))) * 180 / Math.PI;
    return { raw: dot(q, k), shiftedRaw: dot(qs, ks), angle: angle(q, k), shiftedAngle: angle(qs, ks) };
  });
  const frequencies = FREQUENCIES.map((frequency, i) => {
    const qp = q.slice(2 * i, 2 * i + 2), kp = k.slice(2 * i, 2 * i + 2);
    const rotated = rotate(kp, config.distance * frequency);
    return { id: i, frequency, period: 2 * Math.PI / frequency, angle: config.distance * frequency, turns: config.distance * frequency / (2 * Math.PI), q: qp, k: kp, rotated, contribution: dot(qp, rotated) };
  });
  const queryPosition = 5;
  const query = FREQUENCIES.flatMap(() => [1, 0]);
  const keys = Array.from({ length: 6 }, (_, token) => FREQUENCIES.flatMap((_, i) => {
    if (config.attentionContent === 'aligned') return [1, 0];
    const phases = [1.1, -0.8, 0.5, -1.2, 0.3, 0.9];
    return rotate([0.7 + ((token + i) % 3) * 0.25, 0], phases[token] + i * 0.22);
  }));
  const attentionQ = config.attentionRoPE ? applyRoPE(query, queryPosition) : query;
  const rows = keys.map((key, token) => {
    const rotatedKey = config.attentionRoPE ? applyRoPE(key, token) : key;
    const contributions = FREQUENCIES.map((_, i) => dot(attentionQ.slice(i * 2, i * 2 + 2), rotatedKey.slice(i * 2, i * 2 + 2)));
    const raw = contributions.reduce((sum, value) => sum + value, 0);
    return { token, key, rotatedKey, contributions, raw, score: raw / Math.sqrt(HEAD_DIM), value: [-1, 0.5, 2, -0.5, 1.5, 1][token] };
  });
  const weights = softmax(rows.map(row => row.score));
  rows.forEach((row, i) => { row.weight = weights[i]; });
  return {
    config, rotation: { original: [config.x, config.y], horizontal, vertical, rotated: rotate([config.x, config.y], angle), ex: rotate([1, 0], angle), ey: rotate([0, 1], angle), angle },
    positions: { m, n, q, k, qRotated, kRotated, qShifted, kShifted, pairs: positionPairs, raw: dot(qRotated, kRotated), shiftedRaw: dot(qShifted, kShifted), relativeRaw: dot(q, applyRoPE(k, config.gap)) },
    frequencies, frequencyRaw: frequencies.reduce((sum, row) => sum + row.contribution, 0),
    attention: { queryPosition, query, q: attentionQ, rows, denominator: rows.reduce((sum, row) => sum + Math.exp(row.score), 0), output: rows.reduce((sum, row) => sum + row.weight * row.value, 0) },
  };
}
export const FORMULAS = {
  split: String.raw`q=\begin{bmatrix}q_1\\q_2\end{bmatrix}=q_1\begin{bmatrix}1\\0\end{bmatrix}+q_2\begin{bmatrix}0\\1\end{bmatrix}`,
  basis: String.raw`\begin{aligned}e_x=\begin{bmatrix}1\\0\end{bmatrix}&\longmapsto\begin{bmatrix}\cos\alpha\\\sin\alpha\end{bmatrix}\\[4pt]e_y=\begin{bmatrix}0\\1\end{bmatrix}&\longmapsto\begin{bmatrix}-\sin\alpha\\\cos\alpha\end{bmatrix}\end{aligned}`,
  matrix: String.raw`R(\alpha)=\begin{bmatrix}\cos\alpha&-\sin\alpha\\\sin\alpha&\cos\alpha\end{bmatrix}`,
  expansion: String.raw`\begin{aligned}R(\alpha)q&=q_1\begin{bmatrix}\cos\alpha\\\sin\alpha\end{bmatrix}+q_2\begin{bmatrix}-\sin\alpha\\\cos\alpha\end{bmatrix}\\[5pt]&=\begin{bmatrix}q_1\cos\alpha-q_2\sin\alpha\\q_1\sin\alpha+q_2\cos\alpha\end{bmatrix}\end{aligned}`,
  position: String.raw`q'_{m,i}=R(m\theta_i)q_{m,i},\qquad k'_{n,i}=R(n\theta_i)k_{n,i}`,
  relative: String.raw`\begin{aligned}(R(m\theta)q)^\top(R(n\theta)k)&=q^\top R(m\theta)^\top R(n\theta)k\\&=q^\top R(-m\theta)R(n\theta)k\\&=q^\top R((n-m)\theta)k\end{aligned}`,
  angleDifference: String.raw`(b+n\theta)-(a+m\theta)=(b-a)+(n-m)\theta`,
  dotAngle: String.raw`u^\top v=\|u\|\,\|v\|\cos\varphi`,
  transpose: String.raw`R(\alpha)^\top=\begin{bmatrix}\cos\alpha&\sin\alpha\\-\sin\alpha&\cos\alpha\end{bmatrix}=R(-\alpha)`,
  inverse: String.raw`\begin{aligned}R(\alpha)^\top R(\alpha)&=\begin{bmatrix}c&s\\-s&c\end{bmatrix}\begin{bmatrix}c&-s\\s&c\end{bmatrix}\\&=\begin{bmatrix}c^2+s^2&-cs+sc\\-sc+cs&s^2+c^2\end{bmatrix}=I\\c&=\cos\alpha,\quad s=\sin\alpha\end{aligned}`,
  attention: String.raw`s_{m,n}=\frac{(q'_m)^\top k'_n}{\sqrt{d_h}},\qquad a_{m,n}=\frac{\exp(s_{m,n})}{\sum_{j\le m}\exp(s_{m,j})}`,
  frequency: String.raw`\alpha_i(m)=m\theta_i,\qquad\theta_i=B^{-2i/d_h},\quad i=0,\ldots,d_h/2-1`,
  sum: String.raw`(q'_m)^\top k'_n=\sum_{i=0}^{d_h/2-1}q_{m,i}^{\top}R((n-m)\theta_i)k_{n,i}`,
};
