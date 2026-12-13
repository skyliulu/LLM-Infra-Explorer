import {
  stageWork,
  guideSource,
  deriveConstruction,
  buildSteps,
  breakpointFor,
} from '../src/components/ling3-adaptation/startup-guide.js';
import { i18n as guideText } from '../src/components/ling3-adaptation/startup-content.js';
import oldSource from '../src/components/ling3-adaptation/source-excerpts.json' with { type: 'json' };
import { calls, notes, pairSource } from '../src/components/ling3-adaptation/source-notes.js';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  classGroups,
  classSites,
  groups,
  mapCopy,
  readingKey,
  tasks,
} from '../src/components/ling3-adaptation/adaptation-map.js';
import { LING_ADAPTATION_WORK } from '../src/lib/chapter-outlines.js';
import { milestones, deriveTrace, faults } from '../src/components/ling3-adaptation/config-trace-model.js';
import { i18n } from '../src/components/ling3-adaptation/config-trace-content.js';
import { LAYERS, SGL_REV, CONFIG } from '../src/components/ling3-adaptation/model.js';
import classBook from '../src/components/ling3-adaptation/class-excerpts.json' with { type: 'json' };
import book from '../src/components/ling3-adaptation/config-trace-source.json' with { type: 'json' };

const ids = LING_ADAPTATION_WORK.map((w) => w.id);
assert.deepEqual(
  groups.flatMap((g) => g[1]),
  ids,
);
assert.deepEqual(Object.keys(tasks), ids);
assert.equal(book.rev, SGL_REV);
assert.equal(book.version, '5.19.0');
const keys = (obj) => Object.keys(obj).sort();
assert.deepEqual(keys(i18n.zh), keys(i18n.en));
assert.deepEqual(keys(mapCopy.zh), keys(mapCopy.en));
assert.deepEqual(Object.keys(classGroups), ids);
assert.deepEqual(keys(mapCopy.zh.roles), keys(mapCopy.en.roles));
const symbols = new Set();
for (const groups of Object.values(classGroups)) {
  assert.ok(groups.length);
  for (const [role, ...names] of groups) {
    assert.ok(mapCopy.zh.roles[role] && mapCopy.en.roles[role] && names.length);
    for (const name of names) symbols.add(name);
  }
}
assert.deepEqual([...symbols].sort(), keys(classSites));
assert.deepEqual(classGroups['ling-architecture'][0].slice(1), [
  'BailingHybridConfig',
  CONFIG.architectures[0],
]);
assert.notEqual(
  classSites['reasoning_parser.Ling3Detector'][0],
  classSites['ling3_detector.Ling3Detector'][0],
);
const checkout = process.env.SGLANG_CHECKOUT;
const sources = new Map();
for (const [key, [path, line]] of Object.entries(classSites)) {
  assert.ok(path.endsWith('.py') && Number.isInteger(line) && line > 0);
  if (!checkout) continue;
  if (!sources.has(path)) {
    const original = execFileSync('git', ['-C', checkout, 'show', SGL_REV + ':python/sglang/srt/' + path], {
      encoding: 'utf8',
    });
    sources.set(path, original.split('\n'));
  }
  assert.equal(
    sources.get(path)[line - 1]?.match(/^class (\w+)/)?.[1],
    key.split('.').at(-1),
    path + ':' + line,
  );
}

assert.equal(classBook.rev, SGL_REV);
const { excerpts } = classBook;
const readings = new Set();
for (const id of ids) {
  for (const [, ...names] of classGroups[id]) {
    for (const name of names) {
      const key = readingKey(id, name, excerpts);
      readings.add(key);
      const [path, line] = classSites[name];
      const segments = excerpts[key];
      assert.ok(segments?.length && segments[0].start <= line, key);
      const declaration = segments[0].lines[line - segments[0].start];
      assert.equal(declaration?.match(/^class (\w+)/)?.[1], name.split('.').at(-1), key);
      let end = 0;
      for (const { start, lines } of segments) {
        assert.ok(start > end && lines.length, key);
        end = start + lines.length - 1;
        if (checkout) assert.deepEqual(lines, sources.get(path).slice(start - 1, end), key);
      }
      for (const lang of ['zh', 'en']) assert.ok(mapCopy[lang].focus[key]?.trim(), key);
    }
  }
}
assert.deepEqual([...readings].sort(), keys(excerpts));
for (const lang of ['zh', 'en']) assert.deepEqual(keys(mapCopy[lang].focus), keys(excerpts));

