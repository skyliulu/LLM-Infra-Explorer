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
    if len(set(special_tokens)) != len(special_tokens) or any(not s for s in special_tokens):
        raise ValueError('special tokens must be distinct non-empty strings')
    if vocab_size < 256 + len(special_tokens):
        raise ValueError('vocab_size must include 256 bytes and all special tokens')
    vocab = {i: bytes([i]) for i in range(256)}
    for special in special_tokens:
        vocab[len(vocab)] = special.encode('utf-8')
    text = Path(input_path).read_text(encoding='utf-8')
    words = Counter()
    for special, part in _segments(text, special_tokens):
        if not special:
            for piece in PATTERN.findall(part):
                words[tuple(bytes([b]) for b in piece.encode('utf-8'))] += 1
    merges = []
    while len(vocab) < vocab_size:
        counts = Counter()
        for symbols, frequency in words.items():
            for pair in zip(symbols, symbols[1:]):
                counts[pair] += frequency
        if not counts:
            break
        # 最高频优先；并列时选 bytes 元组字典序最小的 pair，保证可复现。
        pair = min(counts, key=lambda p: (-counts[p], p))
        merges.append(pair)
        vocab[len(vocab)] = pair[0] + pair[1]
        updated = Counter()
        for symbols, frequency in words.items():
            updated[tuple(_merge_pair(symbols, pair))] += frequency
        words = updated
    return vocab, merges


class BPETokenizer:
    def __init__(self, vocab, merges, special_tokens=None):
        self.vocab = dict(vocab)
        self.byte_to_id = {piece: i for i, piece in vocab.items()}
        self.ranks = {pair: rank for rank, pair in enumerate(merges)}
        self.special_tokens = list(special_tokens or [])
        for special in self.special_tokens:
            if not special or special.encode('utf-8') not in self.byte_to_id:
                raise ValueError('special token must exist in vocabulary')

    def encode(self, text):
        ids = []
        for special, part in _segments(text, self.special_tokens):
            if special:
                ids.append(self.byte_to_id[part.encode('utf-8')])
                continue
            for piece in PATTERN.findall(part):
                symbols = [bytes([b]) for b in piece.encode('utf-8')]
                while len(symbols) > 1:
                    candidates = [p for p in zip(symbols, symbols[1:]) if p in self.ranks]
                    if not candidates:
                        break
                    # 编码遵守训练时的 merge rank，不是贪心找最长的词表片段。
                    pair = min(candidates, key=self.ranks.get)
                    symbols = _merge_pair(symbols, pair)
                ids.extend(self.byte_to_id[b] for b in symbols)
        return ids

    def encode_iterable(self, iterable):
        # yield 逐段输出，不把整个输入流先读入内存；边界不跨段合并。
        for text in iterable:
            yield from self.encode(text)

    def decode(self, ids):
        try:
            data = b''.join(self.vocab[i] for i in ids)
        except KeyError as error:
            raise ValueError('unknown token id: ' + str(error.args[0])) from error
        # 先拼接完整 bytes，再解码 UTF-8；单个 token 可能只含一个汉字的部分字节。
        return data.decode('utf-8', errors='replace')
