// Normalize historical chapter and section links to the topic's current owner.
// Legacy configuration identities remain valid for previously shared links.
export const canonicalChapterId = id => id;
export function normalizeChapterHash(hash) {
  const [id,query='']=hash.replace(/^#/,'').split('?');
  const params=new URLSearchParams(query),section=params.get('section');
  if(id==='sglangwalkthrough'){if(section)params.set('section',section==='sw-coding'?'lab-workspace':'lab-course');return '#transformerlab'+(params.size?'?'+params:'');}
  if(id==='rmsnorm'||id==='residual'){params.set('section','modelarch-'+id);return `#modelarch?${params}`;}
  if(id==='attention'&&(section?.startsWith('rope-')||section==='attention-rope-calculation')){
    params.set('section',section==='attention-rope-calculation'?'rope-calculation':section);
    const setup=params.get('setup');
    if(setup){try{const data=JSON.parse(setup),old=data.values?.['Attention.config'];if(old&&!data.values['RoPE.projectionConfig'])data.values['RoPE.projectionConfig']={input:old.input,query:old.query,shift:old.shift};params.set('setup',JSON.stringify(data));}catch{}}
    return `#rope?${params}`;
  }
  return hash;
}
