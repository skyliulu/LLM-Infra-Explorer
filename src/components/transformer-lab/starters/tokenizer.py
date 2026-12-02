"""A01: BPE learns frequent byte pairs, not a neural network.
每个 UTF-8 字节都有基本 id，所以中文和 emoji 也不会因为没见过而无法表示。
"""
from collections import Counter
from pathlib import Path
import regex

# Unicode letter/number categories require regex, not Python's built-in re.
PATTERN = regex.compile(r"'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+")


def _segments(text, special_tokens):
    """Provided scanner: longest special-token match wins; ordinary spans stay separate."""
    specials = sorted(special_tokens, key=lambda s: -len(s))
    if any(not s for s in specials):
        raise ValueError('special tokens must be non-empty')
    start = cursor = 0
    while cursor < len(text):
        matched = next((s for s in specials if text.startswith(s, cursor)), None)
        if matched is None:
            cursor += 1
            continue
        if start < cursor:
            yield False, text[start:cursor]
        yield True, matched
        cursor += len(matched)
        start = cursor
    if start < len(text):
        yield False, text[start:]


def _merge_pair(symbols, pair):
    """Merge non-overlapping occurrences. In aaa, merging aa consumes the first two a's."""
    result, i = [], 0
    while i < len(symbols):
        if i + 1 < len(symbols) and (symbols[i], symbols[i+1]) == pair:
            result.append(symbols[i] + symbols[i+1])
            i += 2
        else:
            result.append(symbols[i])
            i += 1
    return result


def train_bpe(input_path, vocab_size, special_tokens):
    # TODO: implement train_bpe using the lesson contract.
    raise NotImplementedError("Complete train_bpe")


class BPETokenizer:
    def __init__(self, vocab, merges, special_tokens=None):
        # TODO: implement BPETokenizer.__init__ using the lesson contract.
        raise NotImplementedError("Complete BPETokenizer.__init__")

    def encode(self, text):
        # TODO: implement BPETokenizer.encode using the lesson contract.
        raise NotImplementedError("Complete BPETokenizer.encode")

    def encode_iterable(self, iterable):
        # yield 逐段输出，不把整个输入流先读入内存；边界不跨段合并。
        # TODO: implement BPETokenizer.encode_iterable using the lesson contract.
        raise NotImplementedError("Complete BPETokenizer.encode_iterable")

    def decode(self, ids):
        # TODO: implement BPETokenizer.decode using the lesson contract.
        raise NotImplementedError("Complete BPETokenizer.decode")
