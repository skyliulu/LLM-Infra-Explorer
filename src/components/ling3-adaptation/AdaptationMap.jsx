import React, { useState } from 'react';
import { Boxes, ChevronRight, Cpu, FileCode2, MessagesSquare, Network } from 'lucide-react';
import { useLanguage } from '../../lib/LanguageContext';
import { LING_ADAPTATION_WORK, outlineHref } from '../../lib/chapter-outlines';
import { Sources } from './ConfigTrace';
import { i18n } from './config-trace-content';
import { source as sourceUrl } from './model';
import { classGroups, classSites, mapCopy, groups, tasks, readingKey } from './adaptation-map';
import { notes, calls, pairSource } from './source-notes';
import './adaptation-map.css';
import offlineSource from './offline-source.json';

const { excerpts } = offlineSource.classes;

const icons = { entry: Boxes, request: MessagesSquare, compute: Cpu, ship: Network };
const byId = Object.fromEntries(LING_ADAPTATION_WORK.map((w) => [w.id, w]));
const shortName = (key) => key.split('.').at(-1);

function ClassList({ id, t, show }) {
  return (
    <dl className="am-classes">
      {classGroups[id].map(([role, ...classes]) => (
        <div key={role}>
          <dt>{t('roles')[role]}</dt>
          <dd>
            {classes.map((key) => (
              <button
                key={key}
                aria-haspopup="dialog"
                aria-label={[t('roles')[role], shortName(key), t('source')].join(' · ')}
                onClick={() => show({ id, key })}
              >
                <code>{shortName(key)}</code>
              </button>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function TaskSources({ id, initialKey, check, t, close }) {
  const [lang] = useLanguage();
  const [key, setKey] = useState(initialKey);
  const reading = key && readingKey(id, key, excerpts);
  const example = key && {
    file: 'python/sglang/srt/' + classSites[key][0],
    url: sourceUrl(classSites[key][0]),
    segments: excerpts[reading],
  };
  return (
    <Sources
      title={t('rows')[id][0]}
      t={(k) => i18n[lang][k]}
      keys={tasks[id][1]}
      example={example}
      noteHint={t('noteHint')}
      explain={({ segments, sourceKey, cue }) =>
        pairSource(
          segments,
          reading ? notes[reading] : [[0, cue, calls[sourceKey][0], cue, calls[sourceKey][1]]],
          lang,
        )
      }
      watch={key ? t('focus')[reading] : check}
      caption={t(key ? 'focusLabel' : 'check')}
      onClose={close}
    >
      <label className="am-source-picker">
        <span>{t('definitions')}</span>
        <select value={key} onChange={(event) => setKey(event.target.value)}>
          {classGroups[id].map(([role, ...names]) => (
            <optgroup key={role} label={t('roles')[role]}>
              {names.map((name) => (
                <option key={name} value={name}>
                  {shortName(name)} · {t('roles')[role]}
                </option>
              ))}
            </optgroup>
          ))}
          <option value="">{t('related')}</option>
        </select>
        <small>{t('noteHint')}</small>
      </label>
    </Sources>
  );
}

export default function AdaptationMap({ copy }) {
  const [lang] = useLanguage(),
    t = (k) => mapCopy[lang][k];
  const [source, setSource] = useState(null);
  return (
    <section className="la-section am-map">
      <h2 data-section-anchor="ling-overview">{t('title')}</h2>
      <p>{t('intro')}</p>
      {groups.map(([group, ids]) => {
        const Icon = icons[group];
        return (
          <div key={group} className="am-group" data-group={group}>
            <h3>
              <Icon size={20} />
              {t(group)}
            </h3>
            <div>
              {ids.map((id) => {
                const [kind] = tasks[id],
                  [title, detail] = t('rows')[id],
                  n = byId[id].number;
                return (
                  <div key={id} className="am-task">
                    <div className="am-main">
                      <a href={outlineHref('ling3adaptation', id)} title={t('enter')}>
                        <b>{n}</b>
                        <div>
                          <strong>{title}</strong>
                          <small>{t(kind)}</small>
                          <p>{detail}</p>
                        </div>
                        <ChevronRight size={17} />
                      </a>
                      <ClassList id={id} t={t} show={setSource} />
                    </div>
                    <button
                      aria-haspopup="dialog"
                      onClick={() => setSource({ id, key: classGroups[id][0][1] })}
                      aria-label={title + ' · ' + t('source')}
                    >
                      <FileCode2 size={15} />
                      {t('source')}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      {source && (
        <TaskSources
          id={source.id}
          initialKey={source.key}
          t={t}
          check={copy[source.id].result}
          close={() => setSource(null)}
        />
      )}
    </section>
  );
}
