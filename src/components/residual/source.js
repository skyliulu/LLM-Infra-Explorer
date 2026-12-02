export const SOURCE={
  "path": "inference/model.py",
  "pin": "9b4e9788e4a3a731f7567338ed15d3ec549ce03b",
  "url": "https://github.com/deepseek-ai/DeepSeek-V3/blob/9b4e9788e4a3a731f7567338ed15d3ec549ce03b/inference/model.py#L733",
  "lines": [
    [
      733,
      "        x = x + self.attn(self.attn_norm(x), start_pos, freqs_cis, mask)"
    ],
    [
      734,
      "        x = x + self.ffn(self.ffn_norm(x))"
    ],
    [
      735,
      "        return x"
    ]
  ]
};
