import assert from 'node:assert/strict';
import {SHARE_SCHEMA, sanitizeSettings, createShareHash, readSharedSettings} from '../src/lib/experiment-sharing.js';
import {ATTENTION_DEFAULTS} from '../src/components/attention/model.js';
import {ROPE_DEFAULTS} from '../src/components/rope/model.js';
import {TYPES_DEFAULTS} from '../src/components/rope/types-model.js';
import {LESSON_DEFAULTS} from '../src/components/deepinfer/lesson-model.js';
const lessonSettings={'DeepInfer.routeRequest':'short','DeepInfer.lesson':{...LESSON_DEFAULTS,history:0,batch:1,ep:2,split:false}};
assert.deepEqual(readSharedSettings('deepinfer',createShareHash('deepinfer',lessonSettings)),lessonSettings);
assert.deepEqual(sanitizeSettings('deepinfer',{'DeepInfer.lesson':{...LESSON_DEFAULTS,history:9}}),{});
assert.deepEqual(sanitizeSettings('deepinfer',{'DeepInfer.lesson':{...LESSON_DEFAULTS,step:3}}),{});
const examples={
 ling3adaptation:{'LingAdapt.config':{tp:8,layer:5,mode:'decode'},'LingAdapt.precision':'mxfp4','LingAdapt.dispatch':{gpu:'h20',prefill:'triton',batch:8},'LingAdapt.moe':{ep:4,backend:'deepep',duplicateShared:false}},
 modelloading:{'ModelLoading.startupGraphs':false,'ModelLoading.poolConfig':{tp:8,pageSize:1,tokenCapacity:8}},
 transformerlab:{'TransformerLab.lesson':'attention'},
 modelarch:{'ModelArchitecture.layer':60},
 residual:{'Residual.config':{preset:'contrast',a:.25,f:.75,skip:false,slope:-1,depth:12}},
 sglangwalkthrough:{'SGLangWalkthrough.config':{prompt:'bda'}},
 rmsnorm:{'RMSNorm.config':{preset:'outlier',scale:2.5,gamma:'unit'}},
 ffn:{'FFN.config':{layer:60,input:'contrast',delta:-1.25}},
 rope:{'RoPE.config':{...ROPE_DEFAULTS,angle:90,distance:6283},'RoPE.projectionConfig':{input:'contrast',query:2,shift:7},'RoPE.typesConfig':{...TYPES_DEFAULTS,type:'longrope',factor:8,pair:7}},
 attention:{'Attention.config':{...ATTENTION_DEFAULTS,query:1,causal:false,shift:12},'Attention.mlaConfig':{tokens:6,query:-.8,rope:false},'Attention.kdaConfig':{alpha0:.2,alpha1:.85,beta:.5,readKey:0},'RoPE.config':{...ROPE_DEFAULTS,angle:90,gap:6,distance:6283}},
 llm:{'LLMInference.modelType':'dense','LLMInference.topK':2},
 parallel:{'ParallelStrategies.degrees':{dp:2,tp:2,pp:1,cp:1,ep:1,etp:1},'ParallelStrategies.mappingModel':'dcpReuse','ParallelStrategies.attentionMode':'dpAttention'},
 flash:{'FlashAttention.config':{modelType:'flash',version:'v4',direction:'forward',causal:true,sequenceLength:8192,headDim:128,dtype:'bf16'}},
 flashdecode:{'FlashDecode.algorithm':'optimized','FlashDecode.splitSetting':'4'},
 dpattention:{'DpAttention.modelType':'dp','DpAttention.moeTopology':'ep'},
 linearattn:{'LinearAttention.detailMode':'exact','LinearAttention.contextLength':16384,'LinearAttention.modern':{chunkSize:128,alpha:.9,beta:1,ratio:'hybrid_7_1',batchSize:32}},
 sparseattn:{'SparseAttention.input':{mode:'hca',tokens:64,query:1,topK:2,window:8,csaRatio:4,hcaRatio:8,inspect:2,channel:0,budgetKiB:64}},
 cachearch:{'CacheArchitecture.tokens':1000000,'CacheArchitecture.phase':'decode','CacheArchitecture.layer':39},
 quantization:{'Quantization.config':{mode:'fp4',batch:8,context:8192,kv:'fp4',prefill:true},'quantization/SGLangWorkbench.preset':'saved-static','Quantization.algorithm':'quarot'},
 speculative:{'SpeculativeDecoding.config':{algorithm:'dspark',depth:3,width:2,budget:8,blockSize:8},'SpeculativeDecoding.load':10},
 engram:{'Engram.systemMode':'training','Engram.samplePreset':'collision','Engram.sampleQuery':'orthogonal'},
 radixcache:{'RadixCache.story':{prefetch:'timeout',write:'write_back',fault:'host_pressure'},'RadixCache.hybrid':{mode:'extra',sched:'lpm'},'RadixCache.layoutPool':'mla','RadixCache.layout':{layout:'page_first_direct',operation:'page',layer:2,backend:'direct',storage:'direct_file',registered:true,copyTime:4,computeTime:6}},
 mooncake:{'Mooncake.mode':'instance','Mooncake.poolPages':48,'Mooncake.cost':{medium:'ssd',hitTokens:4096,prefillRate:12000}},
 deepinfer:lessonSettings,
 gpucudagraph:{'GpuCudaGraph.config':{regsPerThread:128,smemKB:96,blockSize:256,divergent:true,memView:'tiling',stride:32,tiled:true,launchMode:'piecewise_graph',batchSize:8,fusionMode:'fused',gpu:'b200',dtype:'fp4',archGen:'blackwell'}},
 commcollective:{'CollectiveComm.config':{op:'alltoall',routingSkew:'hot',algo:'nvls',algoP:64,algoMsgMB:1,interconnect:'nvl72',msgMB:64,rdmaMode:'gpudirect_rdma',overlapMode:'ibgda_overlap',diagId:'ep_skew_tail'}},
 scheduler:{'ServingScheduler.config':{batchMode:'continuous',tokenBudget:1024,promptLen:8192,activeDecodes:32,policy:'lpm',kvUtilPct:82,maxNumSeqs:128,opsId:'ttft_avalanche'}},
 pdrouter:{'PdRouter.config':{pdMode:'disaggregated',link:'rdma',chunkSize:1024,kvPipe:'layerwise_pipelined',kvLayout:'asymmetric',routerPolicy:'cache_aware',isl:8192,osl:256,cacheHitPct:40,pNodes:10,failId:'kv_collapse'}},
 pagedkv:{'PagedAttention.config':{allocMode:'paged',blockSize:16,tokenIdx:37,preemptMode:'recompute',victimLen:1024,pcieId:'pcie4',vattnMode:'pagedattention',modelId:'llama70b',kvDtype:'bf16',ctxLen:8192,concurrency:16,keyChange:'same'}},
 structuredoutput:{'StructuredOutput.config':{maskEngine:'xgrammar',vocabSize:128256,jumpMode:'jump_forward',overlapMode:'async_overlap',pitfallId:'bpe_healing'}},
 vlmvision:{'VlmVision.config':{resId:'r1080',tiling:'navit_native',merge4x:true,projector:'pixel_shuffle_4x',ropeMode:'mrope_3d',durationSec:60,fps:1,poolMode:'spatial_4x',diagId:'ocr_oom'}},
 epdserving:{'EpdServing.config':{epdMode:'epd_split',preprocMode:'async_nvjpeg',cacheMode:'emb_cache',workload:'mixed_vlm',eNodes:3,pNodes:6,opsId:'cpu_decode_wall'}},
 diffusiondit:{'DiffusionDit.config':{presetId:'vid720p',patchSize:2,steps:50,cfgEnabled:true,parallelMode:'usp',gpuCount:8,interconnect:'nvlink',cacheStrategy:'teacache',cacheThreshold:0.15,vaeResId:'v1080p',vaeTiling:'spatiotemporal',gpuVramGB:80,quantId:'fp8'}},
};
assert.deepEqual(Object.keys(examples).sort(),Object.keys(SHARE_SCHEMA).sort());
for(const [chapter,values] of Object.entries(examples)){
 assert.deepEqual(sanitizeSettings(chapter,values),values,chapter);
 const hash=createShareHash(chapter,values,'stable-section');
 assert.deepEqual(readSharedSettings(chapter,hash),values);
 assert.equal(new URLSearchParams(hash.split('?')[1]).get('section'),'stable-section');
 assert.deepEqual(sanitizeSettings(chapter,{unknown:true}),{});
 assert.equal(readSharedSettings(chapter,`#${chapter}?setup=garbage`),null);
 assert.equal(readSharedSettings(chapter,`#${chapter}?setup=${'x'.repeat(12001)}`),null);
}
assert.deepEqual(sanitizeSettings('quantization',{'Quantization.config':{mode:'invalid'}}),{});
assert.deepEqual(sanitizeSettings('cachearch',{'CacheArchitecture.layer':40,'CacheArchitecture.tokens':Infinity}),{});
assert.deepEqual(sanitizeSettings('parallel',{'ParallelStrategies.degrees':{dp:4,tp:4,pp:4,cp:4,ep:4,etp:4}}),{});
assert.deepEqual(readSharedSettings('llm','#llm?setup='+encodeURIComponent('{"v":1,"values":{"__proto__":{"polluted":true}}}')),{});
assert.equal({}.polluted,undefined);
assert.deepEqual(sanitizeSettings('deepinfer',{'DeepInfer.scenario':'unknown','DeepInfer.prefillBudget':6,'DeepInfer.overlap':'true','DeepInfer.step':3,'DeepInfer.playing':true}),{});
console.log('Sharing schemas round-trip, including legacy RMSNorm/residual configurations; malformed, oversized, unknown and out-of-range settings rejected.');

