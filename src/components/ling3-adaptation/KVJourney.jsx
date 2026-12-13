import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, SkipForward, RotateCcw, ExternalLink, ChevronDown, ChevronUp } from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import { useExperimentState } from '../../lib/ExperimentContext';
import { MathFormula } from '../linear-attention/MathFormula';
import { DiagramConnector } from '../diagram/DiagramArrow';
import {
  KV_DEFAULT,
  KV_SCENARIOS,
  KV_LAST,
  KV_FIRST_VIEW,
  KV_LANDMARKS,
  KV_SHAPES,
  deriveKVJourney,
  kvStep,
  vector,
  stateLabel,
} from './kv-journey-model';
import { i18n } from './kv-journey-content';
import KVInspector from './KVInspector';
import KVRuntimeFlow from './KVRuntimeFlow';
import { flowI18n } from './kv-flow-content';
import { inspectorI18n } from './kv-inspector-content';
import './kv-journey.css';

function KVNode({ id, title, children, className = '', m, native, inspect, t }) {
  return (
    <section
      onClick={(e) => {
        if (e.target.closest('button,a,input,select,textarea,pre')) return;
        inspect(id, {}, e.currentTarget.querySelector('.kv-code-link'));
      }}
      data-kv-node={id}
      className={'kv-node ' + className}
      data-active={m.activeNodes.includes(id)}
    >
      <header>
        <div>
          <small>{title}</small>
          <button
            className="kv-code-link"
            onClick={(e) => inspect(id, {}, e.currentTarget)}
            aria-label={t('inspect', { name: native(id) })}
          >
            {native(id)}
          </button>
        </div>
        <button
          className="kv-inspect"
          onClick={(e) => inspect(id, {}, e.currentTarget)}
          aria-label={t('inspect', { name: native(id) })}
        >
          <ExternalLink size={13} />
        </button>
      </header>
      {children}
    </section>
  );
}

