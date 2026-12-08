import {source} from './model.js';
export const STARTUP_LAST=11;
export const STARTUP_STAGES=['idle','args','spawn','distributed','weights','pools','backend','graphs','reports','http','warmup','up'];
export const STARTUP_SOURCES=[
 source('entrypoints/http_server.py',3313),source('entrypoints/engine.py',1178),source('entrypoints/engine.py',892),source('managers/scheduler.py',618),source('model_executor/model_runner.py',1452),source('model_executor/model_runner.py',1097),source('model_executor/model_runner.py',1242),source('model_executor/model_runner.py',1336),source('entrypoints/engine.py',2032),source('entrypoints/http_server.py',3076),source('entrypoints/http_server.py',2683),source('entrypoints/http_server.py',2612)
];
export function deriveStartup(raw=0,graphs=true,delayReply=false){
 const requested=Math.max(0,Math.min(STARTUP_LAST,Math.trunc(Number(raw)||0)));
 const step=delayReply?Math.min(requested,8):requested;
 const ranks=Array.from({length:16},(_,rank)=>({rank,node:Math.floor(rank/8),gpu:rank%8,spawned:step>=2,distributed:step>=3,weights:step>=4,pools:step>=5,backend:step>=6,execution:step>=7,graphCaptured:step>=7&&graphs,reported:step>=8&&!(delayReply&&rank===3)}));
 return {step,stage:STARTUP_STAGES[step],ranks,graphs,blocked:delayReply&&step===8,localReplies:ranks.filter(r=>r.node===0&&r.reported).length,remoteReplies:ranks.filter(r=>r.node===1&&r.reported).length,listener:step>=9,warmup:step>=10,up:step===11,done:step===11,source:STARTUP_SOURCES[step]};
}
