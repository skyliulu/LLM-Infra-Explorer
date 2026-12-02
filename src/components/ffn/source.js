export const SGLANG_SHA='7ae368efde14f0b2abe769a5fbb99b8154b2a9b7';
export const V3_SHA='9b4e9788e4a3a731f7567338ed15d3ec549ce03b';
export const V3_URL='https://github.com/deepseek-ai/DeepSeek-V3/blob/'+V3_SHA+'/inference/';
export const SOURCE={
 projection:{path:'models/deepseek_v2.py',start:504,label:'sourceProjection',note:'sourcePacked',code:['gate_up, _ = self.gate_up_proj(x)','x = self.act_fn(gate_up)','x, _ = self.down_proj(','    x,','    skip_all_reduce=should_allreduce_fusion or use_reduce_scatter,',')','return x']},
 activation:{path:'layers/activation.py',start:68,label:'sourceActivation',note:'sourceNative',code:['def forward_native(self, x: torch.Tensor) -> torch.Tensor:','    d = x.shape[-1] // 2','    return F.silu(x[..., :d]) * x[..., d:]']},
};
