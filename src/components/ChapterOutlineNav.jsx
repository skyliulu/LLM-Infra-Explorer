import React from 'react';
import {BookOpen} from 'lucide-react';
import {outlineHref,resolveOutlineSection} from '../lib/chapter-outlines';
import './chapter-outline.css';

// The site navigation keeps English labels, including this chapter-local tree.
export default function ChapterOutlineNav({chapter,section,active,compact,onNavigate}){
  const selected=resolveOutlineSection(chapter.outline,section);
  const follow=event=>{
    if(event.currentTarget.hash===location.hash&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey&&!event.altKey&&event.button===0){
      event.preventDefault();
      if(selected)document.querySelector(`[data-section-anchor="${selected}"]`)?.scrollIntoView({block:'start'});
      else window.scrollTo({top:0,behavior:'instant'});
      document.getElementById('main-content')?.focus({preventScroll:true});
    }
    onNavigate();
  };
  return <div className={`chapter-outline-links ${compact?'is-compact':''}`}>
    {chapter.outline.map(item=><a key={item.id} href={outlineHref(chapter.id,item.id)} aria-label={`${item.number?item.number+' ':''}${item.label.en}`} aria-current={active&&selected===item.id?'page':undefined} title={item.label.en} onClick={follow}>
        {item.number?<small>{item.number}</small>:<BookOpen size={15}/>}{!compact&&<span>{item.label.en}</span>}
      </a>)}
  </div>;
}
