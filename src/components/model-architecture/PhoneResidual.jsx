import React,{useId,useLayoutEffect,useRef,useState} from 'react';
import {ArrowDown,DiagramArrowMarker} from '../diagram/DiagramArrow';

export default function PhoneResidual({children,t,onExplain}) {
  const root=useRef(null),add=useRef(null),[wire,setWire]=useState(null),id=useId().replace(/:/g,'');
  useLayoutEffect(()=>{
    const measure=()=>{const r=root.current.getBoundingClientRect(),a=add.current.getBoundingClientRect(),entry=root.current.querySelector('.ma-transform').getBoundingClientRect();setWire({width:r.width,height:r.height,x:a.left-r.left-1,y:a.top-r.top+a.height/2,entry:entry.top-r.top-1});};
    const observer=new ResizeObserver(measure);observer.observe(root.current);observer.observe(add.current);measure();return()=>observer.disconnect();
  },[]);
  return <div className="ma-phone-residual" ref={root}>
    <span className="ma-phone-residual-label">{t('residual')}</span>
    {wire&&<svg className="ma-phone-residual-wire" width={wire.width} height={wire.height} aria-hidden="true"><defs><DiagramArrowMarker id={`phone-residual-${id}`}/></defs><path d={`M${wire.width/2} 0V${wire.entry}`} markerEnd={`url(#phone-residual-${id})`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/><path d={`M${wire.width/2} 0H14Q8 0 8 6V${wire.y-6}Q8 ${wire.y} 14 ${wire.y}H${wire.x}`} markerEnd={`url(#phone-residual-${id})`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>}
    <div className="ma-transform">{children}</div><ArrowDown/>
    <button ref={add} type="button" className="ma-add" aria-label={t('residualTitle')} onClick={onExplain}><b>+</b><span>{t('add')}</span></button>
  </div>;
}
