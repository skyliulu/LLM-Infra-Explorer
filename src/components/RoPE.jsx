import PracticeBridge from './transformer-lab/PracticeBridge';
import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {RotateCcw,Check} from 'lucide-react';
import {ArrowRight,DiagramArrowMarker} from './diagram/DiagramArrow';
import { useLanguage } from '../lib/LanguageContext';
import { useExperimentState } from '../lib/ExperimentContext';
import ChapterIcon from './ChapterIcon';
import { MathFormula } from './linear-attention/MathFormula';
import { BASE, FREQUENCIES, HEAD_DIM, ROPE_DEFAULTS, FORMULAS, deriveRoPEModel, format, pairTex, vectorTex } from './rope/model';
import './rope/rope.css';
import './attention/attention.css';
import RoPECalculation from './rope/RoPECalculation';
import {ROPE_PROJECTION_DEFAULTS} from './rope/calculation-model';
import SGLangKnowledgeGroup from './attention/SGLangKnowledgeGroup';
import RoPETypes from './rope/RoPETypes';
import {TYPES_DEFAULTS} from './rope/types-model';

export const i18n = {
  zh: {
    acronym: 'RoPE 是 Rotary Position Embedding，E 是 Embedding（编码）。它在 Q/K 投影后、点积前加入位置信息；V 保持不变。',
    embeddedRotation: 'RoPE 的旋转矩阵', embeddedPosition: 'RoPE 的相对位置', embeddedFrequencies: 'RoPE 的多种频率',
    title: 'RoPE · 旋转位置编码', subtitle: '从一根二维箭头开始，看 token 的位置怎样进入注意力分数。', reset: '重置实验',
    rotation: '从向量分解到旋转矩阵', rotationLead: '把向量拆成横向和纵向两个分量，一起绕原点旋转，再相加；结果等于直接旋转整个向量。',
    xInput: '横向分量', yInput: '纵向分量', angleInput: '逆时针角度', degree: '度', basisTitle: '两个单位方向怎样旋转', vectorTitle: '原向量的两个分量一起旋转',
    basisNote: '坐标轴固定。横向单位箭头原来向右，纵向单位箭头原来向上；两者都旋转同一角度。', vectorNote: '虚线是原向量；两段彩色箭头是旋转后的分量，实线箭头是它们的合成。',
    xDirection: '横向', yDirection: '纵向', result: '合成', original: '原向量', horizontal: '横向分量', vertical: '纵向分量', sum: '合成向量',
    coordinates: '竖着写的是列向量：上面是横向分量，下面是纵向分量。单位方向里的 1、0 表示分量，不是 token 的位置。',
    matrixTitle: '旋转后的单位方向，就是矩阵的两列', matrixNote: '第一列来自横向单位箭头，第二列来自纵向单位箭头。纵向箭头逆时针转向左上方时，水平分量为负。',
    compose: '原来的份数保持不变，换成旋转后的两个方向再相加。', numericResult: '当前数值结果', fixedLength: '旋转前后长度', zeroVector: '零向量旋转后仍为零，方向不作定义。',
    position: '把 token 位置写进旋转角度', positionLead: '每个 token 先生成自己的 Q、K，再把每两个分量组成一组。第几组决定旋转速度，token 的位置决定旋转多少。',
    qPosition: 'Q 的位置', gapInput: 'K 比 Q 向后多少个位置', shiftInput: '把两个位置一起向后平移', positionNote: '接下来使用 8 维固定 Q、K，角度用弧度；只研究一对向量，不加因果掩码。位置差为 2 表示向后走 2 格，中间有 1 个 token。',
    headDot: '8 维总点积', pairAngle: '所选分量组的夹角与点积',
    content: '原始 Q/K 内容', aligned: '同向', mixed: '不同方向', opposite: '反向', group: '分量组', groupHint: '点击一组，查看这一对二维分量；四组同时参与计算。',
    originalPair: '旋转前', rotatedPair: '按各自位置旋转后', beforeShift: '原来的位置', afterShift: '两个位置一起平移后', qLabel: 'Q', kLabel: 'K',
    shiftConclusion: '箭头各自朝向改变，但两者的角度差和总点积保持不变。这个比较始终固定原始 Q、K 的内容。',
    whyRelative: '为什么只剩下位置差', relativeLead: '设原始两根箭头的方向角分别为 a、b。旋转后，两者的方向角相减，绝对位置便组合成位置差。',
    dotAngleLead: '点积由两个向量的长度和夹角共同决定。旋转保持长度不变，所以位置通过改变夹角影响点积。',
    transposeLead: '矩阵写法表达同一件事：转置把 Q 的旋转反过来，与 K 的旋转合并。', transposeDetail: '展开转置与矩阵乘法', transposeNote: '转置交换行列；余弦是偶函数，正弦是奇函数，所以转置等于负角度旋转。乘积为单位矩阵，表示旋转被撤销。',
    matchNotDistance: '位置差影响匹配分数；点积仍由 Q、K 的内容共同决定，不能把它当作 token 距离。',
    attention: '位置怎样影响注意力分数', attentionLead: '用最后一个 token 的 Q，分别与当前和历史 token 的 K 打分。每个点积由四组二维分量的贡献相加，再缩放并归一化。',
    ropeSwitch: '应用 RoPE', causal: '当前查询在位置 5；只显示 0–5 的可见 K。样例 token 为人工分词，向量为固定数值，不是模型权重。',
    token: 'Token', positionLabel: '位置', rawDot: '点积', scaledScore: '缩放后分数', weight: '注意力权重', inspectToken: '检查这个 token',
    selectedKey: '所选 K 的计算', pairContribution: '各组对点积的贡献', queryVector: 'Q 的这一组', keyVector: 'K 的这一组',
    scoreNote: '除以头维度的平方根，控制点积的数值尺度；softmax 要同时比较所有可见 K 的分数，权重之和为 1。',
    outputTitle: '按这些权重汇总 V', outputNote: '这里只展示 V 的一个输出通道。RoPE 旋转 Q、K，标准做法不旋转 V；V 决定最终汇总的内容。',
    frequencies: '让不同分量转得快慢不同', frequencyLead: '一组转回原处，其他组通常还没转回来。RoPE 把多种旋转速度同时放在一个向量里，最终把所有组的点积贡献相加。',
    frequencyDef: '本例用一个 8 维注意力头，分成 4 组；组编号从 0 开始，使用原始 RoPE 的频率基数 10000。角度单位为弧度。',
    distance: '相对位置差', nearReturn: '整数近似一圈', oneTurn: '转一圈约需的位置跨度', radiansPerPosition: '每个位置的旋转弧度', turns: '已转圈数', contribution: '对总点积的贡献',
    reference: 'Q 固定', relativeK: '相对旋转后的 K', total: '四组贡献之和', notExact: '6、63、628、6283 是取整后的近似周期，不表示恰好转完一圈。',
    learningTitle: '模型学习怎样使用这些频率', learningNote: '标准 RoPE 的频率预先设定。训练改变生成 Q、K 的参数，让不同分量组携带有用的内容；四种频率一直同时参与，不是临时挑一种。切换原始内容，观察同一位置差下各组贡献与总分怎样改变。',
    farNote: '多种频率缓解单一周期的歧义，但没有消灭周期性，也不保证越远分数越低。远处的内容仍然可能得到高分。',
    sources: '来源与实验范围', sourcePaper: 'RoFormer 原论文 · §3.2–3.4', sourceScope: '展示标准一维 RoPE 与六类缩放方案的数学机制。二维、8 维与 16 维样例用于对照；不模拟训练、参数搜索或长文本质量，也未展开部分维度与多模态变体。',
    token0: '我', token1: '喜欢', token2: '北京', token3: '的', token4: '秋', token5: '天',
  },
  en: {
    acronym: 'RoPE means Rotary Position Embedding; E stands for Embedding. It adds position after Q/K projection and before the dot product, leaving V unchanged.',
    embeddedRotation: 'RoPE rotation matrix', embeddedPosition: 'RoPE relative position', embeddedFrequencies: 'RoPE frequency scales',
    title: 'RoPE · Rotary Position Embedding', subtitle: 'Start with a 2D vector and trace token position into attention scores.', reset: 'Reset experiments',
    rotation: 'From vector components to a rotation matrix', rotationLead: 'Split a vector into horizontal and vertical components, rotate both about the origin, then add them. This equals rotating the whole vector.',
    xInput: 'Horizontal component', yInput: 'Vertical component', angleInput: 'Counterclockwise angle', degree: 'degrees', basisTitle: 'Rotate the two unit directions', vectorTitle: 'Rotate and add the vector components',
    basisNote: 'The coordinate axes stay fixed. The horizontal unit vector starts rightward, the vertical one upward; both rotate through the same angle.', vectorNote: 'The dashed arrow is the original vector. The two colored segments are the rotated components; the solid arrow is their sum.',
    xDirection: 'Horizontal', yDirection: 'Vertical', result: 'Sum', original: 'Original', horizontal: 'Horizontal component', vertical: 'Vertical component', sum: 'Resultant vector',
    coordinates: 'A column vector lists the horizontal component above the vertical component. The 1 and 0 in a unit direction are components, not token positions.',
    matrixTitle: 'The rotated unit directions form the two columns', matrixNote: 'The first column comes from the horizontal unit vector, the second from the vertical one. When the upward vector rotates toward the upper left, its horizontal component is negative.',
    compose: 'Keep the original coefficients and add the two rotated directions with those same coefficients.', numericResult: 'Current numerical result', fixedLength: 'Length before and after rotation', zeroVector: 'A zero vector stays zero; its direction is undefined.',
    position: 'Turn token position into a rotation angle', positionLead: 'Each token first produces Q and K. Group their components into pairs: the pair index determines rotation speed, while token position determines how far to rotate.',
    qPosition: 'Q position', gapInput: 'Positions from Q forward to K', shiftInput: 'Shift both positions forward together', positionNote: 'Now use fixed 8D Q/K vectors and angles in radians, inspecting one pair without a causal mask. An offset of 2 means two position steps, with one token in between.',
    headDot: 'Full 8D dot product', pairAngle: 'Angle and dot product of the selected pair',
    content: 'Original Q/K content', aligned: 'Aligned', mixed: 'Different directions', opposite: 'Opposite', group: 'Pair', groupHint: 'Select a pair to inspect its 2D components. All four pairs contribute at the same time.',
    originalPair: 'Before rotation', rotatedPair: 'After position-dependent rotation', beforeShift: 'Original positions', afterShift: 'After shifting both positions', qLabel: 'Q', kLabel: 'K',
    shiftConclusion: 'The arrows change their individual directions, but their angle difference and total dot product stay the same. Original Q/K content is held fixed in this comparison.',
    whyRelative: 'Why only the position difference remains', relativeLead: 'Let a and b be the original direction angles. Subtracting the rotated direction angles combines the absolute positions into their difference.',
    dotAngleLead: 'A dot product depends on vector lengths and their angle. Rotation preserves length, so position affects the score through the angle.',
    transposeLead: 'The matrix form says the same thing: transposing reverses Q’s rotation, which then combines with K’s rotation.', transposeDetail: 'Expand the transpose and matrix product', transposeNote: 'Transpose swaps rows and columns. Cosine is even and sine is odd, so the transpose is rotation by the negative angle. Their product is the identity: the rotation is undone.',
    matchNotDistance: 'The offset affects the match score, which still depends on Q/K content. The dot product is not a measurement of token distance.',
    attention: 'Trace position into attention scores', attentionLead: 'Compare the last token’s Q with every visible K. Each dot product adds the contributions of four 2D pairs, then the scores are scaled and normalized.',
    ropeSwitch: 'Apply RoPE', causal: 'The query is at position 5; visible keys are positions 0–5. Tokenization and vectors are synthetic fixtures, not model weights.',
    token: 'Token', positionLabel: 'Position', rawDot: 'Dot product', scaledScore: 'Scaled score', weight: 'Attention weight', inspectToken: 'Inspect this token',
    selectedKey: 'Calculation for the selected K', pairContribution: 'Pair contributions to the dot product', queryVector: 'This pair of Q', keyVector: 'This pair of K',
    scoreNote: 'Divide by the square root of the head dimension to control score scale. Softmax compares all visible keys together; its weights sum to one.',
    outputTitle: 'Use the weights to combine V', outputNote: 'One V output channel is shown. Standard RoPE rotates Q and K, leaving V unchanged; V supplies the content being combined.',
    frequencies: 'Rotate different pairs at different speeds', frequencyLead: 'One pair can return near its starting direction while the others have not. RoPE combines multiple rotation speeds in one vector and adds all pair contributions to the dot product.',
    frequencyDef: 'This example uses one 8D attention head with four pairs, indexed from zero, and the original RoPE base of 10000. Angles are in radians.',
    distance: 'Relative position difference', nearReturn: 'Integer near-cycle', oneTurn: 'Position span per full turn, approximately', radiansPerPosition: 'Radians per position', turns: 'Turns completed', contribution: 'Contribution to the total dot product',
    reference: 'Fixed Q', relativeK: 'Relatively rotated K', total: 'Sum of all four contributions', notExact: '6, 63, 628 and 6283 are rounded near-cycle offsets, not exact full turns.',
    learningTitle: 'Learning how to use the frequencies', learningNote: 'Standard RoPE frequencies are preset. Training changes the parameters producing Q and K, so different pairs can carry useful content. Every frequency participates at once. Change the original content to see pair contributions and the total change at the same offset.',
    farNote: 'Multiple frequencies reduce single-period ambiguity, but do not remove periodicity or guarantee decreasing scores with distance. A distant key can still receive a high score.',
    sources: 'Sources and experiment scope', sourcePaper: 'RoFormer paper · §3.2–3.4', sourceScope: 'Standard 1D RoPE and six scaling rules through2D,8D and16D fixtures. Training, parameter search and long-context quality are not simulated; partial rotary and multimodal variants are not expanded.',
    token0: 'I', token1: 'like', token2: 'autumn', token3: 'in', token4: 'Bei', token5: 'jing',
  },
};

