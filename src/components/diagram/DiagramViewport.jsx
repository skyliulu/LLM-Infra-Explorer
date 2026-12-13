import React, {useState, useSyncExternalStore} from 'react';
import {Maximize2, Minus, Plus} from 'lucide-react';
import {useLanguage} from '../../lib/LanguageContext';
import './diagram-viewport.css';

const query = '(max-width: 767px)';
const subscribe = listener => {
  const media = window.matchMedia(query);
  media.addEventListener('change', listener);
  return () => media.removeEventListener('change', listener);
};
export const usePhoneLayout = () => useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);

const i18n = {
  zh: {fit: '全图', zoomIn: '放大图示', zoomOut: '缩小图示', controls: '图示缩放', fitHint: '全图已适配屏宽，可放大查看细节。', zoomHint: '已放大，可拖动查看；点“全图”返回完整结构。'},
  en: {fit: 'Fit', zoomIn: 'Zoom in diagram', zoomOut: 'Zoom out diagram', controls: 'Diagram zoom', fitHint: 'The whole diagram fits the screen. Zoom in for details.', zoomHint: 'Pan to inspect details. Tap Fit to see the whole structure.'},
};
const levels = [1, 1.5, 2, 3];

/** Preserve desktop geometry; phones start with the whole SVG in view. */
export default function DiagramViewport({children, className = '', ...props}) {
  const phone = usePhoneLayout();
  const [language] = useLanguage();
  const t = key => i18n[language][key];
  const [level, setLevel] = useState(0);
  if (!phone) return <div className={className} {...props}>{children}</div>;
  return <div className={`${className} mobile-diagram`} {...props} data-diagram-fit={level === 0}>
    <div className="mobile-diagram-tools" role="group" aria-label={t('controls')}>
      <button type="button" onClick={() => setLevel(0)} aria-pressed={level === 0}><Maximize2 size={14}/>{t('fit')}</button>
      <span aria-live="polite">{Math.round(levels[level] * 100)}%</span>
      <button type="button" onClick={() => setLevel(n => Math.max(0, n - 1))} disabled={level === 0} aria-label={t('zoomOut')}><Minus size={16}/></button>
      <button type="button" onClick={() => setLevel(n => Math.min(levels.length - 1, n + 1))} disabled={level === levels.length - 1} aria-label={t('zoomIn')}><Plus size={16}/></button>
    </div>
    <div className="mobile-diagram-scroll" tabIndex={level > 0 ? 0 : undefined}>
      <div className="mobile-diagram-content" style={{width: `${levels[level] * 100}%`}}>{children}</div>
    </div>
    <p className="mobile-diagram-hint">{t(level === 0 ? 'fitHint' : 'zoomHint')}</p>
  </div>;
}
