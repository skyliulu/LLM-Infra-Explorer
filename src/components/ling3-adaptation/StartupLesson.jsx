import React from 'react';
import { ArrowLeft, ChevronRight, FileCode2, ExternalLink, Bug, Layers, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import { outlineHref } from '../../lib/chapter-outlines';
import DiagramArrow from '../diagram/DiagramArrow';
import { MathFormula } from '../linear-attention/MathFormula';
import { ProjectionComparison, CodeText } from './SourceLesson';
import { i18n as copy } from './startup-content';
import { i18n as traceCopy } from './config-trace-content';
import { i18n as baseCopy } from './content';
import { i18n as sourceCopy } from './source-content';
import {
  stageWork,
  guideSource,
  buildSteps,
  deriveConstruction,
  breakpointFor,
  fileLabels,
} from './startup-guide';
import { F, LAYERS, hf } from './model';
import release from '../model-loading/ling-release.json';
import './startup-lesson.css';

function useGuide() {
  const [lang] = useLanguage();
  return {
    lang,
    t: (k) => copy[lang][k],
    trace: (k) => traceCopy[lang][k],
    base: (k) => baseCopy[lang][k],
    lesson: (k) => sourceCopy[lang][k],
  };
}

export function ViewChooser({ view, change }) {
  const { t } = useGuide();
  return (
    <div className="sg-tabs" role="group" aria-label={t('switch')}>
      {['run', 'implement', 'debug'].map((v) => (
        <button type="button" key={v} aria-pressed={view === v} onClick={() => change(v)}>
          {t(v)}
        </button>
      ))}
    </div>
  );
}

function Files({ refs, open }) {
  const { lang, t } = useGuide();
  return (
    <div className="sg-links">
      <small>{t('hint')}</small>
      {refs.map((ref) => {
        const { file, cue, segments } = guideSource(ref, lang);
        return (
          <button key={ref} data-source={ref} aria-haspopup="dialog" onClick={() => open(ref)}>
            <FileCode2 size={17} />
            <span>
              <code>
                {file.split('/').slice(-2).join('/')} · L{segments[0].start}
              </code>
              {fileLabels[ref] && <strong>{fileLabels[ref]}</strong>}
              <span>{cue}</span>
            </span>
            <ChevronRight size={15} />
          </button>
        );
      })}
    </div>
  );
}

export function IntoModel({ enter }) {
  const { t } = useGuide();
  return (
    <button className="sg-enter" onClick={enter}>
      <Layers size={16} />
      {t('open')}
      <ChevronRight size={17} />
    </button>
  );
}

export function Implementation({ m, open, enter, layer }) {
  const { t, trace, lesson, base } = useGuide();
  const key = m.blocked ? m.fault : m.key;
  const selected = m.key === 'pools' ? deriveConstruction(3, layer) : null;
  return (
    <div className="sg-plan">
      <div className="sg-task">
        <b>{trace(m.custom ? 'adapt' : 'reuse')}</b>
        <p>{trace('actions')[m.key]}</p>
        {key === 'init' ? (
          <div className="sg-parent">
            <code>BailingHybridConfig</code>
            <span>{base('inherits')}</span>
            <DiagramArrow size={18} />
            <code>PretrainedConfig</code>
          </div>
        ) : (
          <small>{t(m.custom ? 'change' : 'use')}</small>
        )}
      </div>
      {m.key === 'weights' && <IntoModel enter={enter} />}
      {selected && (
        <div className="sg-selected" data-kind={layer.kind}>
          <strong>
            {base('layerPrefix')} {layer.id} · {selected.attention}
          </strong>
          <code>{selected.mapping}</code>
        </div>
      )}
      <Files refs={stageWork[key]} open={open} />
      {m.key === 'register' && (
        <details>
          <summary>{t('family')}</summary>
          <p>{lesson('familyText')}</p>
        </details>
      )}
      <div className="sg-result" data-error={m.blocked}>
        {m.blocked ? <Bug size={16} /> : <CheckCircle2 size={16} />}
        <div>
          <small>{t('target')}</small>
          <strong>{t('results')[key]}</strong>
        </div>
      </div>
    </div>
  );
}

function Practice({ question, answer }) {
  const { trace } = useGuide();
  return (
    <details>
      <summary>
        <Bug size={15} />
        <span>
          <small>
            {trace('debug')} · <span className="ct-show">{trace('reveal')}</span>
            <span className="ct-hide">{trace('hide')}</span>
          </small>
          {question}
        </span>
        <ChevronRight className="sg-toggle" size={15} />
      </summary>
      <p>{answer}</p>
    </details>
  );
}

function Breakpoint({ m }) {
  const { file, line, start, lines } = breakpointFor(m);
  return (
    <div className="sg-snippet">
      <code>
        {file.split('/').slice(-2).join('/')} · L{line}
      </code>
      <pre>
        {lines.map((text, i) => (
          <span key={start + i} className="sl-line" data-highlight={start + i === line}>
            <span className="sl-line-number">{start + i}</span>
            <span>
              <CodeText text={text} />
            </span>
          </span>
        ))}
      </pre>
    </div>
  );
}
export function DebugLab({ m, showSource, simulate, enter }) {
  const { t, trace } = useGuide();
  const [, , question, answer, watch] = trace('stages')[m.blocked ? m.fault : m.key];
  const extras = {
    init: [['why', 'whyAnswer']],
    weights: [
      ['shared', 'sharedAnswer'],
      ['branch', 'layerNote'],
      ['same', 'sameAnswer'],
    ],
    pools: [
      ['poolQuestion', 'poolAnswer'],
      ['layerDebug', 'layerAnswer'],
    ],
  };
  const test = ['register', 'lookup'].includes(m.key) ? 'missing' : m.key === 'reports' ? 'late' : null;
  return (
    <div className="sg-lab">
      <strong>{t('predict')}</strong>
      <Practice question={question} answer={answer} />
      {(extras[m.key] || []).map(([q, a]) => (
        <Practice key={q} question={trace(q) || t(q)} answer={trace(a) || t(a)} />
      ))}
      {test && !m.blocked && (
        <button className="sg-test" onClick={() => simulate(test)}>
          <Bug size={16} />
          {trace(test)}
        </button>
      )}
      {m.key === 'weights' && <IntoModel enter={() => enter(3)} />}
      <div className="sg-watch">
        <b>{t('debugCall')}</b>
        <Breakpoint m={m} />
        <p>{watch}</p>
        <button onClick={showSource}>
          <FileCode2 size={16} />
          {t('trace')}
        </button>
      </div>
    </div>
  );
}

function LayerSelector({ model, onLayer }) {
  const { t, base } = useGuide();
  const { layer, kind, attention, ffn, mapping } = model;
  return (
    <div className="sg-layers">
      <label>
        {t('layers')}
        <select value={layer.id} onChange={(e) => onLayer(Number(e.target.value))}>
          {LAYERS.map((l) => (
            <option key={l.id} value={l.id}>
              {l.id} · {l.kind.toUpperCase()} · {base(l.ffn)}
            </option>
          ))}
        </select>
      </label>
      <div className="sg-grid">
        {LAYERS.map((l) => (
          <button
            key={l.id}
            aria-pressed={l.id === layer.id}
            data-kind={l.kind}
            aria-label={base('layerPrefix') + ' ' + l.id + ' ' + l.kind.toUpperCase()}
            onClick={() => onLayer(l.id)}
          >
            {l.id}
            <small>{l.kind.toUpperCase()}</small>
          </button>
        ))}
      </div>
      <small>{t('group')}</small>
      <div className="sg-selected" data-kind={layer.kind}>
        <strong>
          {base('layerPrefix')} {layer.id} · {attention} · {ffn}
        </strong>
        <code>attention_type = {kind ? 0 : 1}</code>
        <span>
          {t('local')}
          <code>{mapping}</code>
        </span>
      </div>
    </div>
  );
}

function LayerExercise({ model }) {
  const { t } = useGuide();
  const { key, layer, kind, attention, ffn, mapping } = model;
  const answers = { decoder: 'branches', attention: kind ? 'kda' : 'mla', ffn: layer.ffn };
  const values = { id: layer.id, attention, ffn, mapping };
  const render = (k) => t('exercise')[k].replace(/\{(\w+)\}/g, (_, name) => values[name]);
  return <Practice question={render(key)} answer={render(answers[key])} />;
}
function BuildDetail({ model, open }) {
  const { t, base, lesson, trace } = useGuide();
  const { key, layer, kind, parent, attention, ffn, refs } = model;
  const ref = {
    registry: 'registration',
    root: 'entry',
  }[key];
  const info = lesson('lessons')[ref];
  return (
    <div className="sg-explain" key={key + layer.id}>
      <p>
        {key === 'attention'
          ? kind
            ? t('kdaExample')
            : base('mlaAdapt')
          : key === 'ffn'
            ? base('ffnAdapt')
            : t('steps')[key]}
      </p>
      {key === 'attention' && (
        <div className="sg-inherit">
          <code>{attention}</code>
          <span>{base('inherits')}</span>
          <DiagramArrow direction="down" size={19} />
          <code>{parent}</code>
        </div>
      )}
      {key === 'decoder' && (
        <div className="sg-inherit">
          <code>{attention}</code>
          <DiagramArrow direction="down" size={19} />
          <code>{ffn}</code>
        </div>
      )}
      {key === 'attention' && kind && (
        <div className="sg-flags">
          <a href={hf('config.json')} target="_blank" rel="noreferrer">
            {t('flags')}
            <ExternalLink size={12} />
          </a>
          {['no_kda_lora', 'kda_safe_gate', 'kda_lower_bound'].map((k) => (
            <code key={k}>
              {k} = {JSON.stringify(release.config[k])}
            </code>
          ))}
        </div>
      )}
      <Files refs={refs} open={open} />
      {model.layerAware && <LayerExercise model={model} />}
      {key === 'registry' && (
        <details>
          <summary>{t('family')}</summary>
          <p>{lesson('familyText')}</p>
        </details>
      )}
      {key === 'backbone' && <Practice question={trace('shared')} answer={trace('sharedAnswer')} />}
      {key === 'decoder' && (
        <>
          <Practice question={t('same')} answer={t('sameAnswer')} />
        </>
      )}
      {key === 'attention' && kind && (
        <details className="sg-projection">
          <summary>{t('projection')}</summary>
          <ProjectionComparison t={lesson} />
        </details>
      )}
      {key === 'ffn' && layer.ffn === 'moe' && (
        <details>
          <summary>{base('clampTitle')}</summary>
          <p>
            {base('routedLimit')} {layer.routedLimit ?? base('noClamp')} · {base('sharedLimit')}{' '}
            {layer.sharedLimit ?? base('noClamp')}
          </p>
          <p>{base('clampText')}</p>
          <MathFormula>{F.clamp}</MathFormula>
        </details>
      )}
      {key === 'load' && (
        <a href={outlineHref('ling3adaptation', 'ling-pack')}>
          {t('nextLesson')}
          <ChevronRight size={16} />
        </a>
      )}
      {info && (
        <div className="sg-objects">
          {info.nodes.map((node, index) => (
            <React.Fragment key={node}>
              {index > 0 && <DiagramArrow direction="down" size={16} />}
              <div>
                <code>{node}</code>
                <small>{info.facts[index]}</small>
              </div>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

export function ModelConstruction({ index, go, leave, advance, layer, onLayer, open }) {
  const { t } = useGuide();
  const model = deriveConstruction(index, layer);
  const last = index === buildSteps.length - 1;
  return (
    <section className="sg-build">
      <div className="sg-breadcrumb">
        <button onClick={leave}>
          <ArrowLeft size={15} />
          {t('resume')}
        </button>
        <h3 data-section-anchor="ling-architecture-layers">{t('entry')}</h3>
      </div>
      <p>{t('buildHint')}</p>
      <nav aria-label={t('entry')}>
        {buildSteps.map((id, i) => (
          <button key={id} aria-current={index === i ? 'step' : undefined} onClick={() => go(i)}>
            <small>08.{i + 1}</small>
            {t('stageTitles')[i]}
          </button>
        ))}
      </nav>
      <article className="ct-inspect">
        <header>
          <strong>
            08.{index + 1} · {model.symbol}
          </strong>
          <div className="sg-build-buttons">
            <button disabled={!index} onClick={() => go(index - 1)} aria-label={t('prev')}>
              <ArrowLeft size={15} />
            </button>
            <button onClick={last ? advance : () => go(index + 1)}>
              {t(last ? 'continue' : 'next')}
              <ChevronRight size={14} />
            </button>
          </div>
        </header>
        <div className={model.layerAware ? 'sg-layer-layout' : 'sg-basic'}>
          {model.layerAware && <LayerSelector model={model} onLayer={onLayer} />}
          <BuildDetail model={model} open={open} />
        </div>
      </article>
    </section>
  );
}
