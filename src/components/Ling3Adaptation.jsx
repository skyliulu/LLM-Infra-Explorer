import React, { useEffect, useMemo, useState } from 'react';
import { Play, Pause, SkipForward, RotateCcw, ExternalLink, ChevronRight, ChevronLeft } from 'lucide-react';
import {
  LING_ADAPTATION_WORK,
  LING_ADAPTATION_OUTLINE,
  outlineHref,
  resolveOutlineSection,
} from '../lib/chapter-outlines';
import { useLanguage } from '../lib/LanguageContext';
import { useExperimentState } from '../lib/ExperimentContext';
import ChapterIcon from './ChapterIcon';
import DiagramArrow, { DiagramConnector } from './diagram/DiagramArrow';
import { MathFormula } from './linear-attention/MathFormula';
import { i18n } from './ling3-adaptation/content';
import KVJourney from './ling3-adaptation/KVJourney';
import AdaptationMap from './ling3-adaptation/AdaptationMap';
import ConfigTrace from './ling3-adaptation/ConfigTrace';
import { SourceButtons, Predict, WeightLab, useWalk } from './ling3-adaptation/WalkthroughPanels.jsx';
import { executionRefs, precisionRefs, serviceRefs, debugRefs } from './ling3-adaptation/walkthrough';
import {
  ADAPT_DEFAULTS,
  DISPATCH_DEFAULTS,
  MOE_DEFAULTS,
  LAYERS,
  STAGES,
  LAST,
  F,
  deriveAdaptState,
  deriveMoe,
  deriveDispatch,
  derivePrecision,
  source,
  hf,
  SGL_REV,
} from './ling3-adaptation/model';
import './ling3-adaptation/lesson.css';
const shape = (d) => '[' + d.join(',') + ']';
function Heading({ id, n, title, lead, t }) {
  const work = LING_ADAPTATION_WORK.find((item) => item.id === id),
    copy = work ? t('workRows')[id] : null;
  return (
    <>
      <div className="la-heading">
        <span>{work?.number || n}</span>
        <div>
          <h2 data-section-anchor={id}>{copy?.title || title}</h2>
          <p>{lead}</p>
        </div>
      </div>
    </>
  );
}
function Source({ url, t }) {
  return (
    <a className="la-source" href={url} target="_blank" rel="noreferrer">
      {t('source')}
      <ExternalLink size={12} />
    </a>
  );
}
function Flow({ children }) {
  const nodes = React.Children.toArray(children);
  return (
    <div className="la-flow">
      {nodes.map((child, i) => (
        <React.Fragment key={i}>
          {i > 0 && <DiagramConnector className="la-connector" length={24} />}
          <div className="la-node">{child}</div>
        </React.Fragment>
      ))}
    </div>
  );
}
function Foundations({ t }) {
  return (
    <nav className="la-links">
      {[
        ['#modelloading', 'moreLoading'],
        ['#attention?section=attention-mla', 'moreAttention'],
        ['#parallel', 'moreParallel'],
        ['#quantization', 'moreQuant'],
        ['#gpucudagraph', 'moreGpu'],
      ].map(([href, key]) => (
        <a href={href} key={key}>
          {t(key)}
        </a>
      ))}
    </nav>
  );
}
function Architecture({ m, setCfg, t }) {
  return (
    <section className="la-section" data-testid="ling-architecture">
      <Heading
        t={t}
        id="ling-architecture"
        n="01"
        title={t('architectureTitle')}
        lead={t('architectureLead')}
      />
      <ConfigTrace layer={m.layer} onLayer={(layer) => setCfg({ ...m.config, layer })} />
    </section>
  );
}
function Packing({ m, setCfg, t }) {
  const w = useWalk();
  return (
    <section className="la-section" data-testid="ling-pack">
      <Heading t={t} id="ling-pack" lead={w('scope')} />
      <WeightLab m={m} setCfg={setCfg} base={t} />
    </section>
  );
}

