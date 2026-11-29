// Chapter identity is stable; historical embedded RoPE anchors now open its own chapter.
export const canonicalChapterId = id => id;
export function normalizeChapterHash(hash) {
  const [id,query='']=hash.replace(/^#/,'').split('?');
  const params=new URLSearchParams(query),section=params.get('section');
  if(id==='attention'&&(section?.startsWith('rope-')||section==='attention-rope-calculation')){
    params.set('section',section==='attention-rope-calculation'?'rope-calculation':section);
    const setup=params.get('setup');
    if(setup){try{const data=JSON.parse(setup),old=data.values?.['Attention.config'];if(old&&!data.values['RoPE.projectionConfig'])data.values['RoPE.projectionConfig']={input:old.input,query:old.query,shift:old.shift};params.set('setup',JSON.stringify(data));}catch{}}
    return `#rope?${params}`;
  }
  return hash;
}
