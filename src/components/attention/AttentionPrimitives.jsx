import React from 'react';
import {MathFormula} from '../linear-attention/MathFormula';
import {format} from '../rope/model';

export function Formula({ children }) { return <div className="attn-formula"><MathFormula block>{children}</MathFormula></div>; }
export function Heading({id,n,title,lead}) {
  return <div className="attn-heading"><span>{n}</span><div><h2 data-section-anchor={id}>{title}</h2>{lead&&<p>{lead}</p>}</div></div>;
}
export function Matrix({ name, values, onColumnSelect, selectedColumn = -1, selectedRow = -1, columnGroups, selectedGroup = -1, precision = 2 }) {
  return <div className="attn-matrix" data-matrix={name}><MathFormula>{String.raw`${name}: ${values.length}\times${values[0].length}`}</MathFormula><div className="attn-matrix-values" style={{ gridTemplateColumns: `repeat(${values[0].length}, minmax(0,1fr))` }}>{values.flatMap((row, i) => row.map((value, j) => {
    const Cell = onColumnSelect ? 'button' : 'span';
    return <Cell key={`${i}-${j}`} type={onColumnSelect ? 'button' : undefined} aria-label={onColumnSelect ? `${name}[${i},${j}]` : undefined} aria-pressed={onColumnSelect ? selectedColumn === j : undefined} onClick={onColumnSelect ? () => onColumnSelect(j) : undefined} data-head={columnGroups?.[j]} data-head-selected={columnGroups ? columnGroups[j] === selectedGroup : undefined} data-highlight={selectedRow === i || selectedColumn === j} data-selected={selectedRow === i && selectedColumn === j} data-masked={!Number.isFinite(value)}><MathFormula>{Number.isFinite(value) ? format(value, precision) : String.raw`-\infty`}</MathFormula></Cell>;
  }))}</div></div>;
}
export function VectorCells({ name, values, column = false, selectedIndex = -1, onSelect, precision = 2, dimensionOnly = false }) {
  return <div className={`attn-vector ${column ? 'attn-vector-column' : ''}`} data-vector={name}><MathFormula>{dimensionOnly ? String.raw`${name}\in\mathbb R^{${values.length}}` : String.raw`${name}: ${column ? values.length : 1}\times${column ? 1 : values.length}`}</MathFormula><div className="attn-vector-cells">{values.map((value, i) => {
    const Cell = onSelect ? 'button' : 'span';
    return <Cell key={i} type={onSelect ? 'button' : undefined} aria-label={onSelect ? `${name}[${i}]` : undefined} aria-pressed={onSelect ? selectedIndex === i : undefined} onClick={onSelect ? () => onSelect(i) : undefined} data-highlight={selectedIndex === i}><small>{i}</small><MathFormula>{format(value, precision)}</MathFormula></Cell>;
  })}</div></div>;
}
export function RoPEPairArithmetic({ kind, pair, headId, t }) {
  const symbol = kind === 'q' ? 'q' : 'k';
  return <article className="attn-rope-pair" data-testid={`attention-rope-pair-${kind}`}>
    <div className="attn-pair-title"><strong>{t(kind === 'q' ? 'queryRow' : 'keyRow')} {pair.token}</strong><MathFormula>{String.raw`${symbol}_{${pair.token},${headId}}`}</MathFormula></div>
    <div className="attn-pair-angle"><span>{t('ropeAngle')}</span><MathFormula>{String.raw`p=${pair.position},\quad\theta=${pair.theta},\quad\alpha=p\theta=${format(pair.angle,3)}`}</MathFormula></div>
    <div className="attn-rope-product"><Matrix name={String.raw`R(\alpha)`} values={pair.matrix} precision={3}/><MathFormula>{String.raw`\times`}</MathFormula><VectorCells name={symbol} values={pair.input} column precision={3}/><MathFormula>{String.raw`\approx`}</MathFormula><VectorCells name={symbol+"'"} values={pair.rotated} column precision={3}/></div>
    <h4>{t('ropeComponents')}</h4>
    <Formula>{String.raw`\begin{aligned}${symbol}'_0&=${symbol}_0\cos\alpha-${symbol}_1\sin\alpha\\&\approx(${format(pair.input[0],3)})(${format(pair.cosine,4)})-(${format(pair.input[1],3)})(${format(pair.sine,4)})\\&\approx${format(pair.rotated[0],4)}\end{aligned}`}</Formula>
    <Formula>{String.raw`\begin{aligned}${symbol}'_1&=${symbol}_0\sin\alpha+${symbol}_1\cos\alpha\\&\approx(${format(pair.input[0],3)})(${format(pair.sine,4)})+(${format(pair.input[1],3)})(${format(pair.cosine,4)})\\&\approx${format(pair.rotated[1],4)}\end{aligned}`}</Formula>
  </article>;
}
