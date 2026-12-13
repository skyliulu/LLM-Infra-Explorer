import React, { useLayoutEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, LayoutGroup } from 'framer-motion';
import { useLanguage } from '../../lib/LanguageContext';
import { MathFormula } from '../linear-attention/MathFormula';
import { DiagramConnector, DiagramArrowMarker } from '../diagram/DiagramArrow';
import { deriveKVFlow, deriveLayerFlow, poolAddress } from './kv-inspector-model';
import { flowI18n } from './kv-journey-content';
import { vector, stateLabel, deriveKVJourney, kvStep } from './kv-journey-model';
import './kv-flow.css';

const stageNodes = {
  input: 'request',
  prefix: 'radix',
  addresses: 'addresses',
  embedding: 'embedding',
  decoder: 'decoder',
  head: 'head',
  sampler: 'sampler',
  output: 'output',
};
function Payload({ tokens, asVector = false }) {
  return (
    <div className={'kv-flow-payload ' + (asVector ? 'is-vector' : '')}>
      {tokens.map((token, i) => (
        <span key={i}>
          <b>{token}</b>
          {asVector && (
            <i aria-hidden="true">
              <em />
              <em />
              <em />
              <em />
            </i>
          )}
        </span>
      ))}
    </div>
  );
}

function ProjectionRows({ tokens, ready }) {
  return (
    <span className="kv-projection-rows" data-ready={ready}>
      {tokens.map((q) => (
        <span key={q}>
          <b>{q}</b>
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
      ))}
    </span>
  );
}

function FeedbackRoute({ host, active }) {
  const [g, setGeometry] = useState(null);
  useLayoutEffect(() => {
    const root = host.current,
      rail = root;
    if (!rail) return;
    const measure = () => {
      const r = root.getBoundingClientRect(),
        a = rail.querySelector('[data-kv-node="request"]').getBoundingClientRect(),
        b = rail.querySelector('[data-kv-node="output"]').getBoundingClientRect();
      const x = r.width - 3,
        sy = b.top - r.top + b.height / 2,
        ty = a.top - r.top + a.height / 2;
      const sx = b.right - r.left + 1,
        tx = a.right - r.left + 1;
      const d =
        `M${sx} ${sy} H${x - 6} Q${x} ${sy} ${x} ${sy - 6} V${ty + 6} Q${x} ${ty} ${x - 6} ${ty} ` + `H${tx}`;
      setGeometry({ w: r.width, h: r.height, d });
    };
    const o = new ResizeObserver(measure);
    o.observe(rail);
    o.observe(rail.querySelector('[data-kv-node="request"]'));
    o.observe(rail.querySelector('[data-kv-node="output"]'));
    measure();
    return () => o.disconnect();
  }, [host]);
  return (
    g && (
      <svg className="kv-feedback-route" width={g.w} height={g.h} data-active={active} aria-hidden="true">
        <defs>
          <DiagramArrowMarker id="kv-feedback-tip" />
        </defs>
        <path
          d={g.d}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
          strokeLinecap="round"
          strokeLinejoin="round"
          markerEnd="url(#kv-feedback-tip)"
        />
      </svg>
    )
  );
}

