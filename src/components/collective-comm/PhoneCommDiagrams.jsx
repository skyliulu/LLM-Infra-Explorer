import React from 'react';
import {ArrowDown} from '../diagram/DiagramArrow';

const Node=({x,y,label,tone='indigo',w=76})=><g className={`cc-svg-node ${tone}`}><rect x={x} y={y} width={w} height="32" rx="6"/><text x={x+w/2} y={y+21} textAnchor="middle" style={{fontSize:12,fill:'currentColor'}}>{label}</text></g>;
const Edge=props=><line className="cc-svg-edge" vectorEffect="non-scaling-stroke" style={{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}} {...props}/>;

export function PhoneCommAlgo({algo,t}) {
  if(algo==='tree')return <div className="phone-comm-scene"><strong>{t('svgAlgoTreeHdr')}</strong>{[0,1].map(tree=><div key={tree}><p>{t(tree?'svgAlgoTreeB':'svgAlgoTreeA')}</p><svg className="cc-svg" viewBox="0 0 300 180" role="img" aria-label={t(tree?'svgAlgoTreeB':'svgAlgoTreeA')}>
    <g strokeDasharray={tree?'4 3':undefined}><Edge x1="150" y1="42" x2="76" y2="70"/><Edge x1="150" y1="42" x2="224" y2="70"/><Edge x1="76" y1="102" x2="42" y2="136"/><Edge x1="76" y1="102" x2="126" y2="136"/><Edge x1="224" y1="102" x2="244" y2="136"/></g>
    <Node x={112} y={10} label={`GPU ${tree?3:0}`} tone={tree?'emerald':'indigo'}/><Node x={38} y={70} label={`GPU ${tree?4:1}`}/><Node x={186} y={70} label={`GPU ${tree?5:2}`}/>{[0,1,2].map((n)=><Node key={n} x={[4,88,206][n]} y={136} label={`GPU ${tree?n:n+3}${n===2?'…':''}`}/>)}</svg></div>)}<p>{t('svgAlgoTreeFoot')}</p></div>;
  if(algo==='nvls')return <div className="phone-comm-scene"><strong>{t('svgAlgoNvlsHdr')}</strong><div className="phone-comm-card optimal"><strong>{t('svgAlgoNvlsCore')}</strong><p>{t('svgAlgoNvlsSub')}</p></div><svg className="cc-svg" viewBox="0 0 300 240" role="img" aria-label={t('svgAlgoNvlsAria')}>
    <path d="M150 0V14 M14 14H286 M70 14Q64 14 64 20V40 M230 14Q236 14 236 20V40 M14 14Q8 14 8 20V181Q8 187 14 187H26 M286 14Q292 14 292 20V181Q292 187 286 187H274" className="cc-svg-edge" fill="none" vectorEffect="non-scaling-stroke" style={{strokeWidth:2,strokeLinecap:"round",strokeLinejoin:"round"}}/>
    {[{x:26,y:40},{x:198,y:40},{x:26,y:171},{x:198,y:171}].map((n,i)=><Node key={i} x={n.x} y={n.y} label={`GPU ${i}`}/>)}
  </svg><p>{t('svgAlgoNvlsSm')}</p></div>;
  return <div className="phone-comm-scene"><strong>{t('svgAlgoRingHdr')}</strong><svg className="cc-svg" viewBox="0 0 300 220" role="img" aria-label={t('svgAlgoRingAria')}>
    <rect className="cc-svg-ring" x="60" y="40" width="180" height="140" rx="16" vectorEffect="non-scaling-stroke" style={{strokeWidth:2}}/>
    {[{x:22,y:24},{x:202,y:24},{x:202,y:164},{x:22,y:164}].map((n,i)=><Node key={i} x={n.x} y={n.y} label={`GPU ${i}`}/>)}
  </svg><p>{t('svgAlgoRingP1')}</p><p>{t('svgAlgoRingP2')}</p></div>;
}

export function PhoneRdmaPath({mode,t}) {
  const tcp=mode==='tcp_host',storm=mode==='roce_pfc_storm';
  const gpu=<div className="phone-comm-card"><strong>GPU 0</strong><span>HBM</span></div>;
  const host=<div className="phone-comm-card"><strong>{t('svgRdmaHost')}</strong><span>{t('svgRdmaCopy')}</span></div>;
  const nic=receiving=><div className={`phone-comm-card ${storm?'warning':'optimal'}`}><strong>{t('svgRdmaNic')}</strong><span>{t(tcp?'svgRdmaHostDma':receiving?'svgRdmaWriteDirect':'svgRdmaP2pDma')}</span>{!tcp&&<small>{t('svgRdmaHost')} · {t('svgRdmaBypass')}</small>}</div>;
  return <div className="phone-comm-scene"><strong>{t(tcp?'svgRdmaHdrTcp':storm?'svgRdmaHdrStorm':'svgRdmaHdrRdma')}</strong>
    <div className="phone-comm-machine"><h4>{t('svgRdmaNodeA')}</h4>{gpu}<ArrowDown/>{tcp&&<>{host}<ArrowDown/></>}{nic(false)}</div>
    <ArrowDown/><div className={`phone-comm-card ${storm?'warning':''}`}><strong>{t('svgRdmaLeaf')}</strong><p>{t(storm?'svgRdmaStorm1':tcp?'svgRdmaTcp1':'svgRdmaOk1')}</p><p>{t(storm?'svgRdmaStorm2':tcp?'svgRdmaTcp2':'svgRdmaOk2')}</p></div><ArrowDown/>
    <div className="phone-comm-machine"><h4>{t('svgRdmaNodeB')}</h4>{nic(true)}<ArrowDown/>{tcp&&<>{host}<ArrowDown/></>}{gpu}</div>
  </div>;
}
