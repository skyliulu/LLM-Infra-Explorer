import React,{useLayoutEffect,useRef,useState} from 'react';
import './diagram-arrow.css';

// Open 45° heads have 5px arms around the tip, independent of icon size.
const arrowPaths = head => ({
 right: `M5 12H19 M${19-head} ${12-head}L19 12L${19-head} ${12+head}`,
 down: `M12 5V19 M${12-head} ${19-head}L12 19L${12+head} ${19-head}`,
 up: `M12 19V5 M${12-head} ${5+head}L12 5L${12+head} ${5+head}`,
 downRight: `M5 5L19 19 M19 ${19-head}V19H${19-head}`,
 downLeft: `M19 5L5 19 M5 ${19-head}V19H${5+head}`,
});
export default function DiagramArrow({direction='right',size=17,className='',style,...props}) {
 return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props} className={`diagram-arrow ${className}`} style={style}><path d={arrowPaths(5*24/size)[direction]} vectorEffect="non-scaling-stroke"/></svg>;
}
export const ArrowRight=props=><DiagramArrow {...props} direction="right"/>;
export const ArrowDown=props=><DiagramArrow {...props} direction="down"/>;
export const ArrowUp=props=><DiagramArrow {...props} direction="up"/>;

// markerUnits avoids heads growing with stroke width; refX places the tip at the endpoint.
export function DiagramArrowMarker({id,className=''}) {
 return <marker id={id} viewBox="0 0 14 14" refX="10" refY="7" markerWidth="14" markerHeight="14" markerUnits="userSpaceOnUse" orient="auto" overflow="visible"><path className={className} d="M5 2L10 7L5 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></marker>;
}

export function DiagramConnector({length=48,className='',head=true,stretch=false}) {
 const ref=useRef(null),[width,setWidth]=useState(length);
 useLayoutEffect(()=>{if(!stretch)return;const observer=new ResizeObserver(([entry])=>setWidth(entry.contentRect.width));observer.observe(ref.current);return()=>observer.disconnect();},[stretch]);
 const y=8.5,tip=(stretch?width:length)-1;
 return <svg ref={ref} className={`diagram-arrow diagram-connector ${stretch?'diagram-connector-stretch':''} ${className}`} width={length} height="17" viewBox={`0 0 ${stretch?width:length} 17`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d={`M1 ${y}H${tip}`+(head?` M${tip-5} ${y-5}L${tip} ${y}L${tip-5} ${y+5}`:``)} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>;
}
