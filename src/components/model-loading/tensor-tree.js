import catalog from './official-tensors.json' with {type:'json'};
const order=new Intl.Collator('en',{numeric:true});
export const OFFICIAL_CATALOG=catalog;
function branch(path,name){return {path,name,kind:'branch',children:new Map(),count:0};}
function insert(root,path,record){let cursor=root,prefix='';for(const part of path.split('.')){prefix=prefix?`${prefix}.${part}`:part;if(!cursor.children.has(part))cursor.children.set(part,branch(prefix,part));cursor=cursor.children.get(part);cursor.count++;}Object.assign(cursor,{kind:'tensor',record});}
export function buildTensorTree(){
 const root=branch('','Ling-3.0-flash');
 for(const row of catalog.tensors)insert(root,row.name,row);
 for(const group of catalog.experts){
  let cursor=root,prefix='';
  for(const name of group.prefix.split('.')){prefix=prefix?`${prefix}.${name}`:name;if(!cursor.children.has(name))cursor.children.set(name,branch(prefix,name));cursor=cursor.children.get(name);cursor.count+=group.count*group.leaves.length;}
  Object.assign(cursor,{kind:'experts',group});
 }
 return root;
}
export function tensorChildren(node){
 if(node.kind==='experts')return Array.from({length:node.group.count},(_,i)=>({path:`${node.path}.${i}`,name:String(i),kind:'expert',group:node.group,expert:i,count:node.group.leaves.length}));
 if(node.kind==='expert'){
  const root=branch(node.path,node.name);
  for(const leaf of node.group.leaves){const file=leaf.files.find(([start,end])=>node.expert>=start&&node.expert<end)[2];insert(root,`${node.path}.${leaf.suffix}`,{name:`${node.path}.${leaf.suffix}`,shape:leaf.shape,dtype:leaf.dtype,file});}
  let cursor=root;for(const part of node.path.split('.'))cursor=cursor.children.get(part);
  return [...cursor.children.values()].sort((a,b)=>order.compare(a.name,b.name));
 }
 return node.children?[...node.children.values()].sort((a,b)=>order.compare(a.name,b.name)):[];
}
export function visibleTensorRows(root,open){const rows=[];const walk=(node,depth)=>{rows.push({...node,depth});if(open.has(node.path))for(const child of tensorChildren(node))walk(child,depth+1);};for(const node of tensorChildren(root))walk(node,0);return rows;}
export function tensorCategory(node){const p=node.path;if(p.startsWith('mm_projector'))return 'projectorPurpose';if(p.startsWith('vision_tower'))return 'visionPurpose';if(/\.experts\./.test(p)||p.endsWith('.experts'))return 'expertPurpose';if(/shared_experts/.test(p))return 'sharedPurpose';if(/attention/.test(p))return 'attentionPurpose';if(/word_embeddings/.test(p))return 'embeddingPurpose';if(/lm_head/.test(p))return 'lmHeadPurpose';if(/\.mlp\./.test(p))return 'densePurpose';return 'languagePurpose';}