assert.deepEqual(keys(notes), keys(excerpts));
assert.deepEqual(keys(calls), [...new Set(Object.values(tasks).flatMap(([, refs]) => refs))].sort());
const lineList = (segments) =>
  segments.flatMap(({ start, lines }) => lines.map((text, i) => [start + i, text]));
for (const lang of ['zh', 'en']) {
  for (const [key, segments] of Object.entries(excerpts)) {
    const stops = notes[key];
    assert.equal(stops[0][0], 0);
    const paired = pairSource(segments, stops, lang);
    assert.equal(paired.length, stops.length, key);
    assert.deepEqual(lineList(paired.flatMap((row) => row.segments)), lineList(segments), key);
    assert.deepEqual(
      paired.flatMap((row) => row.segments.filter((chunk) => chunk.gap).map((chunk) => chunk.start)),
      segments.slice(1).map((s) => s.start),
      key,
    );
    for (const [i, row] of paired.entries()) {
      assert.ok(row.title.trim() && row.body.trim(), key);
      assert.equal(row.segments[0].start, stops[i][0] || segments[0].start, key);
      assert.equal(/\p{Script=Han}/u.test(row.body), lang === 'zh', key);
    }
  }
  for (const [key, copy] of Object.entries(calls)) {
    assert.ok(i18n[lang].cues[key] && copy[lang === 'zh' ? 0 : 1].trim(), key);
  }
}
console.log(
  'PASS ' +
    Object.values(notes).flat().length +
    ' paired source annotations and ' +
    keys(calls).length +
    ' call explanations in both languages',
);
const rootReading = (id) =>
  excerpts[readingKey(id, CONFIG.architectures[0], excerpts)].flatMap((s) => s.lines).join('\n');
