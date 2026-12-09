import assert from 'node:assert/strict';
import {validateVersion, assertUpgrade, assertDraftRelease, APPLICATION_ID} from './android-release.mjs';

const v = {versionCode: 2, versionName: '1.0.1'};
assert.equal(validateVersion(v, 'android-v1.0.1').tag, 'android-v1.0.1');
for (const versionCode of [0, -1, 1.5, '2', 2100000001]) assert.throws(() => validateVersion({...v, versionCode}));
for (const versionName of ['1.0', '01.0.1', '1.0.1-beta', '1.0.1\n', '$(echo token)']) assert.throws(() => validateVersion({...v, versionName}));
for (const tag of ['android-v1.0.0', 'v1.0.1', 'android-v1.0.1;echo token']) assert.throws(() => validateVersion(v, tag));
const old = {schema: 1, applicationId: APPLICATION_ID, versionCode: 1, certificateSHA256: 'a'.repeat(64)};
assertUpgrade({...v, certificateSHA256: old.certificateSHA256}, old);
assert.throws(() => assertUpgrade({...v, versionCode: 1, certificateSHA256: old.certificateSHA256}, old));
assert.throws(() => assertUpgrade({...v, certificateSHA256: 'b'.repeat(64)}, old));
assert.throws(() => assertUpgrade({...v, certificateSHA256: old.certificateSHA256}, {...old, applicationId: 'other.app'}));
assertDraftRelease({draft: true, target_commitish: 'commit-a'}, 'commit-a');
assert.throws(() => assertDraftRelease({draft: false, target_commitish: 'commit-a'}, 'commit-a'));
assert.throws(() => assertDraftRelease({draft: true, target_commitish: 'commit-b'}, 'commit-a'));
console.log('PASS Android release guards: stable version/tag, monotonic versionCode, fixed signing identity, draft retries and immutable published assets.');