export default function KVRuntimeFlow({
  model: m,
  inspect,
  isPlaying,
  native,
  rank,
  setRank,
  jump,
  resources,
  rail,
  collapsed,
  disclosure,
}) {
  const [lang] = useLanguage(),
    dict = flowI18n[lang],
    t = (key, args = {}) => {
      const v = key.split('.').reduce((o, k) => o?.[k], dict);
      return typeof v === 'string' ? v.replace(/\{(\w+)\}/g, (_, k) => args[k] ?? '') : v;
    },
    f = deriveKVFlow(m),
    reduced = useReducedMotion(),
    railHost = useRef(null);
  const previous = deriveKVJourney(Math.max(0, m.step - 1), m.scenario);
  const resourceData = (node, write) => {
    const s = write ? m : previous,
      k = s.kdaLayers.find((l) => l.id === m.focusKda);
    if (node === 'conv') {
      const n = k.conv;
      return <Payload tokens={Array.from({ length: 3 }, (_, i) => 'ABCDEF'[n - 3 + i] || '0')} asVector />;
    }
    if (node === 'temporal') return <MathFormula>{stateLabel(k.temporal)}</MathFormula>;
    if (node === 'stateTensor')
      return <MathFormula>{stateLabel(write ? k.temporal : m.hasCheckpoint ? 4 : 0)}</MathFormula>;
    if (node === 'pages') {
      const l = s.mlaLayers.find((l) => l.id === m.focusMla),
        locs = write ? m.outLocs : m.csr.indices;
      return <Payload tokens={locs.map((loc) => l.cells[loc]?.token || '·')} asVector />;
    }
    return null;
  };
  const reads = f.access.filter(([, mode]) => mode !== 'write'),
    writes = f.access.filter(([, mode]) => mode !== 'read');
  const layer = deriveLayerFlow(m);
  const stage = (s, i = s.index) => (
    <button
      type="button"
      className="kv-process"
      data-kv-node={stageNodes[s.id]}
      data-active={s.active}
      data-passed={s.passed}
      onClick={(e) =>
        inspect(
          s.id === 'prefix' && f.pass ? 'stateMap' : s.id === 'output' && f.pass ? 'head' : stageNodes[s.id],
          {},
          e.currentTarget,
        )
      }
      aria-label={t('inspect', { name: t('stages.' + s.id) })}
    >
      <small>{String(i + 1).padStart(2, '0')}</small>
      <strong>{s.id === 'prefix' && f.pass ? t('continue') : t('stages.' + s.id)}</strong>
      <code>
        {s.id === 'prefix' && f.pass
          ? 'Decode'
          : s.id === 'decoder' && f.layer !== null
            ? t('layer', { layer: f.layer }) + ' · ' + m.layers[f.layer]?.kind.toUpperCase()
            : s.id === 'output' && f.pass
              ? 'logits'
              : t('details.' + s.id)}
      </code>
      {s.id === 'input' && !s.active && <Payload tokens={f.input} />}
      {s.id === 'embedding' && s.passed && <Payload tokens={m.queryTokens} asVector />}
      {s.id === 'addresses' && s.passed && (
        <code>{'loc ' + vector(m.outLocs) + ' · slot ' + m.workSlot}</code>
      )}
      {s.id === 'prefix' && f.index >= 1 && (
        <div className="kv-flow-prefix">
          {f.pass ? (
            <>
              <span>
                {t('history')} <b>5</b>
              </span>
              <span>
                {t('working')} <b>{'slot' + m.workSlot}</b>
              </span>
            </>
          ) : (
            <>
              <span>
                {t('coverage')} <b data-testid="kv-full-hit">{m.prefixFound}</b>
              </span>
              <span>
                {t('checkpoint')} <b>{m.hasCheckpoint ? 'slot1' : '—'}</b>
              </span>
              <span>
                {t('reuse')} <b data-testid="kv-usable-hit">{f.prefix}</b>
              </span>
            </>
          )}
          <span>
            {t('query')} <b>{m.inputLength}</b>
          </span>
        </div>
      )}

      {s.id === 'output' && !s.active && (
        <small>{f.pass || m.sampled ? t('pending') : t('notSampled')}</small>
      )}
      {s.active && (
        <motion.div
          layoutId="kv-moving-token"
          transition={{ duration: reduced || !isPlaying ? 0 : 0.32 }}
          className="kv-token-carrier"
          data-testid="kv-token-carrier"
        >
          <small>
            {s.id === 'output' || s.id === 'sampler' || s.id === 'head'
              ? f.output === 'logits' || s.id === 'head'
                ? t('logits')
                : t('details.output')
              : f.vector
                ? t('vector')
                : t('ids')}
          </small>
          <Payload tokens={f.carrier} asVector={f.vector} />
        </motion.div>
      )}
      {!s.active &&
        s.id !== 'input' &&
        s.id !== 'prefix' &&
        s.id !== 'decoder' &&
        s.id !== 'output' &&
        (!s.passed || s.id === 'head' || s.id === 'sampler') && (
          <small>
            {s.passed ? (s.id === 'head' ? 'logits' : s.id === 'sampler' ? 'F' : t('passed')) : t('pending')}
          </small>
        )}
    </button>
  );
  const row = (stages) => (
    <div className="kv-business-rail">
      {stages.map((s) => (
        <React.Fragment key={s.id}>
          {s.index !== stages[0].index && <Down />}
          {stage(s)}
          {s.id === 'prefix' && prefixDone && verdict}
          {s.id === 'addresses' &&
            (f.index === 2
              ? addressGrid
              : f.index > 2 && (
                  <details className="kv-address-expand">
                    <summary>{t('inspectMemory')}</summary>
                    {addressGrid}
                  </details>
                ))}
          {s.active && s.index < 4 && dock}
        </React.Fragment>
      ))}
    </div>
  );
  const dock = (
    <>
      {' '}
      {f.arrived && (
        <div className="kv-runtime-access" data-active={f.arrived}>
          <div className="kv-access-side">
            <small>{t('read')}</small>
            {reads.length ? (
              reads.map(([node]) => (
                <button key={node} onClick={(e) => inspect(node, {}, e.currentTarget)}>
                  <strong>{native(node)}</strong>
                  <code>
                    {poolAddress({ ...previous, focusKda: m.focusKda, focusMla: m.focusMla }, node)}
                  </code>
                  {resourceData(node, false)}
                </button>
              ))
            ) : (
              <code>{f.inputCode}</code>
            )}
          </div>
          <Down />
          <button className="kv-access-operation" onClick={(e) => inspect('operation', {}, e.currentTarget)}>
            <small>{f.arrived ? t('active') : t('pending')}</small>
            <strong>{f.operationCode}</strong>
            {f.layer !== null && <code>{t('layer', { layer: f.layer })}</code>}
          </button>
          <Down />
          <div className="kv-access-side">
            <small>{t('write')}</small>
            {writes.length ? (
              writes.map(([node]) => (
                <button key={node} onClick={(e) => inspect(node, {}, e.currentTarget)}>
                  <strong>{native(node)}</strong>
                  <code>{poolAddress(m, node, true)}</code>
                  {resourceData(node, true)}
                </button>
              ))
            ) : (
              <code>{f.outputCode}</code>
            )}
          </div>
        </div>
      )}
      <p className="kv-flow-purpose">
        <strong>{t('purpose')}</strong>
        {m.event.kind === 'cow' && !m.hasCheckpoint ? t('coldCowPurpose') : t('purposes.' + m.event.kind)}
      </p>
    </>
  );
  const prefixDone = f.index >= 1 || f.pass;
  const addressGrid = (
    <div className="kv-allocations">
      <div>
        {resources.freePages}
        <Down />
        {resources.reqmap}
        <Down />
        {resources.csr}
      </div>
      <div>
        {resources.stateAlloc}
        <Down />
        {resources.stateMap}
        {m.event.kind === 'cow' && (
          <>
            <Down />
            {resources.stateTensor}
          </>
        )}
      </div>
    </div>
  );
  const verdict = (
    <div className="kv-verdict">
      <strong>{t(f.pass ? 'resume' : m.scenario, { slot: m.workSlot })}</strong>
      {m.outLocs.length > 0 && <code>{t('address', { locs: vector(m.outLocs), slot: m.workSlot })}</code>}
    </div>
  );
  const next = layer?.next;
  return (
    <section className="kv-runtime" data-testid="kv-runtime" data-stage={f.index}>
      <header>
        <h3 data-section-anchor="ling-kv-runtime">{t('runtimeTitle')}</h3>
        <p>{t('runtimeLead')}</p>
      </header>
      <div className="kv-business-wrap" ref={railHost}>
        {!f.pass && m.event.kind === 'emit' && <FeedbackRoute host={railHost} active={m.sampled} />}
        <LayoutGroup id="kv-token-flow">
          {row(f.stages.slice(0, 4))}
          {!f.arrived && (
            <button className="kv-jump" onClick={() => jump(kvStep('receive'))}>
              {t('goInput')}
            </button>
          )}
          <Down />
          <div className="kv-decoder">
            {stage(f.stages[4])}
            {rail}
          </div>
          {disclosure}
          <div id="kv-layer-details" hidden={!layer || collapsed}>
            {layer && !collapsed && (
              <div
                className="kv-layer-live"
                data-layer={layer.layer}
                data-kind={layer.mla ? 'mla' : 'kda'}
                data-phase={layer.phase}
              >
                <div className="kv-step-tabs">
                  <strong>
                    {t('inLayer', { n: layer.layer + 1, id: layer.layer })} · {layer.mla ? 'MLA' : 'KDA'}
                  </strong>
                  {layer.steps.map((step, i) => (
                    <button key={i} aria-pressed={i === layer.phase} onClick={() => jump(step)}>
                      {i + 1} · {t((layer.mla ? ['store', 'readKV', 'sum'] : ['window', 'recur', 'sum'])[i])}
                    </button>
                  ))}
                </div>
                <button
                  className="kv-split"
                  data-kv-node="parallel"
                  onClick={(e) => inspect('parallel', {}, e.currentTarget)}
                >
                  <strong>{t('same', layer)}</strong>
                  <span>{t('split')}</span>
                </button>
                <RankBus />
                <div className="kv-gpus">
                  {layer.ranks.map((r) => {
                    const args = { rank: r.rank, start: r.headStart, end: r.headEnd - 1 };
                    return (
                      <button
                        key={r.rank}
                        aria-pressed={rank === r.rank}
                        aria-label={t('rankLabel', args)}
                        onClick={() => setRank(r.rank)}
                      >
                        <strong>
                          <span>{'GPU ' + r.rank}</span> <span>{'rank ' + r.rank}</span>
                        </strong>
                        <b>{t(layer.mla ? 'queries' : 'heads', args)}</b>
                        <span className="kv-head-strip" aria-hidden="true">
                          {Array.from({ length: r.heads }, (_, i) => (
                            <i key={i} />
                          ))}
                        </span>
                        <motion.span
                          className="kv-rank-action"
                          key={m.event.key}
                          initial={isPlaying && !reduced ? { opacity: 0.3, y: -5 } : false}
                          animate={{ opacity: 1, y: 0 }}
                        >
                          {layer.phase === 2 ? (
                            'o_proj'
                          ) : layer.mla ? (
                            layer.phase === 0 ? (
                              t('store') + ' ' + layer.tokens
                            ) : (
                              'Q · ' + layer.tokens
                            )
                          ) : layer.phase === 0 ? (
                            layer.afterWindow
                          ) : (
                            <MathFormula>{stateLabel(m.totalLength)}</MathFormula>
                          )}
                        </motion.span>
                        <code>
                          {layer.mla ? 'KV · ' + r.recordWidth : 'slot ' + r.slot + ' · ' + r.heads + 'H'}
                        </code>
                      </button>
                    );
                  })}
                </div>
                {layer.phase !== 2 && (
                  <div className="kv-local">
                    <div className="kv-local-title">
                      <strong>{t('local', { rank })}</strong>
                      <span>{t(layer.mla ? 'mlaPath' : 'kdaPath')}</span>
                    </div>
                    {dock}
                    <div className="kv-local-body">
                      <div className="kv-local-route">
                        {layer.mla ? resources.csr : resources.stateMap}
                        <Down />
                        {layer.mla ? resources.mlaKernel : resources.kdaKernel}
                        {layer.mla ? (
                          <div className="kv-visible">
                            <small>{t('visible')}</small>
                            {layer.visible.map(({ q, history }) => (
                              <div key={q}>
                                <code>{'Q · ' + q}</code>

                                <Payload tokens={[...history]} />
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p>{t(f.pass ? 'decodeState' : m.prefix ? 'hitState' : 'coldState')}</p>
                        )}
                      </div>
                      {layer.mla ? resources.pages : resources.stateTensor}
                    </div>
                  </div>
                )}
                {layer.phase === 2 && (
                  <div className="kv-projection-links">
                    {layer.ranks.map((r) => (
                      <Down key={r.rank} />
                    ))}
                  </div>
                )}
                <div className="kv-partials">
                  {layer.ranks.map((r) => (
                    <button
                      key={r.rank}
                      data-ready={!!r.partialWidth}
                      onClick={(e) => {
                        setRank(r.rank);
                        inspect('merge', {}, e.currentTarget);
                      }}
                    >
                      <code>{'o_proj · r' + r.rank}</code>
                      <ProjectionRows tokens={m.queryTokens} ready={!!r.partialWidth} />
                      <small>
                        {r.partialWidth ? (
                          <MathFormula>{'[' + m.inputLength + ',' + r.partialWidth + ']'}</MathFormula>
                        ) : (
                          t('pending')
                        )}
                      </small>
                    </button>
                  ))}
                </div>
                <RankBus merge />
                <button
                  className="kv-combine"
                  data-kv-node="merge"
                  data-active={layer.phase === 2}
                  onClick={(e) => inspect('merge', {}, e.currentTarget)}
                >
                  <strong>{t('combine')}</strong>
                  <MathFormula>{'Y=\\sum_{r=0}^{3} O_r W^O_r'}</MathFormula>
                  <span className="kv-merged-rows">
                    <ProjectionRows tokens={m.queryTokens} ready={layer.phase === 2} />
                    <MathFormula>{'[' + m.inputLength + ',2560]'}</MathFormula>
                    <b>{t('sameRows', { tokens: layer.tokens, n: m.inputLength })}</b>
                  </span>
                  <span>{t('reduction')}</span>
                </button>
                <Down />
                <div className="kv-next">
                  <span>{t('after')}</span>
                  <Down />
                  <button
                    className="kv-jump"
                    onClick={() =>
                      jump(
                        next
                          ? kvStep(next.kind === 'mla' ? 'mla_write' : 'conv', f.pass, next.id)
                          : kvStep('logits', f.pass),
                      )
                    }
                  >
                    {next ? t('nextLayer', { layer: next.id, kind: next.kind.toUpperCase() }) : t('toHead')}
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="kv-head-gate" data-ready={f.index >= 5}>
            {t('gate')}
          </div>
          <Down />
          {row(f.stages.slice(5))}
          {f.index > 4 && <p className="kv-flow-purpose">{t('purposes.' + m.event.kind)}</p>}
        </LayoutGroup>
      </div>
      <div className="kv-flow-feedback" data-active={m.sampled}>
        <span>{t(f.pass ? 'nextPass' : 'feedback')}</span>
        {m.event.kind === 'emit' && (
          <button className="kv-jump" onClick={() => jump(kvStep('receive', 1))}>
            {t('goDecode')}
          </button>
        )}
      </div>
      <p className="kv-flow-note">{t('channelNote')}</p>
    </section>
  );
}

function Down() {
  return (
    <div className="kv-down">
      <DiagramConnector length={20} />
    </div>
  );
}

function RankBus({ merge = false }) {
  const ref = useRef(null),
    [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);
  const id = merge ? 'kv-join-tip' : 'kv-fork-tip';
  // Four equal grid tracks with 6px gutters. Ends terminate on tile centres.
  const xs = [0, 1, 2, 3].map((i) => ((width + 6) * (i + 0.5)) / 4 - 3);
  return (
    <svg ref={ref} className="kv-rank-bus" width="100%" height="26" aria-hidden="true">
      <defs>
        <DiagramArrowMarker id={id} />
      </defs>
      {width > 0 && (
        <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path vectorEffect="non-scaling-stroke" d={'M' + (xs[0] + 5) + ' 13 H' + (xs[3] - 5)} />
          {xs.map((x, i) => (
            <path
              key={i}
              vectorEffect="non-scaling-stroke"
              markerEnd={merge ? undefined : 'url(#' + id + ')'}
              d={
                i === 0 || i === 3
                  ? 'M' +
                    (x + (i === 0 ? 5 : -5)) +
                    ' 13 Q' +
                    x +
                    ' 13 ' +
                    x +
                    ' ' +
                    (merge ? 8 : 18) +
                    ' V' +
                    (merge ? 1 : 25)
                  : 'M' + x + ' 13 V' + (merge ? 1 : 25)
              }
            />
          ))}
          <path
            vectorEffect="non-scaling-stroke"
            markerEnd={merge ? 'url(#' + id + ')' : undefined}
            d={'M' + width / 2 + ' 13 V' + (merge ? 25 : 1)}
          />
        </g>
      )}
    </svg>
  );
}