assert.match(rootReading('ling-architecture'), /def forward\(/);
assert.doesNotMatch(rootReading('ling-architecture'), /def load_weights/);
assert.match(rootReading('ling-pack'), /def load_weights/);
assert.doesNotMatch(rootReading('ling-pack'), /def forward/);
assert.match(rootReading('ling-debug'), /shard_id \+= 1/);
console.log('PASS ' + readings.size + ' focused readings');
console.log(
  'PASS Ling3 overview: ' +
    ids.length +
    ' lessons and ' +
    symbols.size +
    ' class definitions' +
    (checkout ? ' verified against ' + SGL_REV : ''),
);

for (const lang of ['zh', 'en']) {
  const copy = i18n[lang],
    map = mapCopy[lang];
  assert.deepEqual(Object.keys(map.rows), ids);
  for (const id of ids) assert.ok(map[tasks[id][0]] && map.rows[id].every(Boolean));
  assert.deepEqual(keys(copy.cues), keys(book.entries));
  for (const key of [...milestones.map((m) => m.key), ...keys(faults)]) {
    assert.equal(copy.stages[key].length, 5);
    assert.ok(copy.stages[key].every(Boolean));
    if (!Object.hasOwn(faults, key)) assert.ok(copy.actions[key]);
  }
}
const refs = new Set([...Object.values(tasks).flatMap((t) => t[1]), 'pool', 'layers', 'route']);
assert.equal(CONFIG.model_type, 'bailing_hybrid');
assert.equal(CONFIG.layer_group_size, 6);
assert.equal(milestones.length, 12);
for (let i = 0; i < 12; i++) {
  const m = deriveTrace(i);
  assert.equal(m.reads, [0, 0, 2, 3, 3, 4][i] ?? 4);
  assert.deepEqual(m.builds, [42, 20, 42, 20].slice(0, i < 4 ? 0 : i === 4 ? 2 : 4));
  assert.equal(m.startup.listener, i >= 10);
  assert.equal(m.startup.up, i === 11);
  assert.equal(m.readyCode, i < 10 ? null : i === 10 ? 503 : 200);
  assert.equal(m.startup.localReplies, i >= 9 ? 4 : 0);
  assert.equal(m.startup.ranks.length, 4);
  for (const rank of m.startup.ranks) {
    assert.equal(rank.spawned, i >= 6);
    assert.equal(rank.weights, i >= 7);
    assert.equal(rank.pools, i >= 8);
  }
  m.sources.forEach((k) => refs.add(k));
}
for (const [fault, stop] of [
  ['missing', 3],
  ['late', 9],
]) {
  const blocked = deriveTrace(99, fault);
  blocked.sources.forEach((k) => refs.add(k));
  assert.equal(blocked.step, stop);
  assert.ok(blocked.blocked);
  assert.ok(!blocked.startup.listener && !blocked.startup.up);
  assert.ok(!deriveTrace(stop - 1, fault).blocked && !deriveTrace(stop).blocked);
  assert.equal(blocked.known, fault !== 'missing');
  assert.equal(blocked.startup.localReplies, fault === 'late' ? 3 : 0);
}
assert.equal(deriveTrace(99).step, 11);
assert.equal(deriveTrace(-1, 'bogus').step, 0);
assert.deepEqual(deriveTrace(4).layers, [5, 11, 17, 23, 29, 35, 41]);
assert.deepEqual(
  LAYERS.slice(4, 7).map((l) => [l.kind, l.stateIndex]),
  [
    ['kda', 4],
    ['mla', 0],
    ['kda', 5],
  ],
);
assert.deepEqual([...refs].sort(), keys(book.entries));
for (const { url, segments } of Object.values(book.entries)) {
  assert.ok(url.includes(SGL_REV) || url.includes('/v' + book.version + '/'));
  for (const { start, lines } of segments) assert.ok(start > 0 && lines.length);
}
console.log('PASS Ling3 map, config trace, two fault stops, four ranks, readiness and source cards');

const allStations = [
  ...milestones.map((_, i) => deriveTrace(i)),
  ...Object.keys(faults).map((f) => deriveTrace(99, f)),
];
const guideRefs = new Set();
assert.deepEqual(keys(guideText.zh), keys(guideText.en));
assert.equal(oldSource.revision, SGL_REV);
for (const m of allStations) {
  const stageId = m.blocked ? m.fault : m.key;
  const bp = breakpointFor(m);
  assert(m.sources.includes(bp.id), stageId);
  assert.ok(bp.lines[bp.line - bp.start].trim(), stageId);
  for (const lang of ['zh', 'en']) assert(guideText[lang].results[stageId], stageId);
  for (const ref of [...stageWork[stageId], ...m.sources]) guideRefs.add(ref);
}
for (const layer of LAYERS) {
  for (const [index, key] of buildSteps.entries()) {
    const m = deriveConstruction(index, layer);
    assert.equal(m.key, key);
    assert.equal(m.attention, (layer.id + 1) % 6 === 0 ? 'DsV3MLA' : 'BailingKDA');
    assert.equal(m.ffn, layer.id < 2 ? 'BailingMLP' : 'BailingMoE');
    assert.ok(m.mapping.endsWith('[' + layer.id + '] = ' + layer.stateIndex));
    if (key === 'attention') assert.equal(m.refs.includes('lesson/kda-projection'), layer.kind === 'kda');
    if (key === 'ffn') assert(m.refs.includes('class/' + m.ffn));
    for (const ref of m.refs) guideRefs.add(ref);
    for (const lang of ['zh', 'en']) {
      const copy = guideText[lang];
      assert(copy.stageTitles[index]);
      if (m.layerAware) assert(copy.exercise[key] && copy.exercise[layer.kind] && copy.exercise[layer.ffn]);
    }
  }
}
for (const { id, work } of oldSource.entries)
  if (work === 'ling-architecture') assert(guideRefs.has('lesson/' + id), id);
for (const ref of guideRefs) {
  for (const lang of ['zh', 'en']) {
    const article = guideSource(ref, lang);
    assert(article.file && article.cue && article.rows.length, ref);
    assert.deepEqual(lineList(article.rows.flatMap((row) => row.segments)), lineList(article.segments), ref);
    for (const row of article.rows) assert(row.title && row.body, ref);
    if (ref.startsWith('lesson/') && checkout) {
      const text = execFileSync('git', ['-C', checkout, 'show', SGL_REV + ':' + article.file], {
        encoding: 'utf8',
      }).split('\n');
      for (const [n, line] of lineList(article.segments)) assert.equal(line, text[n - 1], ref + ':' + n);
    }
  }
}
assert.equal(guideSource('lesson/entry', 'zh').rows.at(-1).title, 'EntryClass');
console.log(
  'PASS 12 startup stages, 2 fault breakpoints, 7 construction steps across 42 layers, 7 embedded lessons and ' +
    guideRefs.size +
    ' source targets',
);