function Range({ label, value, onChange, min, max, unit, testId }) {
  return <label className="rope-control"><span>{label}<output>{value}{unit && ` ${unit}`}</output></span><input data-testid={testId} type="range" min={min} max={max} step="1" value={value} onChange={event => onChange(Number(event.target.value))}/></label>;
}
function Formula({ children }) { return <div className="rope-formula"><MathFormula block>{children}</MathFormula></div>; }
function SectionTitle({ id, number, title, lead }) {
  return <div className="rope-section-heading"><span className="rope-number" aria-hidden="true">{number}</span><div><h2 data-section-anchor={id} data-section-label={title}>{title}</h2><p>{lead}</p></div></div>;
}
function Plane({ title, vectors, limit = 1.5, onSelect, selected, children }) {
  const ref = useRef(null), [width, setWidth] = useState(300), id = useId().replace(/:/g, '');
  useEffect(() => { const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width)); observer.observe(ref.current); return () => observer.disconnect(); }, []);
  const height = 268, cx = width / 2, cy = height / 2, scale = Math.min((width - 80) / 2, 102) / limit;
  const point = vector => [cx + vector[0] * scale, cy - vector[1] * scale];
  const labels = [];
  const q = vectors.find(vector => vector.tone === 'q')?.v, k = vectors.find(vector => vector.tone === 'k')?.v;
  const closePair=q&&k&&Math.hypot(q[0]-k[0],q[1]-k[1])*scale<45;
  const qAbove=!!(q&&k&&q[1]>=k[1]);
  let arc = null;
  if (q && k) {
    const start = Math.atan2(q[1], q[0]);
    const delta = Math.atan2(q[0] * k[1] - q[1] * k[0], q[0] * k[0] + q[1] * k[1]);
    arc = `M ${cx + 30 * Math.cos(start)} ${cy - 30 * Math.sin(start)} A 30 30 0 0 ${delta < 0 ? 1 : 0} ${cx + 30 * Math.cos(start + delta)} ${cy - 30 * Math.sin(start + delta)}`;
  }
  return <div className="rope-plane" ref={ref}>
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title}>
      <title>{title}</title>
      <defs>{['q', 'k', 'x', 'y', 'sum', 'original'].map(tone => <DiagramArrowMarker key={tone} id={`${id}-${tone}`} className={`rope-stroke-${tone}`}/>)}</defs>
      <circle cx={cx} cy={cy} r={scale * limit} className="rope-guide"/>
      <line x1="20" y1={cy} x2={width - 20} y2={cy} className="rope-axis"/><line x1={cx} y1="15" x2={cx} y2={height - 15} className="rope-axis"/>
      <text x={width - 13} y={cy + 5} className="rope-axis-text">x</text><text x={cx + 7} y="16" className="rope-axis-text">y</text><text x={cx - 16} y={cy + 20} className="rope-axis-text">0</text>
      {arc && <path d={arc} className="rope-angle-arc"/>}
      {vectors.map((vector, index) => {
        const from = point(vector.from || [0, 0]), to = point(vector.v);
        const dx = to[0] - from[0], dy = to[1] - from[1], length = Math.hypot(dx, dy);
        const labelWidth = Math.max(14, [...(vector.label || '')].reduce((total, char) => total + (char.charCodeAt(0) > 127 ? 14 : 7), 0));
        const labelX = Math.min(width - labelWidth / 2 - 6, Math.max(labelWidth / 2 + 6, to[0] + (length > 0 ? dx / length * 17 : 0)));
        const initialY = Math.min(height - 18, Math.max(24, to[1] + (length > 0 ? dy / length * 17 : -18) + (vector.tone==='q'?(closePair?(qAbove?-18:18):14):vector.tone==='k'?(closePair?(qAbove?18:-18):-14):0)));
        const labelY = [0, -24, 24, -48, 48].map(offset => initialY + offset).find(y => y >= 24 && y <= height - 18 && !labels.some(label => Math.abs(label.x - labelX) < (label.width + labelWidth) / 2 + 5 && Math.abs(label.y - y) < 20)) ?? initialY;
        if (vector.label) labels.push({ x: labelX, y: labelY, width: labelWidth });
        const select = () => onSelect?.(vector.part);
        return <g key={index} className={`rope-vector rope-stroke-${vector.tone} ${vector.dashed ? 'rope-dashed' : ''} ${selected === vector.part ? 'rope-inspected' : ''}`} role={vector.part && onSelect ? 'button' : undefined} tabIndex={vector.part && onSelect ? 0 : undefined} aria-label={vector.label} onClick={vector.part ? select : undefined} onKeyDown={event => { if (vector.part && ['Enter', ' '].includes(event.key)) { event.preventDefault(); select(); } }}>
          {vector.part && onSelect && <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} className="rope-hit"/>}
          <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} markerEnd={length > 1 ? `url(#${id}-${vector.tone})` : undefined}/>
          {vector.label && length > 1 && <><line x1={to[0]} y1={to[1]} x2={labelX} y2={labelY} className="rope-label-leader"/><text x={labelX} y={labelY} textAnchor="middle" dominantBaseline="middle">{vector.label}</text></>}
        </g>;
      })}
    </svg>{children}
  </div>;
}
function ContentSelect({ t, value, onChange, all = true, testId }) {
  return <label className="rope-select"><span>{t('content')}</span><select data-testid={testId} value={value} onChange={event => onChange(event.target.value)}>{(all ? ['aligned', 'mixed', 'opposite'] : ['mixed', 'aligned']).map(value => <option key={value} value={value}>{t(value)}</option>)}</select></label>;
}

