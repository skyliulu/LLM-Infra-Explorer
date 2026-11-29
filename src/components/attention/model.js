export const ATTENTION_DEFAULTS = Object.freeze({ query: 1, causal: true, rope: false, scaled: true, input: 'base', values: 'base', shift: 0 });
export const TOKEN_COUNT = 4;
export const MODEL_DIM = 4;
export const HEAD_COUNT = 2;
export const HEAD_DIM = 2;
export const WEIGHTS = {
  q: [[1, 0, .5, 0], [0, 1, 0, .5], [.5, 0, 1, 0], [0, .5, 0, 1]],
  k: [[.5, 0, 1, 0], [0, 1, 0, .5], [1, 0, .5, 0], [0, .5, 0, 1]],
  v: [[1, 0, 0, .5], [0, 1, .5, 0], [.5, 0, 1, 0], [0, .5, 0, 1]],
  alternateV: [[0, 1, 0, 0], [-1, 0, 0, .5], [0, 0, 0, 1], [0, .5, -1, 0]],
  o: [[1, 0, .25, 0], [0, 1, 0, .25], [.25, 0, 1, 0], [0, .25, 0, 1]],
};
export const INPUTS = {
  base: [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 0, 0], [0, 0, 1, 1]],
  contrast: [[1, .5, 1, 0], [0, 1, .5, 1], [1, -.5, 0, .5], [.5, 0, 1, 1]],
};
export const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
export const multiply = (a, b) => a.map(row => b[0].map((_, column) => row.reduce((sum, x, i) => sum + x * b[i][column], 0)));
const rotate = ([x, y], angle) => [x * Math.cos(angle) - y * Math.sin(angle), x * Math.sin(angle) + y * Math.cos(angle)];
export function normalizeAttentionConfig(input = {}) {
  const config = { ...ATTENTION_DEFAULTS, ...input };
  for (const key of ['causal', 'rope', 'scaled']) if (typeof config[key] !== 'boolean') config[key] = ATTENTION_DEFAULTS[key];
  for (const key of ['input', 'values']) if (!['base', key === 'input' ? 'contrast' : 'alternate'].includes(config[key])) config[key] = ATTENTION_DEFAULTS[key];
  for (const [key, max] of [['query', 3], ['shift', 32]]) config[key] = Number.isFinite(config[key]) ? Math.min(max, Math.max(0, Math.round(config[key]))) : ATTENTION_DEFAULTS[key];
  return Object.fromEntries(Object.keys(ATTENTION_DEFAULTS).map(key => [key, config[key]]));
}
export function validAttentionConfig(input) {
  return Boolean(input && typeof input === 'object' && !Array.isArray(input)
    && Object.keys(input).length === Object.keys(ATTENTION_DEFAULTS).length
    && Object.keys(input).every(key => Object.hasOwn(ATTENTION_DEFAULTS, key))
    && Object.keys(ATTENTION_DEFAULTS).every(key => Object.is(input[key], normalizeAttentionConfig(input)[key])));
}
export function deriveAttentionModel(input) {
  const config = normalizeAttentionConfig(input), hidden = INPUTS[config.input];
  const wv = config.values === 'alternate' ? WEIGHTS.alternateV : WEIGHTS.v;
  const q = multiply(hidden, WEIGHTS.q), k = multiply(hidden, WEIGHTS.k), v = multiply(hidden, wv);
  const heads = Array.from({ length: HEAD_COUNT }, (_, id) => {
    const split = matrix => matrix.map(row => row.slice(id * HEAD_DIM, (id + 1) * HEAD_DIM));
    const originalQ = split(q), originalK = split(k), values = split(v);
    const position = matrix => matrix.map((row, i) => config.rope ? rotate(row, i + config.shift) : [...row]);
    const queries = position(originalQ), keys = position(originalK);
    const rows = queries.map((query, m) => {
      const raw = keys.map(key => dot(query, key));
      const scores = raw.map(score => score / (config.scaled ? Math.sqrt(HEAD_DIM) : 1));
      const masked = scores.map((score, n) => config.causal && n > m ? -Infinity : score);
      const max = Math.max(...masked), exponentials = masked.map(score => Math.exp(score - max));
      const denominator = exponentials.reduce((sum, value) => sum + value, 0);
      const weights = exponentials.map(value => value / denominator);
      const terms = values.map((value, n) => value.map(x => x * weights[n]));
      const output = terms.reduce((sum, row) => sum.map((x, c) => x + row[c]), [0, 0]);
      return { token: m, q: query, raw, scores, masked, max, exponentials, denominator, weights, terms, output };
    });
    return { id, originalQ, originalK, q: queries, k: keys, v: values, rows, selected: rows[config.query], output: rows.map(row => row.output),
      kTranspose: [0, 1].map(c => keys.map(row => row[c])), rawScores: rows.map(row => row.raw), scores: rows.map(row => row.scores),
      mask: rows.map((_, m) => keys.map((_, n) => config.causal && n > m ? -Infinity : 0)), maskedScores: rows.map(row => row.masked), probabilities: rows.map(row => row.weights) };
  });
  const concatenated = Array.from({ length: TOKEN_COUNT }, (_, m) => heads.flatMap(head => head.output[m]));
  const output = multiply(concatenated, WEIGHTS.o);
  return { config, hidden, weights: { q: WEIGHTS.q, k: WEIGHTS.k, v: wv, o: WEIGHTS.o }, projected: { q, k, v }, heads, concatenated, output,
    selectedOutput: output[config.query], shape: { tokens: TOKEN_COUNT, model: MODEL_DIM, heads: HEAD_COUNT, head: HEAD_DIM } };
}
export function deriveKeyInspection(model, headId, keyId) {
  const head = model.heads[headId], row = head.selected, key = head.k[keyId];
  const qSquared = dot(row.q, row.q), qLength = Math.sqrt(qSquared);
  const projection = qSquared ? row.q.map(x => x * row.raw[keyId] / qSquared) : [0, 0];
  return { q: row.q, k: key, projection, signedProjection: qLength ? row.raw[keyId] / qLength : 0,
    raw: row.raw[keyId], score: row.scores[keyId], masked: !Number.isFinite(row.masked[keyId]),
    exponential: row.exponentials[keyId], denominator: row.denominator, max: row.max, weight: row.weights[keyId], value: head.v[keyId], term: row.terms[keyId] };
}
export function deriveProjectionInspection(model, kind, row, column) {
  const input = model.hidden[row], coefficients = model.weights[kind].map(values => values[column]);
  const terms = input.map((value, i) => value * coefficients[i]);
  return { kind, row, column, input, coefficients, terms, result: terms.reduce((sum, value) => sum + value, 0) };
}
export function deriveScalingComparison(model, headId) {
  const head = model.heads[headId], row = head.selected;
  return [['none', 1], ['sqrt', Math.sqrt(HEAD_DIM)], ['dimension', HEAD_DIM]].map(([mode, divisor]) => {
    const scores = row.raw.map(value => value / divisor);
    const masked = scores.map((value, i) => model.config.causal && i > model.config.query ? -Infinity : value);
    const max = Math.max(...masked), exponentials = masked.map(value => Math.exp(value - max));
    const denominator = exponentials.reduce((sum, value) => sum + value, 0), weights = exponentials.map(value => value / denominator);
    return { mode, divisor, theoreticalStd: Math.sqrt(HEAD_DIM) / divisor, scores, weights,
      output: head.v[0].map((_, c) => head.v.reduce((sum, values, i) => sum + weights[i] * values[c], 0)) };
  });
}
// An always-inspectable RoPE example, including its bypassed/applied relationship to attention.
export function deriveRoPEInspection(model, headId, keyId) {
  const head = model.heads[headId], theta = 1;
  const inspect = (input, token) => {
    const position = token + model.config.shift, angle = position * theta;
    const cosine = Math.cos(angle), sine = Math.sin(angle);
    const matrix = [[cosine, -sine], [sine, cosine]];
    const terms = matrix.map(row => row.map((coefficient, i) => coefficient * input[i]));
    return { input, token, position, theta, angle, cosine, sine, matrix, terms, rotated: terms.map(row => row.reduce((sum, value) => sum + value, 0)) };
  };
  const q = inspect(head.originalQ[model.config.query], model.config.query), k = inspect(head.originalK[keyId], keyId);
  return { q, k, applied: model.config.rope, rawBefore: dot(q.input, k.input), rawAfter: dot(q.rotated, k.rotated), activeRaw: head.selected.raw[keyId] };
}
// Exact equally likely product outcomes, separate from the fixed attention logits.
export function deriveVarianceExplanation() {
  const trials = [-1, 1].flatMap(x0 => [-1, 1].map(x1 => ({ x0, x1, sum: x0 + x1 })));
  const mean = trials.reduce((sum, trial) => sum + trial.sum, 0) / trials.length;
  const variance = trials.reduce((sum, trial) => sum + (trial.sum - mean) ** 2, 0) / trials.length;
  return { trials, mean, variance, std: Math.sqrt(variance), growth: [2, 4, 16, 64].map(dimension => ({ dimension, variance: dimension, std: Math.sqrt(dimension), scaledStd: 1, dimensionDividedStd: 1 / Math.sqrt(dimension) })) };
}
export const FORMULAS = {
  overviewAttention: String.raw`O_h=\operatorname{softmax}\!\left(\frac{Q_hK_h^\top}{\sqrt{d_h}}+M\right)V_h`,
  attention: String.raw`\operatorname{Attention}(Q,K,V)=\operatorname{softmax}\!\left(\frac{QK^\top}{\sqrt{d_h}}+M\right)V`,
  projection: String.raw`Q=HW_Q,\quad K=HW_K,\quad V=HW_V`,
  heads: String.raw`Q_h,K_h,V_h\in\mathbb{R}^{N\times d_h},\qquad d_h=d_{\mathrm{model}}/n_{\mathrm{heads}},\quad n_{\mathrm{heads}}=2`,
  score: String.raw`s_{m,n}=\frac{q_m^{\top}k_n}{\sqrt{d_h}}`,
  geometry: String.raw`q^\top k=\|q\|\left(\|k\|\cos\varphi\right)`,
  mask: String.raw`M_{m,n}=\begin{cases}0&n\le m\\-\infty&n>m\end{cases}`,
  softmax: String.raw`a_{m,n}=\frac{e^{\widehat{s}_{m,n}-c_m}}{\sum_j e^{\widehat{s}_{m,j}-c_m}},\quad\widehat{s}=s+M,\quad c_m=\max_j\widehat{s}_{m,j}`,
  value: String.raw`o_{m,h}=\sum_n a_{m,n,h}v_{n,h}`,
  output: String.raw`Y=\operatorname{Concat}(O_0,O_1)W_O`,
  rope: String.raw`\widetilde q_{m,h}=R((m+s)\theta)q_{m,h},\quad\widetilde k_{n,h}=R((n+s)\theta)k_{n,h}`,
  rotationMatrix: String.raw`R(\alpha)=\begin{bmatrix}\cos\alpha&-\sin\alpha\\\sin\alpha&\cos\alpha\end{bmatrix}`, 
  observedMean: String.raw`\mu=\frac1T\sum_{j=1}^{T}z^{(j)}`,
  observedStd: String.raw`\sigma_z=\sqrt{\frac1T\sum_{j=1}^{T}(z^{(j)}-\mu)^2}`,
  fluctuationScale: String.raw`\operatorname{Var}(z)=d_h,\qquad\sigma_z=\sqrt{d_h}`,
  stableScale: String.raw`\sigma_{z/\sqrt{d_h}}=\frac{\sqrt{d_h}}{\sqrt{d_h}}=1`,
  meanDefinition: String.raw`\mu=\mathbb E[X]`,
  varianceDefinition: String.raw`\operatorname{Var}(X)=\mathbb E[(X-\mu)^2]`,
  stdDefinition: String.raw`\sigma_X=\operatorname{Std}(X)=\sqrt{\operatorname{Var}(X)}`,
  productVariance: String.raw`\begin{aligned}x_i&=q_i k_i,\quad\mathbb E[x_i]=0\\\operatorname{Var}(x_i)&=\mathbb E[q_i^2]\mathbb E[k_i^2]=1\end{aligned}`,
  independentSum: String.raw`\begin{aligned}z&=\sum_{i=0}^{d_h-1}x_i\\\operatorname{Var}(z)&=\sum_i\operatorname{Var}(x_i)=d_h\\\sigma_z&=\sqrt{d_h}\end{aligned}`,
  scaledVariance: String.raw`\begin{aligned}\operatorname{Var}(z/c)&=\operatorname{Var}(z)/c^2\\\sigma_{z/c}&=\sigma_z/|c|\end{aligned}`,
  standardScale: String.raw`c=\sqrt{d_h}\quad\Longrightarrow\quad\sigma_{z/\sqrt{d_h}}=1`,
  varianceAssumption: String.raw`\begin{aligned}\mathbb E[q_i]&=\mathbb E[k_i]=0\\\operatorname{Var}(q_i)&=\operatorname{Var}(k_i)=1\end{aligned}`,
  varianceSum: String.raw`\operatorname{Var}\!\left(\sum_{i=1}^{d_h}q_i k_i\right)=\sum_{i=1}^{d_h}1=d_h,\qquad\operatorname{Std}(q^\top k)=\sqrt{d_h}`,
  divisor: String.raw`\operatorname{Std}\!\left(\frac{q^\top k}{c}\right)=\frac{\sqrt{d_h}}{c}`,
  shape: String.raw`H:4\times4\ \longrightarrow\ Q,K,V:4\times4\ \longrightarrow\ 2\text{ heads}:4\times2`,
};