assert.deepEqual(sanitizeSettings('radixcache',{'HiCache.scenario':'unknown','HiCache.prefetch':'forever','HiCache.write':true}),{});

assert.deepEqual(sanitizeSettings('deepinfer',{'DeepInfer.scenario':'mixed','DeepInfer.verificationBudget':9,'DeepInfer.kernelGpu':true,'DeepInfer.cacheFormat':'index'}),{},'Retired dependency experiments are ignored in older share links');

assert.deepEqual(sanitizeSettings('deepinfer',{'DeepInfer.performance':{hit:80},'DeepInfer.scenario':'mixed'}),{},'Old chapter settings are retired rather than mapped into unrelated lessons');

for (const bad of [{...ROPE_DEFAULTS,position:1.5},{...ROPE_DEFAULTS,distance:8193},{...ROPE_DEFAULTS,playing:true}]) assert.deepEqual(sanitizeSettings('rope',{'RoPE.config':bad}),{});

for(const bad of [{...TYPES_DEFAULTS,type:'unknown'},{...TYPES_DEFAULTS,gap:NaN},{...TYPES_DEFAULTS,factor:3},{...TYPES_DEFAULTS,playing:true}])assert.deepEqual(sanitizeSettings('rope',{'RoPE.typesConfig':bad}),{});