export function RoPEContent({ config, setConfig, embedded = false, startNumber = 3 }) {
  const [lang] = useLanguage(), t = key => i18n[lang][key];
  const [projectionConfig,setProjectionConfig]=useExperimentState('RoPE.projectionConfig',{...ROPE_PROJECTION_DEFAULTS});
  const [resetEpoch,setResetEpoch]=useState(0);
  const [typesConfig,setTypesConfig]=useExperimentState('RoPE.typesConfig',{...TYPES_DEFAULTS});
  const model = useMemo(() => deriveRoPEModel(config), [config]);
  const [part, setPart] = useState('sum'), [pair, setPair] = useState(0), [keyIndex, setKeyIndex] = useState(2);
  const change = (key, value) => setConfig(current => ({ ...current, [key]: value }));
  const reset = () => { setConfig({ ...ROPE_DEFAULTS }); setProjectionConfig({...ROPE_PROJECTION_DEFAULTS});setTypesConfig({...TYPES_DEFAULTS});setResetEpoch(epoch=>epoch+1); setPart('sum'); setPair(0); setKeyIndex(2); };
  const r = model.rotation, p = model.positions, selectedKey = model.attention.rows[keyIndex];
  const unitVectors = [{ v: r.ex, tone: 'x', label: t('xDirection'), part: 'x' }, { v: r.ey, tone: 'y', label: t('yDirection'), part: 'y' }];
  const originalNorm = Math.hypot(...r.original);
  const componentVectors = [{ v: r.original, tone: 'original', dashed: true }, { v: r.horizontal, tone: 'x', part: 'x' }, { from: r.horizontal, v: r.rotated, tone: 'y', part: 'y' }, { v: r.rotated, tone: 'sum', label: t('result'), part: 'sum' }];
  const selectedFormula = part === 'x' ? String.raw`${config.x}${vectorTex(r.ex)}\approx${vectorTex(r.horizontal)}` : part === 'y' ? String.raw`${config.y}${vectorTex(r.ey)}\approx${vectorTex(r.vertical)}` : String.raw`${vectorTex(r.horizontal)}+${vectorTex(r.vertical)}\approx${vectorTex(r.rotated)}`;
  const pairVectors = (q, k) => [{ v: q.slice(pair * 2, pair * 2 + 2), tone: 'q', label: t('qLabel') }, { v: k.slice(pair * 2, pair * 2 + 2), tone: 'k', label: t('kLabel'), dashed: true }];
  return <div className={embedded ? "rope-page rope-embedded" : "chapter-page rope-page attn-page"} data-chapter={embedded ? undefined : "rope"}><div className="chapter-layout">
    {!embedded && <header className="chapter-header rope-header"><div><h1><ChapterIcon chapter="rope"/>{t('title')}</h1><p>{t('subtitle')}</p><p>{t('acronym')}</p></div><button type="button" className="rope-reset" onClick={reset}><RotateCcw size={16}/>{t('reset')}</button></header>}
    <div className="chapter-body">
      <SGLangKnowledgeGroup kind="rotation">
      <section className="rope-section" data-testid="rope-rotation"><div className="algorithm-explanation">
        <SectionTitle id="rope-rotation" number={embedded ? String(startNumber).padStart(2, '0') : "01"} title={t(embedded ? 'embeddedRotation' : 'rotation')} lead={t('rotationLead')}/>
        <div className="rope-controls"><Range label={t('xInput')} value={config.x} min={-3} max={4} onChange={v => change('x', v)} testId="rope-x"/><Range label={t('yInput')} value={config.y} min={-3} max={4} onChange={v => change('y', v)} testId="rope-y"/><Range label={t('angleInput')} value={config.angle} min={-180} max={180} unit={t('degree')} onChange={v => change('angle', v)} testId="rope-angle"/></div>
        <div className="rope-grid rope-rotation-grid">
          <div><h3>{t('basisTitle')}</h3><Plane title={t('basisTitle')} vectors={unitVectors} limit={1.4} onSelect={setPart} selected={part}/><p className="rope-caption">{t('basisNote')}</p></div>
          <div><h3>{t('vectorTitle')}</h3><Plane title={t('vectorTitle')} vectors={componentVectors} limit={Math.max(1.5, originalNorm * 1.25)} onSelect={setPart} selected={part}/><p className="rope-caption">{t('vectorNote')}</p></div>
          <div className="rope-inspector"><p>{t('coordinates')}</p><Formula>{FORMULAS.split}</Formula><Formula>{FORMULAS.basis}</Formula></div>
        </div>
        <div className="rope-local-tabs" aria-label={t('numericResult')}>{['x', 'y', 'sum'].map((value, index) => <button key={value} type="button" aria-pressed={part === value} onClick={() => setPart(value)}>{t(['horizontal', 'vertical', 'sum'][index])}</button>)}</div>
        <div className="rope-result" data-testid="rope-rotation-result"><span>{t('numericResult')}</span><Formula>{selectedFormula}</Formula><MathFormula>{String.raw`\|q\|=\|R(\alpha)q\|\approx${format(originalNorm)}`}</MathFormula></div>
        {originalNorm === 0 && <p className="rope-note">{t('zeroVector')}</p>}
        <div className="rope-grid rope-matrix-grid"><div><h3>{t('matrixTitle')}</h3><p>{t('matrixNote')}</p><Formula>{FORMULAS.matrix}</Formula><Formula>{String.raw`R(${config.angle}^{\circ})\approx\begin{bmatrix}${format(r.ex[0])}&${format(r.ey[0])}\\${format(r.ex[1])}&${format(r.ey[1])}\end{bmatrix}`}</Formula></div><div><p>{t('compose')}</p><Formula>{FORMULAS.expansion}</Formula></div></div>
      </div></section>

      </SGLangKnowledgeGroup>
      {!embedded && <SGLangKnowledgeGroup kind="apply"><RoPECalculation key={resetEpoch} config={projectionConfig} setConfig={setProjectionConfig}/></SGLangKnowledgeGroup>}
      <SGLangKnowledgeGroup kind="frequency">
      <section className="rope-section" data-testid="rope-position"><div className="algorithm-explanation">
        <SectionTitle id="rope-position" number={embedded ? String(startNumber + 1).padStart(2, '0') : "03"} title={t(embedded ? 'embeddedPosition' : 'position')} lead={t('positionLead')}/>
        <div className="rope-controls"><Range label={t('qPosition')} value={config.position} min={0} max={16} onChange={v => change('position', v)} testId="rope-position-input"/><Range label={t('gapInput')} value={config.gap} min={0} max={12} onChange={v => change('gap', v)} testId="rope-gap"/><ContentSelect t={t} value={config.content} onChange={v => change('content', v)} testId="rope-content"/></div>
        <div className="rope-token-positions"><MathFormula>{String.raw`m=${p.m},\quad n=${p.n},\quad n-m=${config.gap}`}</MathFormula><ArrowRight size={18}/><MathFormula>{String.raw`\alpha_Q=m\theta_i,\quad\alpha_K=n\theta_i`}</MathFormula></div>
        <p className="rope-caption">{t('positionNote')}</p>
        <div className="rope-pair-strip">{FREQUENCIES.map((frequency, i) => <button type="button" key={i} aria-pressed={pair === i} onClick={() => setPair(i)} data-testid={`rope-pair-${i}`}><span>{t('group')} {i}</span><MathFormula>{String.raw`\theta_{${i}}=${frequency}`}</MathFormula><MathFormula>{`q_{${i}}=${pairTex(p.q.slice(i * 2, i * 2 + 2))}`}</MathFormula><MathFormula>{`k_{${i}}=${pairTex(p.k.slice(i * 2, i * 2 + 2))}`}</MathFormula></button>)}</div>
        <p className="rope-caption">{t('groupHint')}</p>
        <Formula>{FORMULAS.position}</Formula>
        <div className="rope-grid rope-position-grid">
          <div><h3>{t('beforeShift')}</h3><MathFormula>{String.raw`m=${p.m},\ n=${p.n},\ \theta_{${pair}}=${FREQUENCIES[pair]}`}</MathFormula><Plane title={t('beforeShift')} vectors={pairVectors(p.qRotated, p.kRotated)} limit={1.35}/><div className="rope-pair-values"><MathFormula>{String.raw`\varphi_{${pair}}\approx${format(p.pairs[pair].angle, 2)}^{\circ},\quad q_i'{}^\top k'_i\approx${format(p.pairs[pair].raw)}`}</MathFormula><MathFormula>{`q'_m=${pairTex(p.qRotated.slice(pair * 2, pair * 2 + 2))}`}</MathFormula><MathFormula>{`k'_n=${pairTex(p.kRotated.slice(pair * 2, pair * 2 + 2))}`}</MathFormula></div></div>
          <div><h3>{t('afterShift')}</h3><MathFormula>{String.raw`m+s=${p.m + config.shift},\ n+s=${p.n + config.shift}`}</MathFormula><Plane title={t('afterShift')} vectors={pairVectors(p.qShifted, p.kShifted)} limit={1.35}/><div className="rope-pair-values"><MathFormula>{String.raw`\varphi_{${pair}}\approx${format(p.pairs[pair].shiftedAngle, 2)}^{\circ},\quad q_i'{}^\top k'_i\approx${format(p.pairs[pair].shiftedRaw)}`}</MathFormula><MathFormula>{`q'_{m+s}=${pairTex(p.qShifted.slice(pair * 2, pair * 2 + 2))}`}</MathFormula><MathFormula>{`k'_{n+s}=${pairTex(p.kShifted.slice(pair * 2, pair * 2 + 2))}`}</MathFormula></div></div>
        </div>
        <Range label={t('shiftInput')} value={config.shift} min={0} max={32} onChange={v => change('shift', v)} testId="rope-shift"/>
        <div className="rope-result" data-testid="rope-shift-result"><Check size={18}/><span>{t('headDot')}</span><MathFormula>{String.raw`(q'_m)^\top k'_n\approx${format(p.raw, 6)}`}</MathFormula><MathFormula>{String.raw`(q'_{m+s})^\top k'_{n+s}\approx${format(p.shiftedRaw, 6)}`}</MathFormula></div><p>{t('shiftConclusion')}</p>
        <h3 className="rope-subheading">{t('whyRelative')}</h3><p>{t('dotAngleLead')}</p><Formula>{FORMULAS.dotAngle}</Formula><p>{t('relativeLead')}</p><Formula>{FORMULAS.angleDifference}</Formula><p>{t('transposeLead')}</p><Formula>{FORMULAS.relative}</Formula>
        <details className="rope-detail"><summary>{t('transposeDetail')}</summary><p>{t('transposeNote')}</p><Formula>{FORMULAS.transpose}</Formula><Formula>{FORMULAS.inverse}</Formula></details>
        <p className="rope-note">{t('matchNotDistance')}</p>
      </div></section>

      {!embedded && <>
      <section className="rope-section" data-testid="rope-attention"><div className="algorithm-explanation">
        <SectionTitle id="rope-attention" number="04" title={t('attention')} lead={t('attentionLead')}/>
        <div className="rope-attention-controls"><label className="rope-checkbox"><input type="checkbox" checked={config.attentionRoPE} onChange={event => change('attentionRoPE', event.target.checked)} data-testid="rope-attention-toggle"/>{t('ropeSwitch')}</label><ContentSelect t={t} value={config.attentionContent} onChange={v => change('attentionContent', v)} all={false} testId="rope-attention-content"/><MathFormula>{String.raw`d_h=${HEAD_DIM},\quad m=${model.attention.queryPosition}`}</MathFormula></div>
        <Formula>{FORMULAS.attention}</Formula><p className="rope-caption">{t('causal')}</p>
        <div className="rope-attention-layout"><div className="rope-table-wrap"><table className="rope-table"><thead><tr><th>{t('token')}</th><th>{t('rawDot')}</th><th>{t('scaledScore')}</th><th>{t('weight')}</th></tr></thead><tbody>{model.attention.rows.map(row => <tr key={row.token} data-selected={row.token === keyIndex}><td><button type="button" aria-pressed={row.token === keyIndex} aria-label={`${t('inspectToken')} ${row.token}`} onClick={() => setKeyIndex(row.token)} data-testid={`rope-key-${row.token}`}><span>{t(`token${row.token}`)}</span><small>{t('positionLabel')} {row.token}</small></button></td><td>{format(row.raw)}</td><td>{format(row.score)}</td><td><span className="rope-weight"><span style={{ width: `${row.weight * 100}%` }}/></span><strong>{(row.weight * 100).toFixed(1)}%</strong></td></tr>)}</tbody></table></div>
          <div className="rope-inspector"><h3>{t('selectedKey')} · {t(`token${keyIndex}`)}</h3><div className="rope-contributions">{selectedKey.contributions.map((contribution, i) => <button type="button" key={i} aria-pressed={pair === i} onClick={() => setPair(i)}><span>{t('group')} {i}</span><MathFormula>{`${format(contribution)}`}</MathFormula></button>)}</div><p className="rope-caption">{t('pairContribution')}</p><div className="rope-vector-values"><span>{t('queryVector')}<MathFormula>{vectorTex(model.attention.q.slice(pair * 2, pair * 2 + 2))}</MathFormula></span><span>{t('keyVector')}<MathFormula>{vectorTex(selectedKey.rotatedKey.slice(pair * 2, pair * 2 + 2))}</MathFormula></span></div><Formula>{String.raw`${format(model.attention.q[pair * 2])}\times${format(selectedKey.rotatedKey[pair * 2])}+${format(model.attention.q[pair * 2 + 1])}\times${format(selectedKey.rotatedKey[pair * 2 + 1])}\approx${format(selectedKey.contributions[pair])}`}</Formula><Formula>{String.raw`s_{5,${keyIndex}}=\frac{${format(selectedKey.raw)}}{\sqrt{8}}\approx${format(selectedKey.score)}`}</Formula><Formula>{String.raw`a_{5,${keyIndex}}=\frac{\exp(${format(selectedKey.score)})}{${format(model.attention.denominator)}}\approx${format(selectedKey.weight, 4)}`}</Formula></div>
        </div><p>{t('scoreNote')}</p>
        <h3 className="rope-subheading">{t('outputTitle')}</h3><div className="rope-value-strip">{model.attention.rows.map(row => <div key={row.token}><span>{t(`token${row.token}`)}</span><MathFormula>{`V_{${row.token}}=${row.value}`}</MathFormula><small>{(row.weight * 100).toFixed(1)}%</small></div>)}</div><Formula>{String.raw`o_5=\sum_{j=0}^{5}a_{5,j}V_j\approx${format(model.attention.output, 4)}`}</Formula><p className="rope-caption">{t('outputNote')}</p>
      </div></section>

      </>}
      <section className="rope-section" data-testid="rope-frequencies"><div className="algorithm-explanation">
        <SectionTitle id="rope-frequencies" number={embedded ? String(startNumber + 2).padStart(2, '0') : "05"} title={t(embedded ? 'embeddedFrequencies' : 'frequencies')} lead={t('frequencyLead')}/>
        <Formula>{FORMULAS.frequency}</Formula><p>{t('frequencyDef')}</p>
        <div className="rope-controls rope-frequency-controls"><label className="rope-control"><span>{t('distance')}<input type="number" min="0" max="8192" step="1" value={config.distance} aria-label={t('distance')} onChange={event => change('distance', Math.min(8192, Math.max(0, Math.round(Number(event.target.value)))))} data-testid="rope-distance-number"/></span><input type="range" min="0" max="8192" step="1" value={config.distance} aria-label={t('distance')} onChange={event => change('distance', Number(event.target.value))} data-testid="rope-distance"/></label><ContentSelect t={t} value={config.content} onChange={v => change('content', v)} testId="rope-frequency-content"/></div>
        <div className="rope-presets"><span>{t('nearReturn')}</span>{[0, 6, 63, 628, 6283].map(value => <button type="button" key={value} aria-pressed={config.distance === value} onClick={() => change('distance', value)} data-testid={`rope-distance-${value}`}>{value}</button>)}</div>
        <div className="rope-frequency-grid">{model.frequencies.map(row => <div className="rope-frequency" key={row.id}><h3>{t('group')} {row.id}<MathFormula>{String.raw`\theta_{${row.id}}=${row.frequency}`}</MathFormula></h3><Plane title={`${t('group')} ${row.id}`} vectors={[{ v: row.q, tone: 'q', label: t('qLabel') }, { v: row.rotated, tone: 'k', label: t('kLabel'), dashed: true }]} limit={1.35}/><dl><div><dt>{t('oneTurn')}</dt><dd>{format(row.period, 2)}</dd></div><div><dt>{t('turns')}</dt><dd>{format(row.turns, 4)}</dd></div><div><dt>{t('contribution')}</dt><dd>{format(row.contribution, 4)}</dd></div></dl></div>)}</div>
        <p className="rope-caption">{t('notExact')}</p><Formula>{FORMULAS.sum}</Formula><div className="rope-result" data-testid="rope-frequency-total"><span>{t('total')}</span><MathFormula>{String.raw`${model.frequencies.map(row => `(${format(row.contribution)})`).join('+')}\approx${format(model.frequencyRaw)}`}</MathFormula></div>
        <h3 className="rope-subheading">{t('learningTitle')}</h3><p>{t('learningNote')}</p><p className="rope-note">{t('farNote')}</p>
      </div></section>
      </SGLangKnowledgeGroup>
      {!embedded && <RoPETypes config={typesConfig} setConfig={setTypesConfig}/>}
      {!embedded && <PracticeBridge chapter="rope"/>}
      {!embedded && <section className="rope-section rope-sources"><h2 data-section-anchor="rope-sources">{t('sources')}</h2><a href="https://arxiv.org/html/2104.09864v5#S3" target="_blank" rel="noreferrer">{t('sourcePaper')}</a><p>{t('sourceScope')}</p></section>}

    </div>
  </div></div>;
}

export { Plane as VectorPlane };
export default function RoPE() {
  const [config, setConfig] = useExperimentState('RoPE.config', { ...ROPE_DEFAULTS });
  return <RoPEContent config={config} setConfig={setConfig}/>;
}