export default function KVJourney() {
  const [lang] = useLanguage(),
    dict = { ...i18n[lang], flow: flowI18n[lang], inspector: inspectorI18n[lang] },
    t = (key, args = {}) => {
      let v = key.split('.').reduce((o, k) => o?.[k], dict);
      return typeof v === 'string' ? v.replace(/\{(\w+)\}/g, (_, k) => args[k] ?? '{' + k + '}') : v;
    };
  const [scenario, setScenario] = useExperimentState('LingAdapt.kvScenario', KV_DEFAULT),
    [step, setStep] = useState(KV_FIRST_VIEW),
    [isPlaying, setIsPlaying] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [rank, setRank] = useState(0),
    [selection, setSelection] = useState(null),
    opener = useRef(null),
    root = useRef(null),
    follow = useRef(false);
  const m = useMemo(() => deriveKVJourney(step, scenario), [step, scenario]);
  useEffect(() => {
    if (!isPlaying || m.done) return;
    const timer = setTimeout(
      () => setStep((s) => Math.min(s + 1, KV_LAST)),
      m.event.layer === null ? 1700 : 1250,
    );
    return () => clearTimeout(timer);
  }, [isPlaying, m.step, m.done]);
  // Follow explicit navigation and the transitions between major stages.
  // Inspecting a card, changing rank or closing a dialog must never scroll.
  const group =
    m.event.layer !== null
      ? 'layer'
      : m.event.phase === 'init'
        ? 'init'
        : ['history', 'receive', 'match'].includes(m.event.kind)
          ? 'input'
          : ['logits', 'sample', 'emit', 'finish'].includes(m.event.kind)
            ? 'output'
            : 'allocation';
  const lastGroup = useRef(group);
  const focusStage = () => {
    const selector = {
      init: '.kv-init-flow',
      input: '.kv-runtime',
      allocation: '.kv-allocations',
      layer: '.kv-decoder',
      output: '.kv-process[data-kv-node="head"]',
    }[group];
    const target = root.current.querySelector(selector);
    if (!target || !target.getClientRects().length) return;
    const safeTop = root.current.querySelector('.kv-transport').offsetHeight + 72;
    const y = target.getBoundingClientRect().top;
    if (y < safeTop - 5 || y > safeTop + 90) window.scrollBy({ top: y - safeTop, behavior: 'instant' });
  };
  useLayoutEffect(() => {
    const moved = lastGroup.current !== group;
    lastGroup.current = group;
    if (!follow.current && !(isPlaying && moved)) return;
    follow.current = false;
    focusStage();
  }, [group, step, isPlaying]);
  const navigate = (n) => {
    follow.current = n !== step;
    if (n === step) focusStage();
    jump(n);
  };
  const jump = (n) => {
    setCollapsed(false);
    setIsPlaying(false);
    setStep(n);
    setSelection(null);
  };
  const reset = () => navigate(0),
    handleNextStep = () => navigate(m.step + 1),
    togglePlay = () => {
      setCollapsed(false);
      follow.current = !isPlaying;
      if (m.done) setStep(0);
      setIsPlaying(!isPlaying);
      setSelection(null);
    };
  const inspect = (node, extra = {}, trigger) => {
    setIsPlaying(false);
    opener.current = trigger || document.activeElement;
    setSelection({ node, ...extra });
  };
  // Folding the details is a reading action. Preserve the exact kernel step
  // and its cache snapshot until the reader selects another layer or resumes.
  const currentLayer = m.layers[m.event.layer];
  const DisclosureIcon = collapsed ? ChevronDown : ChevronUp;
  const selectLayer = (layer) => {
    const start = kvStep(layer.kind === 'mla' ? 'mla_write' : 'conv', m.event.pass, layer.id);
    navigate(layer.active ? m.step : start);
  };
  const layerLabel = (key, layer) => t(key, {layer: layer.id, kind: layer.kind.toUpperCase()});
  const native = (id) => t('native.' + id);

  const mla = m.mlaLayers.find((l) => l.id === m.focusMla),
    kda = m.kdaLayers.find((l) => l.id === m.focusKda);
  let copyKey = 'copy.' + m.event.kind;
  if (m.event.kind === 'history' && scenario === 'cold') copyKey = 'coldHistory';
  if (m.event.kind === 'history' && scenario === 'kv_only') copyKey = 'missingHistory';
  if (m.event.kind === 'receive')
    copyKey = m.event.pass ? 'decodeReceive' : m.prefix ? 'copy.receive' : 'coldReceive';
  if (m.event.kind === 'cow' && !m.hasCheckpoint) copyKey = 'coldCow';
  if (m.event.kind === 'reserve' && m.event.pass) copyKey = 'decodeReserve';
  const copy = t(copyKey, {
    tokens: m.queryTokens.join(''),
    found: m.prefixFound,
    hit: m.prefix,
    slot: m.workSlot,
    tracking: vector(m.trackingSlots),
    pages: m.newPages,
    locs: vector(m.outLocs),
    layer: m.event.layer,
    queries: m.inputLength,
    length: m.totalLength,
  });
  const pageLabel = (cell) =>
    t('pageAria', {
      page: cell.page,
      loc: cell.loc,
      status: t(cell.status === 'absent' ? 'absentStatus' : cell.status),
    });
  return (
    <section
      ref={root}
      className="kv-journey"
      data-testid="ling-kv"
      data-step={m.step}
      data-scenario={m.scenario}
    >
      <div className="kv-intro">
        <h2 data-section-anchor="ling-kv">{t('title')}</h2>
        <p>{t('lead')}</p>
        <small>{t('profile')}</small>
      </div>
      <button
        data-kv-node="dispatch"
        className="kv-backend-scope"
        onClick={(e) => inspect('dispatch', {}, e.currentTarget)}
      >
        {t('backendScope')}
      </button>
      <div className="kv-transport">
        <div className="kv-transport-top">
          <div className="kv-controls">
            <label>
              {t('scenario')}
              <select
                aria-label={t('scenario')}
                value={scenario}
                onChange={(e) => {
                  setScenario(e.target.value);
                  navigate(m.step);
                }}
              >
                {KV_SCENARIOS.map((s) => (
                  <option key={s} value={s}>
                    {t('scenarios.' + s)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="kv-playback">
            <button title={t('reset')} aria-label={t('reset')} onClick={reset}>
              <RotateCcw size={15} />
            </button>
            <button aria-label={t(isPlaying ? 'pause' : 'play')} onClick={togglePlay}>
              {isPlaying ? <Pause size={15} /> : <Play size={15} />}
              <span>{t(isPlaying ? 'pause' : 'play')}</span>
            </button>
            <button disabled={m.done} aria-label={t('next')} onClick={handleNextStep}>
              <SkipForward size={15} />
            </button>
          </div>
          <div className="kv-landmarks">
            {KV_LANDMARKS.map(([id, n]) => (
              <button key={id} data-passed={step >= n} aria-pressed={step === n} onClick={() => navigate(n)}>
                {t('landmarks.' + id)}
              </button>
            ))}
          </div>
        </div>
        <input
          aria-label={t('timeline')}
          type="range"
          min="0"
          max={KV_LAST}
          value={step}
          onChange={(e) => jump(Number(e.target.value))}
        />
        <div className="kv-caption" aria-live={isPlaying ? 'off' : 'polite'}>
          <strong>
            <span>{t('phase.' + m.event.phase)}</span>
            {m.event.layer !== null ? t('layer', { layer: m.event.layer }) : ''} ·{' '}
            {t('stages.' + m.event.kind)}
          </strong>
          <p>{copy}</p>
          <button className="kv-current-inspect" onClick={(e) => inspect('operation', {}, e.currentTarget)}>
            {t('inspector.currentCode')}
          </button>
        </div>
      </div>
      <div className="kv-flow-pair">
        <div className="kv-init kv-init-flow">
          <h3 data-section-anchor="ling-kv-init">{t('flow.initTitle')}</h3>
          <p>{t('flow.initLead')}</p>
          <div className="kv-init-grid">
            {[
              ['capacity', null, null],
              ['reqpool', KV_SHAPES.request, 'int32'],
              ['statepool', KV_SHAPES.temporal, 'FP32'],
              ['mlapool', KV_SHAPES.mla, 'BF16'],
              ['freelist', null, 'int64'],
            ].map(([id, shape, dtype], i) => (
              <React.Fragment key={id}>
                {i > 0 && <DiagramConnector length={20} />}
                <button
                  data-kv-node={id}
                  key={id}
                  className="kv-init-card"
                  data-ready={step >= i}
                  data-active={m.event.kind === id}
                  onClick={(e) => inspect(id, {}, e.currentTarget)}
                >
                  <small>{native(id)}</small>
                  <div>
                    {shape ? (
                      <>
                        <MathFormula>{shape}</MathFormula>
                        {id === 'statepool' && (
                          <MathFormula>{KV_SHAPES.conv + '\\;\\mathrm{BF16}'}</MathFormula>
                        )}
                      </>
                    ) : (
                      <code>{id === 'capacity' ? 'R4 · N16 · P4 · M8' : 'page IDs / state IDs'}</code>
                    )}
                  </div>
                  <span>
                    {step < i
                      ? t('empty')
                      : i === 0
                        ? t('ready')
                        : i === 1 || i === 2 || i === 3
                          ? t('allocated')
                          : t('ready')}
                    {dtype ? ' · ' + dtype : ''}
                  </span>
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>
        <KVRuntimeFlow
          model={m}
          inspect={inspect}
          isPlaying={isPlaying}
          native={native}
          rank={rank}
          setRank={setRank}
          jump={navigate}
          collapsed={collapsed}
          disclosure={
            currentLayer && (
              <button
                type="button"
                className="kv-layer-disclosure"
                aria-expanded={!collapsed}
                aria-controls="kv-layer-details"
                data-kind={currentLayer.kind}
                onClick={() => {
                  setIsPlaying(false);
                  setCollapsed((value) => !value);
                }}
              >
                <DisclosureIcon size={16} aria-hidden="true" />
                {layerLabel(collapsed ? 'openLayer' : 'closeLayer', currentLayer)}
              </button>
            )
          }
          rail={
            <div className="kv-layer-order">
              <h3>{t('modelOrder')}</h3>
              <div>
                {m.layers.map((l) => (
                  <button
                    key={l.id}
                    data-kind={l.kind}
                    data-active={l.active}
                    data-passed={m.step >= kvStep('merge', m.event.pass, l.id)}
                    title={layerLabel('selectLayer', l)}
                    aria-label={layerLabel('selectLayer', l)}
                    aria-current={l.active ? 'step' : undefined}
                    onClick={() => selectLayer(l)}
                  >
                    <b>{l.id}</b>
                    <small>{l.kind.toUpperCase()}</small>
                  </button>
                ))}
              </div>
              <p>{t('orderNote')}</p>
              <p className="kv-layer-legend">
                <strong>{t('kdaHistory')}</strong>{' '}{t('kdaHistoryNote')}{' '}
                <strong>{t('mlaHistory')}</strong>{' '}{t('mlaHistoryNote')}
              </p>
            </div>
          }
          resources={{
            freePages: (
              <KVNode
                m={m}
                native={native}
                inspect={inspect}
                t={t}
                id="freePages"
                title={t('freePagesTitle')}
              >
                <div className="kv-free-list">
                  {m.freePages.length ? (
                    m.freePages.map((p) => <b key={p}>{'P' + p}</b>)
                  ) : (
                    <small>{m.ready.free ? t('none') : t('empty')}</small>
                  )}
                </div>
                <MathFormula>{'\\mathrm{loc}=\\mathrm{page}\\times4+\\mathrm{offset}'}</MathFormula>
                <div className="kv-inline">
                  <code>out_cache_loc</code>
                  <strong data-testid="kv-out-locs">{vector(m.outLocs)}</strong>
                </div>
              </KVNode>
            ),
            reqmap: (
              <KVNode m={m} native={native} inspect={inspect} t={t} id="reqmap" title={t('requestMapTitle')}>
                <div className="kv-inline">
                  <code>{'req_to_token[' + m.requestRow + ']'}</code>
                  <span>
                    int32 <MathFormula>{KV_SHAPES.request}</MathFormula>
                  </span>
                </div>
                <div className="kv-address-table" data-testid="kv-request-map">
                  <span>{t('position')}</span>
                  {m.mapping.map((p) => (
                    <small key={'p' + p.position}>{p.position}</small>
                  ))}
                  <span>{t('physical')}</span>
                  {m.mapping.map((p) => (
                    <b
                      key={p.position}
                      data-mapped={p.mapped}
                      data-prefix={p.mapped && p.position < m.prefix}
                    >
                      {p.mapped ? p.loc : '·'}
                    </b>
                  ))}
                </div>
              </KVNode>
            ),
            csr: (
              <KVNode m={m} native={native} inspect={inspect} t={t} id="csr" title={t('csrTitle')}>
                <div className="kv-index-lines">
                  {[
                    ['kv_indices', m.csr.indices],
                    ['kv_indptr', m.csr.indptr],
                    ['qo_indptr', m.csr.qo],
                  ].map(([key, v]) => (
                    <div key={key}>
                      <code>{key}</code>
                      <strong>{vector(v)}</strong>
                    </div>
                  ))}
                </div>
              </KVNode>
            ),
            pages: (
              <KVNode
                m={m}
                native={native}
                inspect={inspect}
                t={t}
                id="pages"
                title={t('mlaLayer', { layer: mla.id })}
              >
                <div className="kv-inline">
                  <code>{'kv_buffer[' + m.mlaLayers.indexOf(mla) + ']'}</code>
                  <span>
                    BF16 <MathFormula>{'[20,1,576]'}</MathFormula>
                  </span>
                </div>
                <div className="kv-hbm" data-testid="kv-hbm-pages">
                  {Array.from({ length: 5 }, (_, p) => (
                    <div className="kv-page-row" key={p}>
                      <small>{'P' + p}</small>
                      <div>
                        {mla.cells.slice(p * 4, p * 4 + 4).map((cell) => (
                          <button
                            key={cell.loc}
                            title={pageLabel(cell)}
                            aria-label={pageLabel(cell)}
                            className={'kv-record kv-' + cell.status}
                            data-read={cell.read}
                            data-write={cell.write}
                            data-selected={selection?.loc === cell.loc}
                            onClick={(e) =>
                              inspect('pages', { loc: cell.loc, layer: mla.id }, e.currentTarget)
                            }
                          >
                            <small>{cell.loc}</small>
                            <b>{cell.token || '·'}</b>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="kv-record-anatomy">
                  <span>
                    <MathFormula>{KV_SHAPES.latent}</MathFormula>
                  </span>
                  <span>
                    <MathFormula>{KV_SHAPES.rope}</MathFormula>
                  </span>
                </div>
                <small>{t('recordNote')}</small>
                <div className="kv-legend">
                  {['free', 'reserved', 'valid'].map((s) => (
                    <span key={s}>
                      <i className={'kv-' + s} />
                      {t(s)}
                    </span>
                  ))}
                </div>
              </KVNode>
            ),
            mlaKernel: (
              <KVNode
                m={m}
                native={native}
                inspect={inspect}
                t={t}
                id="mlaKernel"
                title={t('mlaKernelTitle')}
              >
                <div className="kv-kernel-io">
                  <span>
                    {t('input')}
                    <b>{m.queryTokens.join('')}</b>
                  </span>
                  <span>
                    {t('reading')}
                    <b>{m.event.kind === 'mla_read' ? vector(m.csr.indices) : t('none')}</b>
                  </span>
                  <span>
                    {t('writing')}
                    <b>{m.event.kind === 'mla_write' ? vector(m.outLocs) : t('none')}</b>
                  </span>
                </div>
                <code>ckv = kv_buffer[..., :512]</code>
                <code>kpe = kv_buffer[..., 512:]</code>
              </KVNode>
            ),
            stateAlloc: (
              <KVNode
                m={m}
                native={native}
                inspect={inspect}
                t={t}
                id="stateAlloc"
                title={t('stateAllocTitle')}
              >
                <div className="kv-free-list">
                  {m.freeStates.map((s) => (
                    <b key={s}>{'S' + s}</b>
                  ))}
                </div>
                <div className="kv-inline">
                  <code>{t('work')}</code>
                  <strong>{m.admitted ? m.workSlot : t('none')}</strong>
                  <code>tracking</code>
                  <strong>{m.admitted ? vector(m.trackingSlots) : t('none')}</strong>
                </div>
              </KVNode>
            ),
            stateMap: (
              <KVNode m={m} native={native} inspect={inspect} t={t} id="stateMap" title={t('stateMapTitle')}>
                <div className="kv-map-binding">
                  <code>{'req_pool_idx = ' + m.requestRow}</code>
                  <DiagramConnector className="kv-binding-connector" length={20} />
                  <code>{'mamba_pool_idx = ' + (m.admitted ? m.workSlot : '—')}</code>
                </div>
                <div className="kv-inline">
                  <span>
                    int32 <MathFormula>{KV_SHAPES.stateMap}</MathFormula>
                  </span>
                  <code>{'mamba_cache_indices = ' + (m.metadataReady ? vector([m.workSlot]) : '[]')}</code>
                </div>
              </KVNode>
            ),
            stateTensor: (
              <KVNode
                m={m}
                native={native}
                inspect={inspect}
                t={t}
                id="stateTensor"
                title={t('stateLayer', { layer: kda.id })}
              >
                <div className="kv-slot-grid">
                  {m.stateOwners.map((s) => (
                    <button
                      key={s.slot}
                      data-owner={s.owner}
                      aria-label={t('slotAria', { slot: s.slot, owner: t('owners.' + s.owner) })}
                      data-selected={selection?.slot === s.slot}
                      onClick={(e) => inspect('stateTensor', { slot: s.slot }, e.currentTarget)}
                    >
                      <b>{s.slot}</b>
                      <small>{t('owners.' + s.owner)}</small>
                    </button>
                  ))}
                </div>
                <div className="kv-cow" data-active={m.copied}>
                  <span>
                    <small>{t('checkpoint')}</small>
                    <b>{m.hasCheckpoint ? 'slot 1' : '—'}</b>
                    <MathFormula>{m.hasCheckpoint ? stateLabel(4) : '\\varnothing'}</MathFormula>
                  </span>
                  {m.hasCheckpoint ? (
                    <span className="kv-copy-label">
                      {t('cowLabel')}
                      <DiagramConnector length={20} />
                    </span>
                  ) : (
                    <small>{t('flow.noCopy')}</small>
                  )}
                  <span>
                    <small>{t('work')}</small>
                    <b>{m.admitted ? 'slot ' + m.workSlot : '—'}</b>
                    <MathFormula>{m.admitted ? stateLabel(kda.temporal) : '\\varnothing'}</MathFormula>
                  </span>
                </div>
                <div className="kv-state-detail">
                  <button
                    data-kv-node="conv"
                    data-active={m.event.kind === 'conv'}
                    onClick={(e) => inspect('conv', {}, e.currentTarget)}
                  >
                    <strong>{native('conv')}</strong>
                    <MathFormula>{KV_SHAPES.headConv + '\\;\\mathrm{BF16}'}</MathFormula>
                    <small>{t('convWindow')}</small>
                    <div className="kv-conv-window">
                      {Array.from({ length: 3 }, (_, i) => {
                        const index = kda.conv - 3 + i;
                        return (
                          <b key={i} data-valid={index >= 0}>
                            {index >= 0 ? 'ABCDEF'[index] : '0'}
                          </b>
                        );
                      })}
                    </div>
                    <small>
                      {t('stateAt')} · {kda.conv}
                    </small>
                  </button>
                  <button
                    data-kv-node="temporal"
                    data-active={m.event.kind === 'state'}
                    onClick={(e) => inspect('temporal', {}, e.currentTarget)}
                  >
                    <strong>{native('temporal')}</strong>
                    <MathFormula>{KV_SHAPES.headState + '\\;\\mathrm{FP32}'}</MathFormula>
                    <div className="kv-matrix" data-live={m.event.kind === 'state'}>
                      {Array.from({ length: 32 }, (_, i) => (
                        <i key={i} data-filled={kda.temporal > 0} />
                      ))}
                    </div>
                    <MathFormula>{stateLabel(kda.temporal)}</MathFormula>
                    <small>{t('matrix')}</small>
                  </button>
                </div>
                <small>{t('matrixNote')}</small>
              </KVNode>
            ),
            kdaKernel: (
              <KVNode m={m} native={native} inspect={inspect} t={t} id="kdaKernel" title={t('kdaTitle')}>
                <div className="kv-kernel-io">
                  <span>
                    {t('input')}
                    <b>{m.queryTokens.join('')}</b>
                  </span>
                  <span>
                    {t('slot', { slot: m.workSlot })}
                    <b>{m.event.kind === 'conv' ? native('conv') : native('temporal')}</b>
                  </span>
                </div>
                <code>{'initial_state_indices = ' + (m.metadataReady ? vector([m.workSlot]) : '[]')}</code>
                {m.event.kind !== 'conv' && (
                  <MathFormula>
                    {stateLabel(Math.max(0, m.totalLength - m.inputLength)) +
                      '\\;\\longrightarrow\\;' +
                      stateLabel(kda.temporal)}
                  </MathFormula>
                )}
              </KVNode>
            ),
          }}
        />
      </div>
      {selection && (
        <KVInspector
          model={m}
          selection={selection}
          rank={rank}
          opener={opener.current}
          onClose={() => setSelection(null)}
        />
      )}
      <div className="kv-boundary">
        <h3>{t('boundaryTitle')}</h3>
        <p>{t('boundary')}</p>
        <div>
          <a href="#modelloading?section=modelloading-pools">{t('linkPools')}</a>
          <a href="#attention?section=attention-mla">{t('linkAttention')}</a>
          <a href="#radixcache?section=radix-hicache">{t('linkHiCache')}</a>
        </div>
      </div>
    </section>
  );
}