function Precision({ m, setCfg, t }) {
  const w = useWalk();
  const [format, setFormat] = useExperimentState('LingAdapt.precision', 'bf16'),
    p = derivePrecision(format, m.config.tp),
    row = t('formatRows').find((r) => r[0] === p.id);
  return (
    <section className="la-section" data-testid="ling-precision-work">
      <Heading t={t} id="ling-precision" n="06" title={t('precisionTitle')} lead={t('precisionLead')} />
      <div className="la-controls">
        <label>
          {t('tp')}
          <select value={m.config.tp} onChange={(e) => setCfg({ ...m.config, tp: Number(e.target.value) })}>
            {[2, 4, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          {t('format')}
          <select value={p.id} onChange={(e) => setFormat(e.target.value)}>
            {t('formatRows').map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <SourceButtons anchor="ling-precision-code" items={precisionRefs[p.id]} watch={row[2]} />
      <Predict id={5} />
      <div className="la-precision" data-testid="ling-precision">
        <code>{'inclusionAI/Ling-3.0-flash' + p.suffix}</code>
        <h4>{row[1]}</h4>
        <p>{row[2]}</p>
        <Flow>
          <>
            <small>{t('checkpoint')}</small>
            <code>quantization_config</code>
          </>
          <>
            <small>{t('detection')}</small>
            <code>{p.method || 'None'}</code>
          </>
          <>
            <small>{t('method')}</small>
            <code>{p.moeMethod}</code>
          </>
          <>
            <small>{t('postLoad')}</small>
            <code>
              {p.id === 'mxfp4'
                ? 'packed E2M1 + E8M0'
                : p.id === 'int4'
                  ? 'packed INT4 + scale'
                  : p.id === 'fp8'
                    ? 'E4M3 + scale'
                    : 'BF16'}
            </code>
          </>
        </Flow>
        {p.id === 'int4' && <p>{w('int4Scope')}</p>}
        <code>{p.linearMethod}</code>
        <p>{t('precisionRuntime')}</p>
        {p.quantized && (
          <>
            <p>{t('betaSplit')}</p>
            <MathFormula>
              {shape([p.fusedRows, 2560]) +
                '\\quad +\\quad B:' +
                shape([p.betaRows, 2560]) +
                '\\quad(\\mathrm{TP}=' +
                p.tp +
                ')'}
            </MathFormula>
          </>
        )}
        {p.id === 'mxfp4' && <p>{t('mxfp4Order')}</p>}
        {['fp8', 'mxfp4'].includes(p.id) && (
          <div className="la-align">
            <h4>{t('alignmentTitle')}</h4>
            <code>{'TP' + m.config.tp + ' · ETP=TP/EP'}</code>
            <div>
              {[
                [t('pureTp'), 768 / m.config.tp],
                [t('wholeExpert'), 768],
              ].map(([label, n]) => (
                <article key={label} data-valid={n % 128 === 0}>
                  <small>{label}</small>
                  <MathFormula>{'d_{expert,local}=' + n}</MathFormula>
                  <span>{t(n % 128 === 0 ? 'alignmentPass' : 'alignmentFail')}</span>
                </article>
              ))}
            </div>
            <p>{t('alignmentText')}</p>
          </div>
        )}
        <Source url={p.source} t={t} />
      </div>
      <p className="la-boundary">{t('precisionBoundary')}</p>
      <a className="la-local" href="#quantization">
        {t('moreQuant')}
      </a>
    </section>
  );
}

function Tensor({ label, dims, dtype }) {
  return (
    <div className="la-tensor">
      <small>{label}</small>
      <MathFormula>{shape(dims)}</MathFormula>
      {dtype && <code>{dtype}</code>}
    </div>
  );
}
function StageButton({ i, m, jump, t }) {
  return (
    <button
      onClick={() => jump(i)}
      data-status={i === m.step ? 'active' : i < m.step ? 'passed' : 'pending'}
      aria-pressed={i === m.step}
    >
      <small>{i + 1}</small>
      {t('stages')[i]}
    </button>
  );
}
function Execution({ cfg, setCfg, t }) {
  const w = useWalk();
  const [step, setStep] = useState(0),
    [isPlaying, setIsPlaying] = useState(false),
    m = useMemo(() => deriveAdaptState(step, cfg), [step, cfg]);
  const reset = () => {
      setStep(0);
      setIsPlaying(false);
    },
    handleNextStep = () => setStep((s) => Math.min(LAST, s + 1)),
    jump = (s) => {
      setStep(s);
      setIsPlaying(false);
    },
    togglePlay = () => {
      if (m.done) setStep(0);
      setIsPlaying(m.done ? true : !isPlaying);
    };
  useEffect(reset, [cfg.tp, cfg.layer, cfg.mode]);
  useEffect(() => {
    if (!isPlaying || m.done) return;
    const timer = setTimeout(handleNextStep, 1800);
    return () => clearTimeout(timer);
  }, [isPlaying, m.step, m.done]);
  const change = (key, value) => {
    setCfg({ ...m.config, [key]: value });
    reset();
  };
  return (
    <section className="la-section" data-testid="ling-execution" data-step={m.step}>
      <Heading t={t} id="ling-execution" n="03" title={t('executionTitle')} lead={t('executionLead')} />
      <div className="la-controls">
        <label>
          {t('layerLabel')}
          <select value={m.layer.id} onChange={(e) => change('layer', Number(e.target.value))}>
            {LAYERS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id + ' · ' + l.kind.toUpperCase() + ' · ' + t(l.ffn)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('mode')}
          <select value={m.config.mode} onChange={(e) => change('mode', e.target.value)}>
            {['prefill', 'decode'].map((id) => (
              <option key={id} value={id}>
                {t(id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('tp')}
          <select value={m.config.tp} onChange={(e) => change('tp', Number(e.target.value))}>
            {[2, 4, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="la-playback">
        <strong>
          {t('layerPrefix')} {m.layer.id} · {m.layer.kind.toUpperCase()} · {t('stages')[m.step]}
        </strong>
        <div className="chapter-playback">
          <button onClick={reset} aria-label={t('reset')}>
            <RotateCcw size={17} />
          </button>
          <button onClick={togglePlay} aria-label={t(isPlaying && !m.done ? 'pause' : 'play')}>
            {isPlaying && !m.done ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button
            disabled={m.done}
            onClick={() => {
              setIsPlaying(false);
              handleNextStep();
            }}
            aria-label={t('next')}
          >
            <SkipForward size={17} />
          </button>
        </div>
      </div>
      <label className="la-timeline">
        {t('timeline')}
        <input
          type="range"
          min="0"
          max={LAST}
          value={m.step}
          onChange={(e) => jump(Number(e.target.value))}
        />
        <output>
          {m.step} / {LAST}
        </output>
      </label>
      <div className="la-execution">
        <div className="la-stage-rail">
          {STAGES.map((id, i) => (
            <React.Fragment key={id}>
              {i > 0 && <DiagramConnector className="la-down" length={14} />}
              <StageButton i={i} m={m} jump={jump} t={t} />
            </React.Fragment>
          ))}
        </div>
        <div className="la-compact-rail">
          {[0, 1, 2, 3, 4].map((row) => (
            <React.Fragment key={row}>
              <div className="la-compact-row" data-reverse={row % 2 === 1}>
                <StageButton i={row * 2} m={m} jump={jump} t={t} />
                <DiagramConnector length={16} />
                <StageButton i={row * 2 + 1} m={m} jump={jump} t={t} />
              </div>
              {row < 4 && (
                <div className="la-compact-drop" data-side={row % 2 === 0 ? 'right' : 'left'}>
                  <DiagramConnector length={16} />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
        <div className="la-stage-detail">
          <h3>
            {t('now')} · {t('stages')[m.step]}
          </h3>
          <p className="la-active-description">
            {t(m.layer.kind === 'kda' ? 'stageKda' : 'stageMla')[m.step]}
          </p>
          <div className="lw-pool">
            <span>
              {w('layers')} <b>{m.layer.id}</b>
            </span>
            <DiagramArrow size={16} />
            <code>{m.layer.kind === 'kda' ? 'MambaPool' : 'MLATokenToKVPool'}</code>
            <span>
              {w('pool')} <b>{m.layer.stateIndex}</b>
            </span>
          </div>
          <SourceButtons
            anchor="ling-execution-code"
            items={executionRefs(m)}
            watch={t(m.layer.kind === 'kda' ? 'stageKda' : 'stageMla')[m.step]}
            onInspect={() => setIsPlaying(false)}
          />
          <Predict id={2} onInspect={() => setIsPlaying(false)} />
          {m.step === 0 && (
            <div className="la-metadata" data-testid="ling-metadata">
              <Flow>
                <>
                  <code>ForwardBatch</code>
                  <code>req_pool_indices</code>
                  <MathFormula>{'[4]'}</MathFormula>
                  <code>
                    {m.config.mode === 'prefill' ? 'extend_start_loc / extend_seq_lens' : 'seq_lens'}
                  </code>
                  <MathFormula>{m.config.mode === 'prefill' ? '[0],[' + m.n + ']' : '[4]'}</MathFormula>
                </>
                <>
                  <code>
                    {m.layer.kind === 'kda'
                      ? 'get_mamba_indices → LinearAttnForwardMetadata'
                      : 'full_attn_backend.init_forward_metadata'}
                  </code>
                  <code>{m.layer.kind === 'kda' ? 'mamba_cache_indices' : 'out_cache_loc'}</code>
                  <MathFormula>
                    {m.layer.kind === 'kda' ? '[1]' : m.config.mode === 'prefill' ? '[4,5,6]' : '[7]'}
                  </MathFormula>
                  {m.layer.kind === 'kda' && (
                    <>
                      <code>query_start_loc</code>
                      <MathFormula>{'[0,' + m.n + ']'}</MathFormula>
                    </>
                  )}
                </>
              </Flow>
            </div>
          )}
          <details className="lw-fold">
            <summary>{w('math')}</summary>
            <div className="la-tensors">
              <Tensor label="hidden_states" dims={[m.n, 2560]} dtype="BF16" />
              {m.layer.kind === 'kda' ? (
                <>
                  <Tensor label={t('mixed')} dims={m.mixedQkv} dtype="BF16" />
                  <Tensor label={t('betaRaw')} dims={m.beta} />
                  <Tensor label={t('forgetRaw')} dims={m.forget} />
                  <Tensor label={t('abiForget')} dims={m.forgetAttn} />
                  <Tensor label={t('abiBeta')} dims={m.betaAttn} />
                  <Tensor label={t('coreShape')} dims={m.core} />
                </>
              ) : (
                <>
                  <Tensor label="q · content + RoPE" dims={[m.n, m.heads, 192]} />
                  <Tensor label="cKV + kR" dims={[m.n, 576]} />
                  <Tensor label={t('coreShape')} dims={[m.n, m.heads, 128]} />
                </>
              )}
              <Tensor label={t('partialShape')} dims={m.localOutput} />
            </div>
            <>{m.layer.kind === 'kda' && <p className="la-scope">{t('abiView')}</p>}</>
          </details>
          <p className="la-scope">{t('rankScope')}</p>
          <div className="la-rank-grid la-device-grid">
            {m.ranks.map((r) => (
              <article
                key={r.rank}
                data-write={m.layer.kind === 'kda' ? r.coreWriting || r.historyWriting : r.historyWriting}
              >
                <header>
                  <strong>
                    {t('localCard')} {r.rank}
                  </strong>
                  <code>DP0 · rank {r.rank}</code>
                  <code>
                    {m.layer.kind === 'kda'
                      ? 'req_pool_idx=4 → mamba_pool_idx=1'
                      : 'req_pool_idx=4 → out_cache_loc'}
                  </code>
                </header>
                <small>{t('headRange')}</small>
                <code>{'[' + r.headStart + ',' + r.headEnd + ')'}</code>
                {m.layer.kind === 'kda' ? (
                  <>
                    <Tensor label={t('stateShape')} dims={r.state} dtype="FP32" />
                    <div className="la-progress">
                      <small>{t('stateLength')}</small>
                      <strong data-testid={'temporal-' + r.rank}>{r.stateAt}</strong>
                      <i style={{ width: (r.stateAt / (m.prefix + m.n)) * 100 + '%' }} />
                    </div>
                    <Tensor label={t('convShape')} dims={r.conv} dtype="BF16" />
                    <div className="la-progress">
                      <small>{t('convLength')}</small>
                      <strong>{r.convAt}</strong>
                      <i style={{ width: (r.convAt / (m.prefix + m.n)) * 100 + '%' }} />
                    </div>
                  </>
                ) : (
                  <>
                    <Tensor label={t('kvShape')} dims={r.kv} dtype="BF16" />
                    <div className="la-kv-records">
                      {Array.from({ length: m.prefix + m.n }, (_, j) => (
                        <span key={j} data-valid={j < r.kvAt} data-new={j >= m.prefix}>
                          {'loc ' + (4 + j)}
                        </span>
                      ))}
                    </div>
                    <small>
                      {t('kvLength')} {r.kvAt}
                    </small>
                    <code>{r.kvBytes + ' bytes'}</code>
                  </>
                )}
                <footer>
                  {(m.layer.kind === 'kda' ? r.coreWriting || r.historyWriting : r.historyWriting)
                    ? (m.layer.kind === 'kda' ? (m.step === 3 ? 'conv[0]' : 'temporal') : 'kv_buffer[i]') +
                      ' · ' +
                      t('writing')
                    : m.step === 4
                      ? t('reading')
                      : t('ready')}
                </footer>
              </article>
            ))}
          </div>
        </div>
      </div>
      <details className="lw-fold">
        <summary>{w('gate')}</summary>
        <div className="la-safe">
          <h3>{t('safeTitle')}</h3>
          <p>{t('safeText')}</p>
          <MathFormula block>{F.safe}</MathFormula>
          <MathFormula block>{F.gateRange}</MathFormula>
          <p>{t('safeVariables')}</p>
          <div className="la-gate-formulas">
            <MathFormula>{F.normGate}</MathFormula>
            <MathFormula>{F.mlaGate}</MathFormula>
          </div>
          <a className="la-local" href="#attention?section=attention-kda">
            {t('moreAttention')}
          </a>
        </div>
      </details>
    </section>
  );
}
function MoeOwnership({ t }) {
  const w = useWalk();
  const [cfg, setCfg] = useExperimentState('LingAdapt.moe', MOE_DEFAULTS),
    m = deriveMoe(cfg),
    change = (key, value) =>
      setCfg({ ...m.config, [key]: value, ...(key === 'backend' ? { duplicateShared: false } : {}) });
  return (
    <section className="la-section" data-testid="ling-moe">
      <Heading t={t} id="ling-moe" n="04" title={t('moeTitle')} lead={t('moeLead')} />
      <p className="la-scope">{t('moeScope')}</p>
      <div className="la-controls">
        <label>
          {t('ep')}
          <select value={m.config.ep} onChange={(e) => change('ep', Number(e.target.value))}>
            {[2, 4, 8].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <label>
          {t('backend')}
          <select value={m.config.backend} onChange={(e) => change('backend', e.target.value)}>
            {['standard', 'deepep'].map((id) => (
              <option key={id} value={id}>
                {t(id)}
              </option>
            ))}
          </select>
        </label>
        {m.config.backend === 'standard' && (
          <label className="la-check">
            <input
              type="checkbox"
              checked={m.config.duplicateShared}
              onChange={(e) => change('duplicateShared', e.target.checked)}
            />
            {t('duplicate')}
          </label>
        )}
      </div>
      <SourceButtons
        anchor="ling-moe-code"
        items={[
          'class/BailingMoEGate',
          'class/TopK',
          m.config.backend === 'standard' ? 'class/BailingMoE:ling-moe' : 'lesson/moe',
          'tp_sum',
        ]}
        watch={t(m.config.backend === 'standard' ? 'standardText' : 'deepepText')}
      />
      <Predict id={3} />
      <p>{t('routerDetail')}</p>
      <Flow>
        <code>scores = sigmoid(logits)</code>
        <>
          <code>scores_for_choice = scores + bias</code>
          <code>group Top2 sum → Top4 groups → Top8 IDs</code>
        </>
        <code>weights = normalize(scores.gather(IDs))</code>
      </Flow>
      <MathFormula block>{F.sum}</MathFormula>
      <div className="la-moe-pipeline">
        <header>
          <code>token → Top8</code>
          <div className="la-expert-tokens">
            {m.routes.map((r) => (
              <span key={r.expert}>
                E{r.expert}
                <small>rank {r.rank}</small>
              </span>
            ))}
          </div>
        </header>
        <DiagramArrow direction="down" size={22} />
        <p className="la-transfer">
          {t(m.config.backend === 'standard' ? 'standardInput' : 'dispatchInput')}
        </p>
        <div className="la-rank-grid">
          {m.ranks.map((r) => (
            <article key={r.rank}>
              <h4>
                {t('localCard')} {r.rank} · EP rank {r.rank}
              </h4>
              <small>{t('expertRange')}</small>
              <code>{'[' + r.start + ',' + r.end + ')'}</code>
              <small>{t('localExperts')}</small>
              <div className="la-expert-tokens">
                {!r.owned.length && <small>{w('noExpert')}</small>}
                {r.owned.map((e) => (
                  <span key={e.expert}>
                    E{e.expert}
                    <small>{'local ' + e.local}</small>
                  </span>
                ))}
              </div>
              <dl>
                <dt>{t('routed')}</dt>
                <dd>
                  <MathFormula>{r.routed.toFixed(4)}</MathFormula>
                </dd>
                {m.config.backend === 'standard' && (
                  <>
                    <dt>{t('shared')}</dt>
                    <dd>
                      <MathFormula>{r.shared.toFixed(4)}</MathFormula>
                    </dd>
                    <dt>{t('partial')}</dt>
                    <dd>
                      <MathFormula>{r.total.toFixed(4)}</MathFormula>
                    </dd>
                  </>
                )}
              </dl>
              <MathFormula>{shape([m.perRank, 1536, 2560])}</MathFormula>
              <code>w13 · BF16 / ETP1</code>
            </article>
          ))}
        </div>
        <DiagramArrow direction="down" size={22} />
        <p className="la-transfer">{t(m.config.backend === 'standard' ? 'sumRail' : 'combineOutput')}</p>
        <div className={'la-moe-result ' + (m.error ? 'error' : '')} data-testid="ling-moe-result">
          <div>
            <small>{t('observed')}</small>
            <strong>
              <MathFormula>{m.observed.toFixed(4)}</MathFormula>
            </strong>
          </div>
          <MathFormula>
            {m.config.backend === 'standard' ? '\\sum_r y_r' : 'y_{combine}+y_{shared}'}
          </MathFormula>
          <div>
            <small>{t('expected')}</small>
            <strong>
              <MathFormula>{m.expected.toFixed(4)}</MathFormula>
            </strong>
          </div>
        </div>
      </div>
      <p>{t('expertAxes')}</p>
      <p>{t(m.config.backend === 'standard' ? 'standardText' : 'deepepText')}</p>
      <p className="la-boundary">{t('moeBoundary')}</p>

      <div className="la-links">
        <a href="#parallel">{t('moreParallel')}</a>
        <a href="#dpattention">{'DP Attention'}</a>
      </div>
    </section>
  );
}
function KernelDispatch({ t }) {
  const w = useWalk();
  const [cfg, setCfg] = useExperimentState('LingAdapt.dispatch', DISPATCH_DEFAULTS),
    [tile, setTile] = useState(0),
    m = deriveDispatch(cfg);
  return (
    <section className="la-section" data-testid="ling-kernels">
      <Heading t={t} id="ling-kernels" n="05" title={t('kernelTitle')} lead={t('kernelLead')} />
      <div className="la-controls">
        <label>
          {t('gpu')}
          <select value={m.config.gpu} onChange={(e) => setCfg({ ...m.config, gpu: e.target.value })}>
            {['h20', 'b200'].map((id) => (
              <option key={id} value={id}>
                {t(id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('prefillBackend')}
          <select
            value={m.config.prefill}
            onChange={(e) => setCfg({ ...m.config, prefill: e.target.value })}
          >
            {['auto', 'triton', 'flashinfer'].map((id) => (
              <option key={id} value={id}>
                {t(id)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="la-scope">{t('dispatchScope')}</p>
      <div className={'la-dispatch ' + (m.blocked ? 'error' : '')} data-testid="ling-dispatch-result">
        <strong>{t(m.blocked ? 'rejected' : 'accepted')}</strong>
        <dl>
          <dt>{t('selectedPrefill')}</dt>
          <dd>
            <code>{m.blocked ? '—' : m.prefillKernel}</code>
          </dd>
          <dt>{t('selectedDecode')}</dt>
          <dd>
            <code>{m.blocked ? '—' : m.decodeKernel}</code>
          </dd>
        </dl>
      </div>
      <SourceButtons
        anchor="ling-kernels-code"
        items={['lesson/kernel', 'class/KDAKernelDispatcher']}
        watch={t('dispatchScope')}
      />
      <Predict id={4} />
      {m.blocked ? (
        <div className="lw-blocked">
          <strong>{w('blocked')}</strong>
          <button onClick={() => setCfg({ ...m.config, prefill: 'auto' })}>{w('restore')}</button>
        </div>
      ) : (
        <>
          <h3>{t('decodeGraphTitle')}</h3>
          <SourceButtons
            items={['conv_decode', 'class/TritonKDAKernel', 'state_decode']}
            watch={t('kernelMechanism')}
          />
          <div className="la-kernel-chain">
            <Flow>
              <>
                <code>mixed_qkv / a / b</code>
                <small>causal_conv1d_update</small>
              </>
              <>
                <code>packed recurrent KDA</code>
                <div className="la-kernel-ops">
                  <code>Q/K L2 norm</code>
                  <code>safe gate / sigmoid beta</code>
                  <code>read S → delta update → o</code>
                </div>
                <div className="la-state-link">
                  <div>
                    <small>{t('reading')}</small>
                    <DiagramConnector className="la-up" length={30} />
                  </div>
                  <div>
                    <DiagramConnector className="la-down" length={30} />
                    <small>{t('writing')}</small>
                  </div>
                </div>
                <article className="la-kernel-pool">
                  <code>HBM · MambaPool.mamba_cache</code>
                  <span>temporal · FP32</span>
                  <code>mamba_cache_indices → state slot</code>
                </article>
              </>
              <>
                <code>core_attn_out</code>
                <small>gated RMSNorm → o_proj</small>
              </>
            </Flow>
          </div>
          <div className="la-tile-workbench">
            <h3>{t('tileTitle')}</h3>
            <div className="la-controls">
              <label>
                {t('batch')}
                <select
                  value={m.config.batch}
                  onChange={(e) => setCfg({ ...m.config, batch: Number(e.target.value) })}
                >
                  {[1, 8, 32].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <span>TP4 · KDA · FP32</span>
            </div>
            <p>{t('tileText')}</p>
            <div className="la-tile-detail">
              <div className="la-state-tiles">
                {[0, 1, 2, 3].map((i) => (
                  <button
                    key={i}
                    aria-label={t('tileValue') + ' ' + i}
                    aria-pressed={tile === i}
                    onClick={() => setTile(i)}
                  >
                    <MathFormula>{'S_{slot,h}[' + i * 32 + ':' + (i + 1) * 32 + ',0:128]'}</MathFormula>
                    <MathFormula>{'32\\times128\\ \\mathrm{FP32}'}</MathFormula>
                  </button>
                ))}
              </div>
              <div className="la-tile-metrics">
                <MathFormula>{'\\mathrm{grid}=(4,' + m.config.batch + ',8)'}</MathFormula>
                <span>
                  {t('gridCount')}
                  <strong>{m.tile.programs}</strong>
                </span>
                <span>
                  {t('rwBytes')}
                  <strong>{(m.tile.logicalReadWrite / 1024 / 1024).toFixed(2)} MiB</strong>
                </span>
                <MathFormula>{'\\mathrm{tile}=32\\times128\\times4=16384\\ \\mathrm{bytes}'}</MathFormula>
                <code>{'program: (value_tile=' + tile + ', request_id, head_id)'}</code>
              </div>
            </div>
            <p className="la-scope">{t('tileBoundary')}</p>
            <Source
              url={
                'https://github.com/sgl-project/sglang/blob/' +
                SGL_REV +
                '/python/sglang/kernels/ops/attention/fla/fused_recurrent.py#L674'
              }
              t={t}
            />
          </div>
          <p>{t('kernelMechanism')}</p>
          <p>{t('h20Mechanism')}</p>
          <p className="la-boundary">{t('kernelBoundaries')}</p>
        </>
      )}
      <div className="la-links">
        <a href="#ling3adaptation?section=ling-precision">{t('moreQuant')}</a>
        <a href="#gpucudagraph">{t('moreGpu')}</a>
      </div>
    </section>
  );
}
function Serving({ t }) {
  const [choice, choose] = useState(0),
    rows = t('servingRows'),
    [name, description] = rows[choice];
  const links = [
    '#modelloading?section=modelloading-files',
    '#speculative',
    '#modelloading?section=modelloading-ready',
    '#radixcache?section=radix-hicache',
  ];
  return (
    <section className="la-section">
      <Heading t={t} id="ling-serving" lead={t('servingLead')} />
      <div className="lw-board">
        <div className="lw-steps">
          {rows.map(([title], index) => (
            <button key={index} aria-pressed={choice === index} onClick={() => choose(index)}>
              {title}
            </button>
          ))}
        </div>
        <div className="lw-detail">
          <h3>{name}</h3>
          <Flow>
            {[
              ['chat_template', 'generate', 'Ling3Detector'],
              ['Layer 0–41', 'NEXTN', 'verify'],
              ['wait_for_ready', 'HTTP warmup', 'ServerStatus.Up'],
              ['Radix', 'MLA + KDA', 'extend'],
            ][choice].map((label) => (
              <code key={label}>{label}</code>
            ))}
          </Flow>
          <p>{description}</p>
          <SourceButtons items={serviceRefs[choice]} watch={description} anchor="ling-serving-code" />
          <Predict id={choice + 6} />
          <a className="la-local" href={links[choice]}>
            {t(['moreLoading', 'moreSpec', 'moreLoading', 'moreCache'][choice])}
          </a>
        </div>
      </div>
      <h3>{t('recipeTitle')}</h3>
      <p>{t('recipeText')}</p>
      <pre className="la-code">
        {
          'sglang serve \\\n  --model-path inclusionAI/Ling-3.0-flash \\\n  --tp 4 \\\n  --mem-fraction-static 0.8 \\\n  --host 0.0.0.0 \\\n  --port 30000'
        }
      </pre>
      <p className="la-scope">{t('recipeNote')}</p>
      <Source
        url={
          'https://github.com/sgl-project/sglang/blob/' +
          SGL_REV +
          '/python/sglang/cli/_commands/inclusionAI--Ling-3.0-flash.json'
        }
        t={t}
      />
    </section>
  );
}
function Debug({ t }) {
  const w = useWalk(),
    [current, select] = useState(6),
    [hint, setHint] = useState(false);
  const extras = w('debugExtra').map((pair, i) => [
    ...pair,
    ['ling-architecture', 'ling-pack', 'ling-execution'][i],
  ]);
  const rows = [...t('debugRows'), ...extras],
    [question, answer, section] = rows[current];
  const targets = [
    'shard_id · fuse_no_lora_beta',
    'mamba_cow_src_indices',
    'shared_output · complete_sum',
    'get_device_capability',
    'routed_experts_quant_method',
    'wait_for_ready · ServerStatus.Up',
    'EntryClass · architectures',
    'no_kda_lora · split_sizes',
    'full_attention_layer_ids',
  ];
  const order = [6, 7, 0, 8, 1, 2, 3, 4, 5];
  return (
    <section className="la-section">
      <Heading t={t} id="ling-debug" lead={w('debug')} />
      <div className="lw-board lw-faults">
        <select
          className="lw-mobile"
          aria-label={w('fault')}
          value={current}
          onChange={(e) => {
            select(Number(e.target.value));
            setHint(false);
          }}
        >
          {order.map((i) => (
            <option key={i} value={i}>
              {rows[i][0]}
            </option>
          ))}
        </select>
        <div className="lw-steps">
          {order.map((i) => (
            <button
              key={i}
              aria-pressed={i === current}
              onClick={() => {
                select(i);
                setHint(false);
              }}
            >
              <b>{LING_ADAPTATION_WORK.find((x) => x.id === rows[i][2])?.number}</b>
              {rows[i][0]}
            </button>
          ))}
        </div>
        <div className="lw-detail">
          <h3>{question}</h3>
          <div className="lw-data">
            <strong>{w('debugHint')}</strong>
            <code>{targets[current]}</code>
          </div>
          <SourceButtons items={debugRefs[current]} watch={question} anchor="ling-debug-code" />
          <button className="lw-hint" aria-expanded={hint} onClick={() => setHint(!hint)}>
            {t(hint ? 'hide' : 'hint')}
          </button>
          {hint && <p className="lw-answer">{answer}</p>}
          <a className="la-local" href={outlineHref('ling3adaptation', section)}>
            {t('jump')} · {t('workRows')[section].title}
          </a>
        </div>
      </div>
    </section>
  );
}
function Evidence({ t }) {
  return (
    <section className="la-section">
      <Heading t={t} id="ling-sources" n="SRC" title={t('sourcesTitle')} lead={t('sourcesLead')} />
      <div className="la-links">
        {[
          [source('configs/bailing_hybrid.py', 45), 'sourceConfig'],
          [source('models/bailing_moe_v3.py', 1358), 'sourceModel'],
          [source('layers/attention/hybrid_linear_attn_backend.py', 1496), 'sourceBackend'],
          [source('layers/quantization/mxfp4_flashinfer_cutlass_moe.py', 30), 'sourceQuant'],
          ['https://docs.sglang.io/cookbook/autoregressive/InclusionAI/Ling-3.0-flash', 'cookbook'],
          [
            'https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/supported-gpus.html',
            'hardware',
          ],
        ].map(([href, key]) => (
          <a key={key} href={href} target="_blank" rel="noreferrer">
            {t(key)}
            <ExternalLink size={12} />
          </a>
        ))}
      </div>
      <code className="la-revision">{'SGLang ' + SGL_REV.slice(0, 12)}</code>
    </section>
  );
}
function WorkNavigation({ section, t }) {
  const [lang] = useLanguage(),
    i = LING_ADAPTATION_OUTLINE.findIndex((item) => item.id === section),
    previous = LING_ADAPTATION_OUTLINE[i - 1],
    next = LING_ADAPTATION_OUTLINE[i + 1];
  return (
    <nav className="la-work-navigation" aria-label={t('workDirectory')}>
      {previous ? (
        <a href={outlineHref('ling3adaptation', previous.id)}>
          <ChevronLeft size={17} />
          <span>
            <small>{t('previousWork')}</small>
            {previous.label[lang]}
          </span>
        </a>
      ) : (
        <span />
      )}
      <span />
      {next && (
        <a href={outlineHref('ling3adaptation', next.id)}>
          <span>
            <small>{t('nextWork')}</small>
            {next.label[lang]}
          </span>
          <ChevronRight size={17} />
        </a>
      )}
    </nav>
  );
}
export default function Ling3Adaptation({ section: rawSection = '' }) {
  const [lang] = useLanguage(),
    t = (key) => i18n[lang][key],
    [cfg, setCfg] = useExperimentState('LingAdapt.config', ADAPT_DEFAULTS);
  const m = useMemo(() => deriveAdaptState(0, cfg), [cfg]),
    section = resolveOutlineSection(LING_ADAPTATION_OUTLINE, rawSection),
    work = LING_ADAPTATION_WORK.find((item) => item.id === section);
  const views = {
    'ling-overview': <AdaptationMap copy={t('workRows')} />,
    'ling-architecture': <Architecture m={m} setCfg={setCfg} t={t} />,
    'ling-pack': <Packing m={m} setCfg={setCfg} t={t} />,
    'ling-execution': <Execution cfg={cfg} setCfg={setCfg} t={t} />,
    'ling-kv': <KVJourney />,
    'ling-moe': <MoeOwnership t={t} />,
    'ling-kernels': <KernelDispatch t={t} />,
    'ling-precision': <Precision m={m} setCfg={setCfg} t={t} />,
    'ling-serving': <Serving t={t} />,
    'ling-debug': <Debug t={t} />,
    'ling-sources': <Evidence t={t} />,
  };
  return (
    <div className="chapter-page la-page bg-slate-50 text-slate-800" data-chapter="ling3adaptation">
      <div className="chapter-layout">
        <header className="chapter-header">
          <div>
            <h1>
              <ChapterIcon chapter="ling3adaptation" />
              {t('title')}
            </h1>
            <p>{t('subtitle')}</p>
          </div>
        </header>
        <div className="chapter-body la-body">
          {section !== 'ling-overview' && (
            <nav className="la-work-location" aria-label={t('workPosition')}>
              <a href={outlineHref('ling3adaptation', 'ling-overview')}>{t('overviewLink')}</a>
              <ChevronRight size={13} />
              <strong>
                {work
                  ? work.number + ' / ' + String(LING_ADAPTATION_WORK.length).padStart(2, '0')
                  : t('readSources')}
              </strong>
              <span>{work ? work.label[lang] : ''}</span>
            </nav>
          )}
          {views[section]}
          {section && <WorkNavigation section={section} t={t} />}
          {section !== 'ling-kv' && <p className="la-scope">{t('scope')}</p>}
          {section === 'ling-sources' && <Foundations t={t} />}
        </div>
      </div>
    </div>
  );
}
