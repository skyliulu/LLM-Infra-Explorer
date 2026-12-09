import React,{useId,useLayoutEffect,useRef,useState} from 'react';
import {Check} from 'lucide-react';
import {MathFormula} from '../linear-attention/MathFormula';
import {DiagramArrowMarker} from '../diagram/DiagramArrow';
import {usePhoneLayout} from '../diagram/DiagramViewport';

// Geometry is measured from the actual boxes; model routes alone choose the edges.
export default function MoERouting({model,token,t}) {
 const phone=usePhoneLayout();
 const root=useRef(null),id=useId().replace(/:/g,''),[boxes,setBoxes]=useState(null);
 useLayoutEffect(()=>{
  const el=root.current;
  const measure=()=>{
   const r=el.getBoundingClientRect(),nodes={};
   el.querySelectorAll('[data-route-node]').forEach(node=>{const b=node.getBoundingClientRect();nodes[node.dataset.routeNode]={left:b.left-r.left,right:b.right-r.left,cy:b.top-r.top+b.height/2,cx:b.left-r.left+b.width/2,top:b.top-r.top,bottom:b.bottom-r.top};});
   setBoxes({width:r.width,height:r.height,nodes});
  };
  const observer=new ResizeObserver(measure);observer.observe(el);el.querySelectorAll('[data-route-node]').forEach(node=>observer.observe(node));measure();return()=>observer.disconnect();
 },[token,t,phone]);
 const selected=model.routes[token].ids;
 const paths=[];
 if(boxes){
  const {nodes:n,width,height}=boxes,cy=height/2,split=12;
  const plain=(key,d,tone='')=>paths.push({key,d,tone});
  const arrow=(key,x1,y,x2,tone='')=>paths.push({key,d:`M${x1} ${y}H${x2-1}`,head:true,tone});
  const bus=(key,x,ports,side,tone='')=>{
   const sorted=[...ports].sort((a,b)=>a.y-b.y),first=sorted[0],last=sorted.at(-1),r=Math.min(6,(last.y-first.y)/2),turn=x+side*r;
   plain(key,`M${first.x} ${first.y}H${turn}Q${x} ${first.y} ${x} ${first.y+r}V${last.y-r}Q${x} ${last.y} ${turn} ${last.y}H${last.x}`,tone);
   sorted.slice(1,-1).forEach((p,i)=>plain(key+'-branch-'+i,`M${x} ${p.y}H${p.x}`,tone));
  };
  if(phone){
   const input=4,fork=14,merge=width-5;
   plain('input',`M${width/2} 0H${input}V${n.router.cy}`);
   arrow('shared-in',input,n.shared.cy,n.shared.left);
   arrow('router-in',input,n.router.cy,n.router.left);
   plain('router-out',`M${n.router.cx} ${n.router.bottom}V${n.router.bottom+8}H${fork}V${Math.max(...selected.map(i=>n['expert-'+i].cy))}`,'selected');
   selected.forEach(i=>arrow('expert-in-'+i,fork,n['expert-'+i].cy,n['expert-'+i].left,'selected'));
   const outputs=[n.shared,...selected.map(i=>n['expert-'+i])];
   outputs.forEach((node,i)=>plain('merge-branch-'+i,`M${node.right} ${node.cy}H${merge}`));
   plain('merge-bus',`M${merge} ${Math.min(...outputs.map(node=>node.cy))}V${n.merge.cy}`);
   arrow('merge-in',merge,n.merge.cy,n.merge.right+2);
  }else{
  plain('input',`M0 ${cy}H${split}`);
  bus('input-bus',split,[{x:n.shared.left-8,y:n.shared.cy},{x:n.router.left-8,y:n.router.cy}],1);
  arrow('shared-in',n.shared.left-8,n.shared.cy,n.shared.left);
  arrow('router-in',n.router.left-8,n.router.cy,n.router.left);
  const fork=(n.router.right+n['expert-0'].left)/2;
  plain('router-out',`M${n.router.right} ${n.router.cy}H${fork}`,'selected');
  bus('router-bus',fork,selected.map(i=>({x:n['expert-'+i].left-8,y:n['expert-'+i].cy})),1,'selected');
  selected.forEach(i=>arrow('expert-in-'+i,n['expert-'+i].left-8,n['expert-'+i].cy,n['expert-'+i].left,'selected'));
  const merge=n.merge.left-18,outputs=[n.shared,...selected.map(i=>n['expert-'+i])];
  bus('merge-bus',merge,outputs.map(node=>({x:node.right,y:node.cy})),-1);
  arrow('merge-in',merge,n.merge.cy,n.merge.left);
  }

 }
 return <div className="ma-moe-compute ma-parallel-routing" ref={root}>
  {boxes&&<svg className="ma-routing-edges" width={boxes.width} height={boxes.height} viewBox={`0 0 ${boxes.width} ${boxes.height}`} aria-hidden="true"><defs><DiagramArrowMarker id={id+'-normal'}/><DiagramArrowMarker id={id+'-selected'} className="ma-route-selected"/></defs>{paths.map(p=><path key={p.key} data-route-edge={p.key} className={p.tone==='selected'?'ma-route-selected':''} d={p.d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" markerEnd={p.head?`url(#${id+'-'+(p.tone||'normal')})`:undefined}/>)}</svg>}
  <div className="ma-shared" data-route-node="shared"><strong>{t('shared')}</strong><MathFormula>{'E_{\\mathrm{shared}}(x_{'+token+'})'}</MathFormula></div>
  <div className="ma-router" data-route-node="router"><strong>{t('router')}</strong><MathFormula>{'S_{'+token+'}=\\{'+selected.join(',')+'\\}'}</MathFormula></div>
  <div className="ma-parallel-experts"><strong>{t('parallelExperts')}</strong><div className="ma-expert-grid">{model.experts.map(e=><div key={e.id} data-route-node={'expert-'+e.id} data-testid={'modelarch-expert-'+e.id} className="ma-expert" data-executed={e.active}><strong>{t('expert')} {e.id}</strong><MathFormula>{'E_{'+e.id+'}(x_{'+token+'})'}</MathFormula><small>{t(e.active?'selectedExperts':'notSelected')}</small>{e.active&&<Check size={13} aria-hidden="true"/>}</div>)}</div></div>
  <div className="ma-merge" data-route-node="merge"><strong>{t('combine')}</strong><MathFormula>{'\\begin{aligned}E_s(x_{'+token+'})&+'+selected.map(i=>'a_{'+token+','+i+'}E_'+i+'(x_{'+token+'})').join('\\\\&+')+'\\end{aligned}'}</MathFormula></div>
 </div>;
}
