import {hf,source} from './model.js';
export const CODE_FILES=[
  {
    "id": "hf-config",
    "repo": "HF",
    "path": "config.json",
    "base": null,
    "note": "codeConfigNote",
    "lines": [
      "{",
      "  \"model_type\": \"bailing_hybrid\",",
      "  \"architectures\": [\"BailingMoeV3ForCausalLM\"],",
      "  \"auto_map\": {",
      "    \"AutoConfig\": \"configuration_bailing_moe_v3.BailingMoeV3Config\",",
      "    \"AutoModelForCausalLM\": \"modeling_bailing_moe_v3.BailingMoeV3ForCausalLM\"",
      "  },",
      "  \"num_hidden_layers\": 42, \"hidden_size\": 2560,",
      "  \"layer_group_size\": 6, \"torch_dtype\": \"bfloat16\"",
      "}"
    ],
    "edges": [
      {
        "line": 2,
        "kind": "registered",
        "to": "cfg-parser"
      },
      {
        "line": 3,
        "kind": "registered",
        "to": "registry"
      },
      {
        "line": 6,
        "kind": "reference",
        "to": "hf-model"
      }
    ],
    "hf": "config.json"
  },
  {
    "id": "hf-model",
    "repo": "HF",
    "path": "modeling_bailing_moe_v3.py",
    "base": "BailingMoeV3PreTrainedModel → PreTrainedModel; GenerationMixin",
    "note": "codeReferenceNote",
    "lines": [
      "class BailingMoeV3ForCausalLM(...):",
      "    ...",
      "    # Hugging Face reference implementation"
    ],
    "edges": [
      {
        "line": 1,
        "kind": "differentClass",
        "to": "native"
      }
    ],
    "hf": "modeling_bailing_moe_v3.py"
  },
  {
    "id": "hf-tokenizer",
    "repo": "HF",
    "path": "tokenizer_config.json / chat_template.jinja",
    "base": null,
    "note": "codeTokenizerNote",
    "lines": [
      "\"tokenizer_class\": \"PreTrainedTokenizerFast\"",
      "",
      "# Separate file: chat_template.jinja",
      "# AutoTokenizer applies it during request processing."
    ],
    "edges": [],
    "hf": "tokenizer_config.json"
  },
  {
    "id": "sgl-config",
    "repo": "SGLang",
    "path": "configs/bailing_hybrid.py",
    "base": "transformers.PretrainedConfig",
    "note": "bridgeconfigNote",
    "lines": [
      "class BailingHybridConfig(PretrainedConfig):",
      "    model_type = \"bailing_hybrid\"",
      "    ...",
      "    @property",
      "    def full_attention_layer_ids(self):",
      "        ...",
      "    @property",
      "    def mamba2_cache_params(self):",
      "        return KimiLinearCacheParams(...)"
    ],
    "edges": [
      {
        "line": 1,
        "kind": "calledBy",
        "to": "cfg-parser"
      }
    ],
    "src": "configs/bailing_hybrid.py",
    "line": 45
  },
  {
    "id": "cfg-parser",
    "repo": "SGLang",
    "path": "hf_transformers/config.py / common.py",
    "base": null,
    "note": "codeConfigParserNote",
    "lines": [
      "config = AutoConfig.from_pretrained(model, ...)",
      "...",
      "if config.model_type in _CONFIG_REGISTRY:",
      "    config = _CONFIG_REGISTRY[config.model_type].from_pretrained(...)",
      "",
      "# _CONFIG_REGISTRY includes BailingHybridConfig"
    ],
    "edges": [
      {
        "line": 4,
        "kind": "constructs",
        "to": "sgl-config"
      }
    ],
    "src": "hf_transformers/config.py",
    "line": 314
  },
  {
    "id": "registry",
    "repo": "SGLang",
    "path": "models/registry.py",
    "base": null,
    "note": "codeRegistryNote",
    "lines": [
      "# Resolve the native class registered by module EntryClass",
      "model_class = ModelRegistry.resolve_model_cls(architectures)"
    ],
    "edges": [
      {
        "line": 1,
        "kind": "registered",
        "to": "native"
      },
      {
        "line": 2,
        "kind": "calledBy",
        "to": "loader"
      }
    ],
    "src": "models/registry.py",
    "line": 121
  },
  {
    "id": "loader",
    "repo": "SGLang",
    "path": "model_loader/loader.py",
    "base": null,
    "note": "codeLoaderNote",
    "lines": [
      "model_class, _ = get_model_architecture(model_config)",
      "model = model_class(config=model_config.hf_config, ...)",
      "...",
      "model.load_weights(weights_iterator)"
    ],
    "edges": [
      {
        "line": 2,
        "kind": "constructs",
        "to": "native"
      },
      {
        "line": 4,
        "kind": "calls",
        "to": "native"
      }
    ],
    "src": "model_loader/loader.py",
    "line": 311
  },
  {
    "id": "native",
    "repo": "SGLang",
    "path": "models/bailing_moe_v3.py",
    "base": "torch.nn.Module",
    "note": "codeNativeNote",
    "lines": [
      "class BailingMoeV3ForCausalLM(nn.Module):",
      "    ...",
      "    self.model = BailingMoELinearModel(...)",
      "    self.lm_head = ParallelLMHead(...)",
      "    ...",
      "    def load_weights(self, weights, is_nextn=False):",
      "        # map names to local or fused parameters",
      "        ..."
    ],
    "edges": [
      {
        "line": 3,
        "kind": "contains",
        "to": "native-layers"
      },
      {
        "line": 6,
        "kind": "calledBy",
        "to": "loader"
      }
    ],
    "src": "models/bailing_moe_v3.py",
    "line": 1358
  },
  {
    "id": "native-layers",
    "repo": "SGLang",
    "path": "models/bailing_moe_v3.py · Decoder / Attention",
    "base": "nn.Module / KimiDeltaAttention / DeepseekV2AttentionMLA",
    "note": "codeCompositionNote",
    "lines": [
      "class BailingMoELinearDecoderLayer(nn.Module):",
      "    ...",
      "    self.attention = BailingKDA(...)  # KDA layer",
      "    # or DsV3MLA(...)                 # MLA layer",
      "",
      "class BailingKDA(KimiDeltaAttention):",
      "    ..."
    ],
    "edges": [
      {
        "line": 6,
        "kind": "inherits",
        "to": "kda-base"
      }
    ],
    "src": "models/bailing_moe_v3.py",
    "line": 1000
  },
  {
    "id": "kda-base",
    "repo": "SGLang",
    "path": "models/kimi_linear.py",
    "base": "torch.nn.Module",
    "note": "codeBaseNote",
    "lines": [
      "class KimiDeltaAttention(nn.Module):",
      "    ...",
      "    # shared KDA projections and runtime dispatch",
      "    self.fused_qkvbfg_proj = MergedColumnParallelLinear(...)"
    ],
    "edges": [
      {
        "line": 1,
        "kind": "subclass",
        "to": "native-layers"
      }
    ],
    "src": "models/kimi_linear.py",
    "line": 281
  }
].map(f=>({...f,url:f.hf?hf(f.hf):source(f.src,f.line)}));
