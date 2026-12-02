export const SGLANG_SHA='7ae368efde14f0b2abe769a5fbb99b8154b2a9b7';
export const DEEPSEEK_SHA='9b4e9788e4a3a731f7567338ed15d3ec549ce03b';
export const SOURCES={
 native:{path:'python/sglang/srt/layers/layernorm.py',url:'https://github.com/sgl-project/sglang/blob/'+SGLANG_SHA+'/python/sglang/srt/layers/layernorm.py#L212',lines:[
  [212,'variance = x_var.pow(2).mean(dim=-1, keepdim=True)'],
  [213,'x = x * torch.rsqrt(variance + self.variance_epsilon)'],
  [218,'x = (x * self.weight).to(orig_dtype)'],
 ]},
 wrapper:{path:'inference/model.py',url:'https://github.com/deepseek-ai/DeepSeek-V3/blob/'+DEEPSEEK_SHA+'/inference/model.py#L294',lines:[
  [294,'return F.rms_norm(x, (self.dim,), self.weight, self.eps)'],
 ]},
};
