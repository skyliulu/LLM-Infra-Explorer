import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {unzipSync,strFromU8} from 'fflate';
const manifest=JSON.parse(fs.readFileSync('dist/version.json'));
const payload=fs.readFileSync('dist/mobile-content.zip');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
assert.equal(sha(payload),manifest.sha256);assert.equal(payload.length,manifest.bytes);
const files=unzipSync(payload),release=JSON.parse(strFromU8(files['release.json']));
assert.equal(release.id,manifest.id);assert.equal(Object.keys(files).length,manifest.fileCount);
assert.equal(Object.keys(release.files).length+1,manifest.fileCount);
assert(strFromU8(files['index.html']).includes(`content="${manifest.id}"`));
for(const [name,hash] of Object.entries(release.files)){assert(!name.includes('..'));assert.equal(sha(files[name]),hash,name);}
assert(Object.keys(files).some(n=>n.includes('ModelLoading-')&&n.endsWith('.js')));
assert(files['pyodide/pyodide.asm.wasm']);assert(files['pyodide/pyodide.mjs']);
assert(Object.keys(files).some(n=>/KaTeX.*\.woff2$/.test(n)));
assert(!files['mobile-content.zip']);
console.log(`PASS offline bundle: ${manifest.fileCount} verified files; chapter chunks, math fonts and Python runtime included; no recursive bundle.`);
