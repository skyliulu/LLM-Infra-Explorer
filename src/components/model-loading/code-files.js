export const CODE_FILES = [
  {
    "id": "hf-config",
    "repo": "HF",
    "path": "config.json",
    "base": null,
    "note": "codeConfigNote",
    "lines": [
      "{",
      "  \"model_type\": \"kimi_k3\",",
      "  \"architectures\": [\"KimiK3ForConditionalGeneration\"],",
      "  \"auto_map\": {",
      "    \"AutoConfig\": \"configuration_kimi_k3.KimiK3Config\",",
      "    \"AutoModel\": \"modeling_kimi_k3.KimiK3ForConditionalGeneration\"",
      "  },",
      "  \"dtype\": \"bfloat16\",",
      "  \"text_config\": {",
      "    \"num_hidden_layers\": 93, \"hidden_size\": 7168,",
      "    \"quantization_config\": { \"quant_method\": \"compressed-tensors\" }",
      "  }",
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
    "url": "https://huggingface.co/moonshotai/Kimi-K3/blob/0352df43ab9ad7b90c37b473adbcdda2d4a7a66b/config.json"
  },
  {
    "id": "hf-tokenizer-config",
    "repo": "HF",
    "path": "tokenizer_config.json",
    "base": null,
    "note": "codeTokenizerConfigNote",
    "lines": [
      "{",
      "  \"tokenizer_class\": \"TikTokenTokenizer\",",
      "  \"auto_map\": {",
      "    \"AutoTokenizer\": [",
      "      \"tokenization_kimi.TikTokenTokenizer\",",
      "      null",
      "    ]",
      "  }",
      "}"
    ],
    "edges": [
      {
        "line": 5,
        "kind": "customCode",
        "to": "hf-tokenizer"
      }
    ],
    "url": "https://huggingface.co/moonshotai/Kimi-K3/blob/0352df43ab9ad7b90c37b473adbcdda2d4a7a66b/tokenizer_config.json"
  },
  {
    "id": "hf-model",
    "repo": "HF",
    "path": "modeling_kimi_k3.py",
    "base": "KimiK3PreTrainedModel (transformers.PreTrainedModel)",
    "note": "codeReferenceNote",
    "lines": [
      "class KimiK3ForConditionalGeneration(KimiK3PreTrainedModel):",
      "    def __init__(self, config):",
      "        ...",
      "        self.language_model = KimiLinearForCausalLM(config.text_config)",
      "        ..."
    ],
    "edges": [
      {
        "line": 1,
        "kind": "differentClass",
        "to": "native"
      }
    ],
    "url": "https://huggingface.co/moonshotai/Kimi-K3/blob/0352df43ab9ad7b90c37b473adbcdda2d4a7a66b/modeling_kimi_k3.py"
  },
  {
    "id": "hf-tokenizer",
    "repo": "HF",
    "path": "tokenization_kimi.py",
    "base": "transformers.PreTrainedTokenizer",
    "note": "codeTokenizerNote",
    "lines": [
      "from transformers import PreTrainedTokenizer",
      "from .encoding_k3 import build_chat_segments",
      "class TikTokenTokenizer(PreTrainedTokenizer):",
      "    def apply_chat_template(self, conversation, ...):",
      "        ...",
      "        segments = build_chat_segments(...)",
      "        ..."
    ],
    "edges": [
      {
        "line": 2,
        "kind": "imports",
        "to": "hf-encoding"
      },
      {
        "line": 4,
        "kind": "calledBy",
        "to": "serving"
      }
    ],
    "url": "https://huggingface.co/moonshotai/Kimi-K3/blob/0352df43ab9ad7b90c37b473adbcdda2d4a7a66b/tokenization_kimi.py"
  },
  {
    "id": "hf-encoding",
    "repo": "HF",
    "path": "encoding_k3.py",
    "base": null,
    "note": "codeEncodingNote",
    "lines": [
      "def build_chat_segments(messages, ...):",
      "    ...",
      "    # XTML / EncodeSegment",
      "    ..."
    ],
    "edges": [
      {
        "line": 1,
        "kind": "calledBy",
        "to": "hf-tokenizer"
      }
    ],
    "url": "https://huggingface.co/moonshotai/Kimi-K3/blob/0352df43ab9ad7b90c37b473adbcdda2d4a7a66b/encoding_k3.py"
  },
  {
    "id": "sgl-config",
    "repo": "SGLang",
    "path": "configs/kimi_k3.py",
    "base": "transformers.PretrainedConfig",
    "note": "bridgeconfigNote",
    "lines": [
      "class KimiK3Config(PretrainedConfig):",
      "    model_type = \"kimi_k3\"",
      "    def __init__(self, text_config=None, vision_config=None, **kwargs):",
      "        ...",
      "        self.text_config = KimiLinearConfig(**text_config)",
      "        self.vision_config = KimiK3VisionConfig(**vision_config)"
    ],
    "edges": [
      {
        "line": 1,
        "kind": "calledBy",
        "to": "cfg-parser"
      },
      {
        "line": 2,
        "kind": "registered",
        "to": "cfg-registry"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/configs/kimi_k3.py"
  },
  {
    "id": "registry",
    "repo": "SGLang",
    "path": "models/registry.py",
    "base": null,
    "note": "codeRegistryNote",
    "lines": [
      "# Read EntryClass from native model modules",
      "for entry in model_module.EntryClass:",
      "    model_arch_name = entry.__name__",
      "    model_registry[model_arch_name] = entry",
      "",
      "# Resolve the checkpoint architecture name",
      "model_class = ModelRegistry.resolve_model_cls(architectures)"
    ],
    "edges": [
      {
        "line": 2,
        "kind": "imports",
        "to": "native"
      },
      {
        "line": 7,
        "kind": "calledBy",
        "to": "loader"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/models/registry.py"
  },
  {
    "id": "loader",
    "repo": "SGLang",
    "path": "model_loader/loader.py",
    "base": null,
    "note": "codeLoaderNote",
    "lines": [
      "def _initialize_model(model_config, load_config, quant_config=None):",
      "    model_class, _ = get_model_architecture(model_config)",
      "    model = model_class(",
      "        config=model_config.hf_config,",
      "        quant_config=quant_config,",
      "    )",
      "    return model",
      "",
      "# Weight-loading phase",
      "model.load_weights(weights_iterator)"
    ],
    "edges": [
      {
        "line": 3,
        "kind": "constructs",
        "to": "native"
      },
      {
        "line": 10,
        "kind": "calls",
        "to": "native"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/model_loader/loader.py"
  },
  {
    "id": "native",
    "repo": "SGLang",
    "path": "models/kimi_k3.py",
    "base": "torch.nn.Module",
    "note": "codeNativeNote",
    "lines": [
      "class KimiK3ForConditionalGeneration(nn.Module):",
      "    def __init__(self, config, quant_config=None, ...):",
      "        ...",
      "        self.vision_tower = KimiK3VisionTower(config.vision_config)",
      "        self.language_model = KimiK3LinearForCausalLM(config.text_config, ...)",
      "        ...",
      "    def load_weights(self, weights):",
      "        ...",
      "        self.language_model.load_weights(stream_language_weights())",
      "",
      "EntryClass = [KimiK3ForConditionalGeneration, ...]"
    ],
    "edges": [
      {
        "line": 5,
        "kind": "contains",
        "to": "native-layers"
      },
      {
        "line": 9,
        "kind": "calls",
        "to": "native-layers"
      },
      {
        "line": 11,
        "kind": "registered",
        "to": "registry"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/models/kimi_k3.py"
  },
  {
    "id": "native-layers",
    "repo": "SGLang",
    "path": "models/kimi_k3.py · Decoder / Attention",
    "base": "nn.Module / DeepseekV2AttentionMLA",
    "note": "codeCompositionNote",
    "lines": [
      "class KimiK3DecoderLayer(nn.Module):",
      "    ...",
      "    # Select and construct one contained attention module",
      "    self.self_attn = KimiK3DeltaAttention(...)  # KDA",
      "    # or KimiK3MLAAttention(...)               # MLA",
      "",
      "class KimiK3MLAAttention(DeepseekV2AttentionMLA):",
      "    ..."
    ],
    "edges": [
      {
        "line": 7,
        "kind": "inherits",
        "to": "mla-base"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/models/kimi_k3.py#L3212"
  },
  {
    "id": "mla-base",
    "repo": "SGLang",
    "path": "models/deepseek_v2.py",
    "base": "torch.nn.Module + forward mixins",
    "note": "codeBaseNote",
    "lines": [
      "class DeepseekV2AttentionMLA(nn.Module, ...):",
      "    ...",
      "    # Shared MLA implementation and forward mixins",
      "    ..."
    ],
    "edges": [
      {
        "line": 1,
        "kind": "subclass",
        "to": "native-layers"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/models/deepseek_v2.py"
  },
  {
    "id": "serving",
    "repo": "SGLang",
    "path": "entrypoints/openai/serving_kimi_k3.py",
    "base": null,
    "note": "codeServingNote",
    "lines": [
      "# A request arrives after startup",
      "prompt_ids = self._tokenizer.apply_chat_template(...)",
      "...",
      "# Token IDs later feed the native model"
    ],
    "edges": [
      {
        "line": 2,
        "kind": "calls",
        "to": "hf-tokenizer"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/entrypoints/openai/serving_kimi_k3.py"
  },
  {
    "id": "cfg-registry",
    "repo": "SGLang",
    "path": "hf_transformers/common.py",
    "base": null,
    "note": "codeConfigRegistryNote",
    "lines": [
      "_CONFIG_REGISTRY = {",
      "    cls.model_type: cls",
      "    for cls in [ ..., KimiK3Config, ... ]",
      "}"
    ],
    "edges": [
      {
        "line": 3,
        "kind": "registered",
        "to": "sgl-config"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/hf_transformers/common.py#L128"
  },
  {
    "id": "cfg-parser",
    "repo": "SGLang",
    "path": "hf_transformers/config.py",
    "base": null,
    "note": "codeConfigParserNote",
    "lines": [
      "config = AutoConfig.from_pretrained(model, ...)",
      "...",
      "if config.model_type in _CONFIG_REGISTRY:",
      "    config = _CONFIG_REGISTRY[config.model_type].from_pretrained(...)"
    ],
    "edges": [
      {
        "line": 3,
        "kind": "imports",
        "to": "cfg-registry"
      },
      {
        "line": 4,
        "kind": "constructs",
        "to": "sgl-config"
      }
    ],
    "url": "https://github.com/sgl-project/sglang/blob/49c9d75462ff8b7192c20f117bbd861d4dffd3ad/python/sglang/srt/hf_transformers/config.py#L314"
  }
];
