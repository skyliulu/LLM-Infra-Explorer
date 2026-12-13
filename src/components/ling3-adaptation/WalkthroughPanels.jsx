import React, { useState } from 'react';
import { FileCode2, CircleHelp, ChevronRight, ChevronLeft } from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import { Sources } from './ConfigTrace';
import { i18n as trace } from './config-trace-content';
import { i18n } from './walkthrough-content';
import { i18n as lesson } from './source-content';
import { loadPath, reading, weightView } from './walkthrough';
import { filename } from '../model-loading/model';
import DiagramArrow from '../diagram/DiagramArrow';
import { MathFormula } from '../linear-attention/MathFormula';
import { ProjectionComparison } from './SourceLesson';
import './walkthrough.css';

export function useWalk() {
  const [lang] = useLanguage();
  return (key) => i18n[lang][key];
}
export function SourceButtons({ items, watch, onInspect, anchor }) {
  const [lang] = useLanguage(),
    [open, setOpen] = useState(null),
    t = useWalk();
  const selected = items.includes(open) ? reading(open, lang) : null;
  return (
    <div className="lw-source">
      <h3 className="lw-read" data-section-anchor={anchor}>
        {t('source')}
      </h3>
      {items.map((id) => {
        const file = reading(id, lang),
          short = file.file.split('/').pop();
        return (
          <button
            type="button"
            aria-haspopup="dialog"
            key={id}
            onClick={() => {
              onInspect?.();
              setOpen(id);
            }}
            title={file.cue}
          >
            <FileCode2 size={15} />
            <span>
              {short} · L{file.segments[0].start}
            </span>
          </button>
        );
      })}
      {selected && (
        <Sources
          title={selected.cue}
          example={selected}
          t={(key) => trace[lang][key]}
          watch={watch || selected.cue}
          caption={t('watch')}
          noteHint={t('hint')}
          explain={(article) => article.rows}
          onClose={() => setOpen(null)}
        />
      )}
    </div>
  );
}
export function Predict({ id, onInspect }) {
  const t = useWalk(),
    [question, answer] = t('quiz')[id];
  return (
    <details
      key={id}
      className="lw-predict"
      onToggle={(e) => {
        if (e.currentTarget.open) onInspect?.();
      }}
    >
      <summary>
        <CircleHelp size={16} />
        <span>{question}</span>
        <small>{t('answer')}</small>
      </summary>
      <p>{answer}</p>
    </details>
  );
}
export function WeightLab({ m, setCfg, base }) {
  const t = useWalk(),
    [lang] = useLanguage();
  const [projection, setProjection] = useState('Q'),
    [rank, setRank] = useState(2),
    [phase, setPhase] = useState(0);
  const v = weightView(m, projection, rank, phase),
    { part, worker, step } = v;
  const region = '[' + part.start + ', ' + part.end + ')';
  const [op, ...items] = loadPath[step];
  const focus = v.perRank[worker.rank];
  const prompt = [
    t('why')[step],
    v.sliced
      ? 'rank ' + worker.rank + ' · [' + focus.first + ', ' + focus.end + ') → ' + part.name + ' ' + region
      : '',
  ].join(' ');
  return (
    <div className="lw-weight" data-phase={op}>
      <div className="la-controls">
        <label>
          {base('tp')}
          <select
            value={m.config.tp}
            onChange={(e) => {
              const tp = Number(e.target.value);
              setRank(Math.min(worker.rank, tp - 1));
              setCfg({ ...m.config, tp });
            }}
          >
            {[2, 4, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          {t('rank')}
          <select value={worker.rank} onChange={(e) => setRank(Number(e.target.value))}>
            {m.ranks.map((r) => (
              <option key={r.rank} value={r.rank}>
                GPU {r.rank} · rank {r.rank}
              </option>
            ))}
          </select>
        </label>
        <small>{t('pick')}</small>
      </div>
      <div className="lw-board">
        <div className="lw-steps">
          {loadPath.map(([key], i) => (
            <button
              type="button"
              data-status={step > i ? 'passed' : step === i ? 'active' : 'pending'}
              aria-pressed={i === step}
              key={key}
              onClick={() => setPhase(i)}
            >
              <b>0{i + 1}</b>
              <span>
                {t('stops')[i]}
                <code>{['torch.empty', 'safe_open', 'load_weights', 'narrow', 'copy_'][i]}</code>
              </span>
            </button>
          ))}
        </div>
        <div className="lw-detail">
          <div className="lw-progress">
            <strong>{t('stops')[step]}</strong>
            <button disabled={!step} onClick={() => setPhase(step - 1)} aria-label={t('back')}>
              <ChevronLeft size={17} />
            </button>
            <button onClick={() => setPhase(v.written ? 0 : step + 1)}>
              {t(v.written ? 'start' : 'next')}
              <ChevronRight size={17} />
            </button>
          </div>
          <p aria-live="polite">{t('why')[step]}</p>
          <SourceButtons items={items} anchor="ling-pack-code" watch={prompt} />
          <div className="lw-data">
            <div className="lw-head">
              <span>{t('projection')}</span>
              <div>
                {m.packing.map((p) => (
                  <button
                    key={p.name}
                    aria-pressed={projection === p.name}
                    onClick={() => setProjection(p.name)}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </div>
            <code>{v.name}</code>
            <MathFormula>{'[' + v.rows + ',2560]'}</MathFormula> · BF16
            {step >= 1 &&
              (v.file ? (
                <small>
                  {filename(v.file.file)}
                  <br />
                  {t('offset')} <code>[{v.file.data_offsets.join(', ')})</code>
                </small>
              ) : (
                <small>{t('example')}</small>
              ))}
          </div>
          <div className="lw-bridge">
            <DiagramArrow direction="down" size={20} />
            <code>{v.mapped ? 'shard_id = ' + v.shard : 'MergedColumnParallelLinear'}</code>
          </div>
          <div className="lw-data" data-written={v.written}>
            <div className="lw-head">
              <strong>
                GPU {worker.rank} · {t('slot')}
              </strong>
              <MathFormula>{'[' + m.fusedRows + ',2560]'}</MathFormula>
            </div>
            <code>fused_qkvbfg_proj.weight</code>
            <div className="lw-bands">
              {m.packing.map((s) => (
                <span key={s.name} style={{ flex: s.rows }} data-active={v.mapped && s.name === part.name}>
                  <b>{s.name}</b>
                  {s.rows}
                </span>
              ))}
            </div>
            <small>{t('width')}</small>
            {v.sliced && (
              <div className="lw-copy">
                <small>{t('rows')}</small>
                <code>
                  loaded_weight[{focus.first}:{focus.end}, :]
                </code>
                <DiagramArrow direction="down" size={18} />
                <small>{t('dst')}</small>
                <code>
                  param.data[{part.start}:{part.end}, :]
                </code>
              </div>
            )}
            <strong>{t(v.written ? 'written' : v.sliced ? 'view' : 'empty')}</strong>
          </div>
        </div>
      </div>
      <div className="lw-ranks">
        {v.perRank.map((r) => (
          <button key={r.rank} aria-pressed={r.rank === worker.rank} onClick={() => setRank(r.rank)}>
            <b>
              GPU {r.rank} · rank {r.rank}
            </b>
            <span>
              head [{m.ranks[r.rank].headStart}, {m.ranks[r.rank].headEnd})
            </span>
            <span>{v.sliced ? part.name + ' [' + r.first + ', ' + r.end + ')' : t('notYet')}</span>
            <span>{v.mapped ? t('dst') + ' ' + region : '—'}</span>
          </button>
        ))}
      </div>
      <Predict id={projection === 'B' ? 1 : 0} />
      <details className="lw-fold">
        <summary>{t('lo')}</summary>
        <p>{t('loBody')}</p>
        <SourceButtons items={['lesson/kda-projection', 'split']} />
        <ProjectionComparison t={(key) => lesson[lang][key]} />
      </details>
      <details className="lw-fold">
        <summary>{t('extra')}</summary>
        <p>{base('aLogText')}</p>
        <SourceButtons items={['lesson/mapping']} />
        <div className="la-axis-chain">
          <MathFormula>{'[32]'}</MathFormula>
          <DiagramArrow size={18} />
          <MathFormula>{'[1,1,32,1]'}</MathFormula>
          <DiagramArrow size={18} />
          <MathFormula>{'[1,1,' + m.heads + ',1]'}</MathFormula>
          <code>A_log · FP32</code>
        </div>
      </details>
    </div>
  );
}
