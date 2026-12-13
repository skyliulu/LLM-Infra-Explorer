import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  FileCode2,
  ExternalLink,
  X,
  Bug,
  ChevronDown,
  Terminal,
  Server,
  CircleHelp,
  AlertTriangle,
} from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import DiagramArrow from '../diagram/DiagramArrow';
import { CodeText } from './SourceLesson';
import { CONFIG, hf } from './model';
import { milestones, deriveTrace, faults } from './config-trace-model';
import { i18n } from './config-trace-content';
import './config-trace.css';
import { ViewChooser, Implementation, DebugLab, IntoModel, ModelConstruction } from './StartupLesson';
import { guideSource } from './startup-guide';
import { i18n as guideCopy } from './startup-content';
import offlineSource from './offline-source.json';

const book = offlineSource.trace;

const number = (i) => String(i + 1).padStart(2, '0');
const type = CONFIG.model_type,
  className = 'BailingHybridConfig',
  architecture = CONFIG.architectures[0];

function SourceLines({ segments, file, url, t }) {
  return (
    <div className="sl-code" tabIndex={0} role="region" aria-label={file}>
      <pre>
        <code>
          {segments.map(({ start, lines, method, gap }, index) => (
            <React.Fragment key={start}>
              {(gap ?? index > 0) && (
                <span className="sl-gap">
                  {t('skipped')}
                  {method && ' · ' + method + '()'}
                </span>
              )}
              {lines.map((text, i) => (
                <span className="sl-line" key={i}>
                  <a
                    className="sl-line-number"
                    href={url + '#L' + (start + i)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {start + i}
                  </a>
                  <span>
                    <CodeText text={text} />
                  </span>
                </span>
              ))}
            </React.Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
}

function SourceFiles({ articles, t, caption, watch, explain, noteHint }) {
  const [active, setActive] = useState(articles[0]?.initialRow ?? 0);
  return (
    <div className="ct-files">
      <p>
        <Bug size={16} /> <b>{caption || t('watch')}</b> {watch}
      </p>
      {articles.map((article, articleIndex) => {
        const { file, url, segments, cue } = article;
        return (
          <article key={file + segments[0].start}>
            {cue && !explain && <strong>{cue}</strong>}
            <a href={url + '#L' + segments[0].start} target="_blank" rel="noreferrer" title={t('open')}>
              <span>{file}</span>
              <ExternalLink size={14} />
            </a>
            {explain ? (
              <PairedSource
                active={active}
                setActive={setActive}
                offset={articleIndex}
                rows={explain(article)}
                url={url}
                file={file}
                t={t}
                hint={noteHint}
              />
            ) : (
              <SourceLines segments={segments} file={file} t={t} url={url} />
            )}
          </article>
        );
      })}
    </div>
  );
}
function PairedSource({ rows, file, url, t, hint, active, setActive, offset }) {
  return (
    <div className="am-pairs">
      {rows.map(({ title, body, segments }, index) => {
        const step = offset + index;
        const ranges = segments
          .map(({ start, lines }) =>
            lines.length === 1 ? String(start) : start + '–' + (start + lines.length - 1),
          )
          .join(', ');
        return (
          <div className="am-pair" key={segments[0].start} data-active={active === step}>
            <SourceLines segments={segments} file={file} url={url} t={t} />
            <button
              className="am-note"
              type="button"
              aria-pressed={active === step}
              title={hint}
              onClick={() => setActive(step)}
            >
              <span className="am-ref">
                <b>{number(step)}</b>
                <code>{ranges}</code>
              </span>
              <strong>{title}</strong>
              <span>{body}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function Sources({ keys, title, watch, t, onClose, caption, children, example, explain, noteHint }) {
  const ref = useRef(null);
  const articles = example
    ? [example]
    : keys.map((key) => ({ ...book.entries[key], sourceKey: key, cue: t('cues')[key] }));
  useEffect(() => {
    const dialog = ref.current,
      opener = document.activeElement,
      overflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      opener?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={explain ? 'ct-modal am-reader' : 'ct-modal'}
      aria-labelledby="ct-dialog-name"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <header>
        <div>
          <small>
            {t('sourceTag')}
            {articles.some((a) => a.url.includes('sgl-project/sglang')) &&
              ' · SGLang ' + book.rev.slice(0, 8)}
            {articles.some((a) => a.url.includes('huggingface/transformers')) &&
              ' · Transformers ' + book.version}
          </small>
          <h3 id="ct-dialog-name">{title}</h3>
        </div>
        <button autoFocus aria-label={t('close')} onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      {children}
      <SourceFiles
        key={example ? example.file + example.segments[0].start : 'calls'}
        articles={articles}
        t={t}
        caption={caption}
        watch={watch}
        explain={explain}
        noteHint={noteHint}
      />
    </dialog>
  );
}

function Block({ label, children, tone }) {
  return (
    <div className="ct-block" data-tone={tone}>
      <small>{label}</small>
      {children}
    </div>
  );
}

function TracePicture({ m, t }) {
  const down = <DiagramArrow direction="down" size={20} />;
  const ranks = m.startup.ranks;
  const tables = (
    <div className="ct-pair">
      <Block label="_CONFIG_REGISTRY" tone="blue">
        <code>{className}</code>
      </Block>
      <Block label="CONFIG_MAPPING" tone={m.known ? 'green' : 'red'}>
        <code>{m.known ? className : t('none')}</code>
      </Block>
    </div>
  );
  switch (m.key) {
    case 'cli':
      return (
        <>
          <Block label={t('cliInput')}>
            <code>--model-path /models/Ling-3.0-flash</code>
            <code>--tp 4</code>
          </Block>
          {down}
          <Block label="prepare_server_args()" tone="blue">
            <code>ServerArgs</code>
          </Block>
          {down}
          <div className="ct-pair">
            <Block label="model_path">
              <code>/models/Ling-3.0-flash</code>
            </Block>
            <Block label="tp_size">
              <code>4</code>
            </Block>
          </div>
        </>
      );
    case 'register':
      return (
        <>
          <Block label="BailingHybridConfig.model_type">
            <code>"{type}"</code>
          </Block>
          {down}
          <Block label="SGLang · _CONFIG_REGISTRY" tone="blue">
            <code>
              "{type}" : {className}
            </code>
          </Block>
          {down}
          <Block label="Transformers · AutoConfig.register(name, cls)" tone={m.known ? 'green' : 'red'}>
            <code>CONFIG_MAPPING["{type}"]</code>
            <code>{m.known ? className : t('none')}</code>
          </Block>
        </>
      );
    case 'read':
      return (
        <>
          <Block label={t('firstRead')}>
            <code>apply_muse_spark_env_defaults()</code>
          </Block>
          {down}
          <Block label={t('readFile')} tone="blue">
            <a href={hf('config.json')} target="_blank" rel="noreferrer">
              config.json <ExternalLink size={12} />
            </a>
          </Block>
          {down}
          <Block label="json.loads(text)">
            <code>model_type = "{type}"</code>
            <code>num_hidden_layers = {CONFIG.num_hidden_layers}</code>
            <code>layer_group_size = {CONFIG.layer_group_size}</code>
          </Block>
        </>
      );
    case 'lookup':
      return (
        <>
          <Block label={'config_dict["model_type"]'}>
            <code>"{type}"</code>
          </Block>
          {down}
          {m.blocked ? (
            tables
          ) : (
            <Block label="Transformers · AutoConfig.from_pretrained()" tone="blue">
              <code>CONFIG_MAPPING["{type}"]</code>
            </Block>
          )}
          {down}
          <Block label={m.blocked ? t('fail') : t('result')} tone={m.blocked ? 'red' : 'green'}>
            <code>{m.blocked ? 'ValueError · has_local_code = False' : 'config_class = ' + className}</code>
          </Block>
        </>
      );
    case 'init':
      return (
        <>
          <div className="ct-pair">
            <Block label="cls">
              <code>{className}</code>
            </Block>
            <Block label="config_dict">
              <code>short_conv_kernel_size = {CONFIG.short_conv_kernel_size}</code>
            </Block>
          </div>
          {down}
          <Block label="from_dict()" tone="blue">
            <code>config = cls(**config_dict)</code>
          </Block>
          {down}
          <Block label="config" tone="green">
            <code>use_kda = True</code>
            <code>full_attention_layer_ids = [{m.layers.join(', ')}]</code>
          </Block>
        </>
      );
    case 'return':
      return (
        <>
          <div className="ct-calls">
            {m.builds.map((n, i) => (
              <div key={i} data-temp={i % 2 === 1} data-final={i === 2}>
                <small>
                  {number(i)} · {i % 2 ? t('temporary') : t(i === 2 ? 'returned' : 'actual')}
                </small>
                <strong>
                  {n} {t('layers')}
                </strong>
                <code>{'configuration_utils.py L' + (i % 2 ? 1068 : 946)}</code>
              </div>
            ))}
          </div>
          <small>{t('cache')}</small>
        </>
      );
    case 'listen':
    case 'warm': {
      const warm = m.key === 'warm';
      return (
        <>
          <Block label={warm ? t('listening') : t('report')}>
            <code>{warm ? 'Uvicorn' : m.startup.localReplies + ' / 4 ready'}</code>
          </Block>
          {down}
          <Block tone="blue" label={warm ? t('verify') : t('reserved')}>
            <code>{warm ? 'res.status_code == 200' : 'server.run(sockets=_reserved_sockets(...))'}</code>
          </Block>
          {down}
          <Block tone={warm ? 'green' : undefined} label={warm ? t('accept') : t('waitWarm')}>
            <code>{warm ? 'ServerStatus.Up' : t('listening')}</code>
            <code>GET /ready · {m.readyCode}</code>
          </Block>
        </>
      );
    }
    default: {
      const label = { spawn: 'workerStart', weights: 'weightsIn', pools: 'byLayer', reports: 'report' }[
        m.key
      ];
      const input = {
        spawn: 'Engine._launch_subprocesses()',
        weights: architecture,
        pools: '35 KDA · 7 MLA',
        reports: 'scheduler.get_init_info()',
      }[m.key];
      const output = {
        spawn: 'TP4 · DP1 · PP1',
        weights: t('loaded'),
        pools: 'Attention Backend · CUDA Graph',
        reports: m.startup.localReplies + ' / 4 ready',
      }[m.key];
      return (
        <>
          <Block label={t(label)} tone="blue">
            <code>{input}</code>
            {m.key === 'weights' && <code>model.load_weights(weights)</code>}
          </Block>
          {down}
          <div className="ct-ranks" aria-label={t('workersTitle')}>
            {ranks.map((r) => {
              const status = r.reported
                ? 'ready'
                : m.blocked
                  ? 'rankWait'
                  : r.pools
                    ? 'built'
                    : r.weights
                      ? 'loaded'
                      : 'spawned';
              return (
                <div key={r.rank} data-state={status}>
                  <Server size={17} />
                  <code>GPU {r.gpu}</code>
                  <small>rank {r.rank}</small>
                  <b>{t(status)}</b>
                </div>
              );
            })}
          </div>
          {down}
          <Block label={m.blocked ? t('unavailable') : t('reserved')} tone={m.blocked ? 'red' : undefined}>
            <code>{output}</code>
          </Block>
        </>
      );
    }
  }
}

function Inspect({ m, t, showSource, restore, pause, view, change, open, enter, simulate, layer }) {
  const [title, description, question, answer] = t('stages')[m.blocked ? m.fault : m.key];
  return (
    <article className="ct-inspect" key={m.key + m.fault} data-blocked={m.blocked}>
      <header>
        <strong>
          {number(m.step)} · {title}
        </strong>
        <button onClick={showSource}>
          <FileCode2 size={15} />
          {t('code')}
        </button>
      </header>
      <ViewChooser view={view} change={change} />
      {view === 'implement' ? (
        <Implementation layer={layer} m={m} open={open} enter={() => enter(0)} />
      ) : view === 'debug' ? (
        <DebugLab m={m} showSource={showSource} simulate={simulate} enter={enter} />
      ) : (
        <>
          <p>{description}</p>
          <div className="ct-picture">
            <TracePicture m={m} t={t} />
          </div>
          <div className="ct-observe">
            {m.step < 6 ? (
              <>
                <span>
                  {t('readCount')} <b>{m.reads}</b>
                </span>
                <span>
                  {t('ctorCount')} <b>{m.builds.length}</b>
                </span>
              </>
            ) : (
              <>
                <span>
                  {t('reportsCount')} <b>{m.startup.localReplies} / 4</b>
                </span>
                <span>HTTP · {t(m.startup.up ? 'up' : m.startup.listener ? 'listening' : 'cold')}</span>
              </>
            )}
          </div>
          {m.key === 'weights' && <IntoModel enter={() => enter(0)} />}
          <div className="ct-action">
            <b>{t(m.custom ? 'adapt' : 'reuse')}</b> {t('actions')[m.key]}
          </div>
          <details
            onToggle={(e) => {
              if (e.currentTarget.open) pause();
            }}
          >
            <summary>
              <CircleHelp size={17} />
              <span>
                <small>
                  {t('debug')} · <span className="ct-show">{t('reveal')}</span>
                  <span className="ct-hide">{t('hide')}</span>
                </small>
                {question}
              </span>
              <ChevronDown size={16} />
            </summary>
            <p>{answer}</p>
          </details>
        </>
      )}
      {m.blocked && (
        <button className="ct-repair" onClick={restore}>
          {t(m.fault === 'missing' ? 'fix' : 'resume')}
        </button>
      )}
    </article>
  );
}

export default function ConfigTrace({ layer, onLayer }) {
  const [lang] = useLanguage(),
    t = (k) => i18n[lang][k];
  const [step, setStep] = useState(0),
    [fault, setFault] = useState('none'),
    [isPlaying, setPlaying] = useState(false),
    [sourceStep, setSourceStep] = useState(null),
    [selectedFile, setSelectedFile] = useState(null),
    [view, setView] = useState('run'),
    [construction, setConstruction] = useState(null);
  const guide = (key) => guideCopy[lang][key];
  const file = selectedFile ? guideSource(selectedFile, lang) : null;
  if (selectedFile === 'lesson/decoder' && layer.kind === 'mla') file.initialRow = 1;
  const inside = construction !== null;
  const container = useRef(null);
  const m = deriveTrace(step, fault);
  const end = step === m.limit,
    rail = useRef(null),
    bar = useRef(null);
  const phase = m.blocked ? 'blocked' : end ? 'done' : isPlaying ? 'running' : step ? 'paused' : 'idle';
  const pause = () => setPlaying(false);
  const jump = (i) => {
    pause();
    setStep(i);
  };
  const reset = () => {
    setView('run');
    setFault('none');
    jump(0);
  };
  const togglePlay = () => {
    setView('run');
    if (end) setStep(0);
    setPlaying(!isPlaying);
  };
  const handleNextStep = () => jump(Math.min(step + 1, m.limit));
  const selectFault = (f) => {
    setView('run');
    setFault(f);
    jump(faults[f] ?? 0);
  };
  useEffect(() => {
    if (!isPlaying) return;
    if (end) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setStep(step + 1), 4300);
    return () => clearTimeout(timer);
  }, [isPlaying, step, end]);
  const focusRequested = useRef(false);
  useEffect(() => {
    if (!focusRequested.current) return;
    if (inside) {
      const top = container.current.getBoundingClientRect().top;
      if (top < 54 || top > 100) window.scrollBy({ top: top - 60, behavior: 'instant' });
      return;
    }
    const target = rail.current.querySelector('[aria-current=step]');
    const inspector = rail.current.querySelector('.ct-wide');
    if (!inspector.offsetWidth) {
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      return;
    }
    // On short screens keep the selected row visible even if the whole
    // aligned two-column panel is taller than the viewport.
    const top = parseFloat(getComputedStyle(bar.current).top) + bar.current.offsetHeight + 10;
    const node = target.getBoundingClientRect();
    const panel = inspector.getBoundingClientRect();
    const above = Math.min(node.top, panel.top) - top;
    const below = Math.max(node.bottom, panel.bottom) - window.innerHeight + 12;
    const fit = above < 0 ? above : Math.min(above, Math.max(0, below));
    const dy =
      panel.height > window.innerHeight - top - 12
        ? Math.max(panel.top - top, node.bottom - window.innerHeight + 12)
        : fit;
    if (Math.abs(dy) > 1) window.scrollBy({ top: dy, behavior: 'instant' });
  }, [step, fault, construction, view]);
  const interact = (fn) => () => {
    focusRequested.current = true;
    fn();
  };
  const openSource = (i) => {
    pause();
    setSourceStep(i);
  };
  const lesson = t('stages')[m.blocked ? fault : m.key];
  const preview = sourceStep === null ? null : deriveTrace(sourceStep, fault);
  const sourceLesson = preview && t('stages')[preview.blocked ? fault : preview.key];
  const open = (ref) => {
    pause();
    setSelectedFile(ref);
  };
  const move = (index) => {
    focusRequested.current = true;
    pause();
    setConstruction(index);
  };
  const inspector = (
    <Inspect
      key={m.key + fault}
      m={m}
      t={t}
      showSource={() => openSource(step)}
      view={view}
      layer={layer}
      change={(v) => {
        pause();
        focusRequested.current = true;
        setView(v);
      }}
      enter={move}
      open={open}
      simulate={(f) => interact(() => selectFault(f))()}
      pause={pause}
      restore={interact(() => {
        setFault('none');
        setView('run');
      })}
    />
  );
  return (
    <div
      className="ct-trace"
      ref={container}
      data-view={inside ? 'build' : view}
      data-phase={phase}
      data-stage={m.key}
      data-fault={fault}
    >
      {inside ? (
        <ModelConstruction
          layer={layer}
          onLayer={onLayer}
          index={construction}
          go={move}
          open={open}
          leave={() => move(null)}
          advance={() => {
            move(null);
            setView('run');
            handleNextStep();
          }}
        />
      ) : (
        <>
          <div className="ct-command">
            <Terminal size={17} />
            <code>sglang serve --model-path /models/Ling-3.0-flash --tp 4</code>
            <small>{t('scope')}</small>
          </div>
          <div ref={bar} className="ct-controls">
            <div className="ct-modes">
              {['none', 'missing', 'late'].map((f) => (
                <button key={f} aria-pressed={fault === f} onClick={interact(() => selectFault(f))}>
                  {f !== 'none' && <Bug size={13} />}
                  {t(f === 'none' ? 'normal' : f)}
                </button>
              ))}
            </div>
            <div className="ct-transport">
              <button aria-label={t('reset')} title={t('reset')} onClick={interact(reset)}>
                <RotateCcw size={15} />
              </button>
              <button aria-label={t('previous')} disabled={!step} onClick={interact(() => jump(step - 1))}>
                <ChevronLeft size={17} />
              </button>
              <button className="ct-play" onClick={interact(togglePlay)}>
                {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                {t(isPlaying ? 'pause' : end ? 'replay' : 'play')}
              </button>
              <button aria-label={t('next')} disabled={end} onClick={interact(handleNextStep)}>
                <ChevronRight size={17} />
              </button>
              <output>
                {number(step)} / {milestones.length}
              </output>
            </div>
          </div>
          <div className="ct-guide">
            <span>{t('guide')}</span>
            <strong aria-live="polite" data-alert={m.blocked}>
              {t(m.blocked ? 'stop' : m.status)} · {lesson[0]}
            </strong>
          </div>
          <div className="ct-work" ref={rail}>
            <div className="ct-rail">
              {milestones.map(({ key, symbol }, i) => {
                const state =
                  i > m.limit ? 'blocked' : i === step ? 'current' : i < step ? 'passed' : 'pending';
                const title = t('stages')[key][0];
                return (
                  <React.Fragment key={key}>
                    {i > 0 && (
                      <DiagramArrow
                        direction="down"
                        className={i <= step ? 'ct-line done' : 'ct-line'}
                        size={16}
                      />
                    )}
                    <div className="ct-node" data-state={state} data-error={m.blocked && i === step}>
                      <button
                        aria-current={i === step ? 'step' : undefined}
                        disabled={i > m.limit}
                        onClick={interact(() => jump(i))}
                      >
                        <b>
                          {i === step && m.blocked ? (
                            <AlertTriangle size={15} />
                          ) : i < step ? (
                            <Check size={16} />
                          ) : (
                            number(i)
                          )}
                        </b>
                        <span>
                          {title}
                          <code>{symbol}</code>
                        </span>
                        <span className="sr-only">{t(state)}</span>
                      </button>
                      <button
                        disabled={i > m.limit}
                        title={t('code')}
                        aria-label={title + ' · ' + t('code')}
                        onClick={() => openSource(i)}
                      >
                        <FileCode2 size={16} />
                      </button>
                    </div>
                    {i === step && <div className="ct-small">{inspector}</div>}
                  </React.Fragment>
                );
              })}
            </div>
            <div className="ct-wide">{inspector}</div>
          </div>
        </>
      )}
      <p className="ct-boundary">{t('boundary')}</p>
      {file && (
        <Sources
          t={t}
          example={file}
          title={inside ? guide('stageTitles')[construction] : lesson[0]}
          watch={file.cue}
          caption={guide('code')}
          explain={(article) => article.rows}
          noteHint={guide('kbd')}
          onClose={() => setSelectedFile(null)}
        />
      )}
      {preview && (
        <Sources
          t={t}
          keys={preview.sources}
          explain={(article) => guideSource(article.sourceKey, lang).rows}
          noteHint={guide('kbd')}
          watch={sourceLesson[4]}
          title={sourceLesson[0]}
          onClose={() => setSourceStep(null)}
        />
      )}
    </div>
  );
}