for(const bad of [{layer:61,input:'context',delta:0},{layer:0,input:'invalid',delta:0},{layer:3,input:'zero',delta:Infinity},{layer:0,input:'zero',delta:0,playing:true}])assert.deepEqual(sanitizeSettings('ffn',{'FFN.config':bad}),{});

assert.deepEqual(sanitizeSettings('modelarch',{'ModelArchitecture.layer':61}),{});
assert.deepEqual(sanitizeSettings('modelarch',{'ModelArchitecture.layer':2.5}),{});

assert.deepEqual(sanitizeSettings('rmsnorm',{'RMSNorm.config':{preset:'mixed',scale:0,gamma:'learned'}}),{});
assert.deepEqual(sanitizeSettings('rmsnorm',{'RMSNorm.config':{preset:'mixed',scale:1,gamma:'bad'}}),{});

assert.deepEqual(sanitizeSettings('residual',{'Residual.config':{preset:'base',a:1,f:1,skip:true,slope:0,depth:99}}),{});
assert.deepEqual(sanitizeSettings('sglangwalkthrough',{'SGLangWalkthrough.config':{prompt:'abc',playing:true}}),{});

assert.deepEqual(sanitizeSettings('attention',{'Attention.mlaConfig':{tokens:7,query:0,rope:true},'Attention.kdaConfig':{alpha0:.2,alpha1:.8,beta:1,readKey:2}}),{});
