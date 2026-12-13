// Stable section IDs keep existing deep links and shared experiment settings usable.
export const LING_ADAPTATION_WORK = [
  {id:'ling-architecture',number:'01',label:{en:'Config & startup',zh:'配置加载与模型启动'},code:'BailingHybridConfig · BailingKDA · DsV3MLA'},
  {id:'ling-pack',number:'02',label:{en:'Weight loading & TP',zh:'权重映射与 TP 分片'},code:'load_weights · weight_loader'},
  {id:'ling-execution',number:'03',label:{en:'Requests & hybrid state',zh:'请求与混合状态'},code:'ForwardBatch · HybridLinearAttnBackend'},
  {id:'ling-kv',number:'04',label:{en:'KV lifecycle',zh:'KV 生命周期'},code:'Radix · page / loc · MLA · KDA state'},
  {id:'ling-moe',number:'05',label:{en:'TP / EP output handoff',zh:'TP / EP 输出交接'},code:'BailingMoE · layer_boundary'},
  {id:'ling-kernels',number:'06',label:{en:'H20 kernels & dispatch',zh:'H20 kernel 与派发'},code:'TritonKDAKernel · packed decode'},
  {id:'ling-precision',number:'07',label:{en:'Quantized checkpoints',zh:'量化 checkpoint'},code:'QuantConfig · MoE method · scale'},
  {id:'ling-serving',number:'08',label:{en:'Serving interfaces',zh:'服务接口'},code:'ling3 parser · NEXTN · CUDA Graph'},
  {id:'ling-debug',number:'09',label:{en:'Validation & debugging',zh:'验证与排障'},code:'shape · state · output · readiness'},
];
export const LING_ADAPTATION_OUTLINE = [
  {id:'ling-overview',label:{en:'Adaptation map',zh:'适配工作全景图'}},
  ...LING_ADAPTATION_WORK,
  {id:'ling-sources',label:{en:'Sources & foundations',zh:'来源与基础章节'}},
];
export const outlineHref = (chapter,section='') => `#${chapter}${section?`?section=${encodeURIComponent(section)}`:''}`;
export const resolveOutlineSection = (outline,section) => outline?.some(item=>item.id===section)?section:(outline?.[0]?.id||'');
