import React from 'react';
import DiagramArrow from '../diagram/DiagramArrow';
import { MathFormula } from '../linear-attention/MathFormula';
import './source-lesson.css';

export function CodeText({ text }) {
  // Only tokenize the original text; no rewriting, synthetic lines or translated comments.
  return text
    .split(
      /("[^"\n]*"|'[^'\n]*'|#[^\n]*|\b(?:class|def|if|elif|else|return|for|in|from|import|None|True|False|super|self|assert)\b)/g,
    )
    .map((token, i) => (
      <span
        key={i}
        className={
          token.startsWith('#')
            ? 'sl-comment'
            : /^['"]/.test(token)
              ? 'sl-string'
              : /^(class|def|if|elif|else|return|for|in|from|import|None|True|False|super|self|assert)$/.test(
                    token,
                  )
                ? 'sl-keyword'
                : undefined
        }
      >
        {token}
      </span>
    ));
}
export function ProjectionComparison({ t }) {
  return (
    <div className="sl-comparison">
      <h4>{t('compare')}</h4>
      <p>{t('comparisonScope')}</p>
      <div className="sl-compare-lanes">
        <article>
          <strong>{t('kimi')}</strong>
          <small>{t('lowRank')}</small>
          <div className="sl-matrix">
            <code>hidden_states</code>
            <MathFormula>{'[T,2560]'}</MathFormula>
          </div>
          <DiagramArrow direction="down" size={18} />
          <div className="sl-matrix">
            <code>{t('firstGemm')}</code>
            <MathFormula>{'F_a,G_a:[T,128]'}</MathFormula>
          </div>
          <DiagramArrow direction="down" size={18} />
          <div className="sl-matrix">
            <code>{t('secondGemm')}</code>
            <MathFormula>{'F,G:[T,4096]'}</MathFormula>
          </div>
        </article>
        <article>
          <strong>{t('ling')}</strong>
          <small>{t('direct')}</small>
          <div className="sl-matrix">
            <code>hidden_states</code>
            <MathFormula>{'[T,2560]'}</MathFormula>
          </div>
          <DiagramArrow direction="down" size={18} />
          <div className="sl-matrix">
            <code>{t('directGemm')}</code>
            <MathFormula>{'F,G:[T,4096]'}</MathFormula>
            <MathFormula>{'W_F,W_G:[4096,2560]'}</MathFormula>
          </div>
        </article>
      </div>
      <p>{t('comparisonEnd')}</p>
    </div>
  );
}
