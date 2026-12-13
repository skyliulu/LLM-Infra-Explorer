import React, { useEffect, useRef } from 'react';
import { X, ExternalLink } from 'lucide-react';
import { MathFormula } from '../linear-attention/MathFormula';
import { DiagramConnector } from '../diagram/DiagramArrow';
import { useLanguage } from '../../lib/LanguageContext';
import { deriveKVInspection } from './kv-inspector-model';
import { inspectorI18n } from './kv-journey-content';
import './kv-inspector.css';
import offlineSource from './offline-source.json';

const sourceBook = offlineSource.kv;

export default function KVInspector({ model, selection, rank, opener, onClose }) {
  const [lang] = useLanguage(),
    copy = inspectorI18n[lang],
    t = (key) => key.split('.').reduce((o, k) => o?.[k], copy),
    ref = useRef(null);
  const m = deriveKVInspection(model, selection, rank),
    topic = t('topics.' + m.topic),
    entries = m.sourceKeys.map((key) => sourceBook.entries[key]);
  useEffect(() => {
    const dialog = ref.current,
      body = document.body,
      overflow = body.style.overflow,
      padding = body.style.paddingRight;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbar)
      body.style.paddingRight = parseFloat(getComputedStyle(body).paddingRight) + scrollbar + 'px';
    body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      body.style.overflow = overflow;
      body.style.paddingRight = padding;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);
  const containTab = (e) => {
    if (e.key !== 'Tab') return;
    const nodes = [...ref.current.querySelectorAll('button:not([disabled]),a[href],[tabindex="0"]')].filter(
        (n) => n.getClientRects().length,
      ),
      first = nodes[0],
      last = nodes.at(-1);
    if (e.shiftKey && (document.activeElement === first || !ref.current.contains(document.activeElement))) {
      e.preventDefault();
      last?.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first?.focus();
    }
  };
  return (
    <dialog
      ref={ref}
      className="kv-inspector"
      data-testid="kv-inspector"
      aria-labelledby="kv-inspector-title"
      onKeyDown={containTab}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
            onClose();
        }
      }}
    >
      <header className="kv-inspector-header">
        <div>
          <small>{'GPU ' + m.rank + ' · rank ' + m.rank + ' · req_pool_idx ' + m.requestRow}</small>
          <h2 id="kv-inspector-title">{topic.title}</h2>
          <p>{t('paused')}</p>
        </div>
        <button autoFocus type="button" aria-label={t('close')} onClick={onClose}>
          <X size={20} />
        </button>
      </header>
      <div className="kv-inspector-body">
        <div className="kv-inspector-explanation">
          <h3>{t('context')}</h3>
          <div className="kv-inspector-path">
            {m.path.map((part, i) => (
              <React.Fragment key={i}>
                {i > 0 && <DiagramConnector length={23} />}
                <code>{part}</code>
              </React.Fragment>
            ))}
          </div>
          {m.cell && (
            <p className="kv-inspector-selected">
              <code>
                {'Layer ' +
                  m.layer +
                  ' · page ' +
                  m.cell.page +
                  ' · loc ' +
                  m.cell.loc +
                  ' · ' +
                  (m.cell.token || m.cell.status)}
              </code>
            </p>
          )}
          {m.slot && (
            <p className="kv-inspector-selected">
              <code>{'state slot ' + m.slot.slot + ' · ' + m.slot.owner}</code>
            </p>
          )}
          {['why', 'contents', 'reader', 'without'].map((key) => (
            <section className="kv-inspector-reason" key={key}>
              <h3>{t(key)}</h3>
              <p>{topic[key]}</p>
            </section>
          ))}
          {m.shapes.length > 0 ? (
            <section className="kv-inspector-shapes">
              <h3>{t('axes')}</h3>
              {m.shapes.map((s) => (
                <article key={s.id}>
                  <header>
                    <code>{s.id}</code>
                    <span>{s.dtype}</span>
                  </header>
                  <MathFormula>{s.latex}</MathFormula>
                  <dl>
                    {s.axes.map(([key, n], i) => (
                      <div key={key}>
                        <dt>
                          <small>
                            {t('dimension')} {i}
                          </small>
                          <MathFormula>{String(n)}</MathFormula>
                        </dt>
                        <dd>{t('axis.' + key)}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
              ))}
            </section>
          ) : (
            <p className="kv-inspector-note">{t('notTensor')}</p>
          )}
          {m.formula && <MathFormula>{m.formula}</MathFormula>}
          <small className="kv-inspector-note">{t('fixedScope')}</small>
        </div>
        <div className="kv-inspector-source-stack">
          {entries.map((entry, j) => (
            <section key={j} className="kv-inspector-source kv-source">
              <header>
                <h3>{t('code')}</h3>
                <a
                  href={`https://github.com/${sourceBook.repository}/blob/${sourceBook.revision}/${entry.path}#L${entry.segments[0].start}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t('source')}
                  <ExternalLink size={13} />
                </a>
              </header>
              <small>{entry.path}</small>
              <pre tabIndex="0">
                {entry.segments.map((seg, i) => (
                  <React.Fragment key={seg.start}>
                    {i > 0 && <div className="kv-code-gap">{t('omitted')}</div>}
                    {seg.lines.map((line, n) => (
                      <div key={seg.start + n}>
                        <span>{seg.start + n}</span>
                        <code>{line || ' '}</code>
                      </div>
                    ))}
                  </React.Fragment>
                ))}
              </pre>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
