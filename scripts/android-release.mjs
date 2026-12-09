import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const APK_NAME = 'LLM-Infra-Explorer.apk';
export const METADATA_NAME = 'LLM-Infra-Explorer-release.json';
export const APPLICATION_ID = 'io.llminfra.explorer';
const repository = 'skyliulu/LLM-Infra-Explorer';
const bundleDir = path.join(root, 'android/app/build/release-bundle');
const sha256 = bytes => crypto.createHash('sha256').update(bytes).digest('hex');

export function validateVersion(value, tag = `android-v${value.versionName}`) {
  if (!Number.isInteger(value.versionCode) || value.versionCode < 1 || value.versionCode > 2100000000) throw Error('versionCode must be an integer from 1 to 2100000000');
  if (typeof value.versionName !== 'string' || value.versionName.trim() !== value.versionName || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value.versionName)) throw Error('versionName must be a stable major.minor.patch version');
  if (tag !== `android-v${value.versionName}`) throw Error('Release tag must match android/version.json: android-v' + value.versionName);
  return {versionCode: value.versionCode, versionName: value.versionName, tag};
}

export function assertUpgrade(next, previous) {
  if (previous.applicationId !== APPLICATION_ID || previous.schema !== 1) throw Error('Previous release metadata is incompatible');
  if (!Number.isInteger(previous.versionCode) || next.versionCode <= previous.versionCode) throw Error('Increase versionCode before publishing a new release');
  if (next.certificateSHA256 !== previous.certificateSHA256) throw Error('Release signing certificate changed; refusing an incompatible update');
}

export function assertDraftRelease(release, commit) {
  if (!release.draft) throw Error('This tag is already published; published assets are never replaced');
  if (release.target_commitish !== commit) throw Error('Existing draft belongs to another commit; inspect it before retrying');
}

function version() {
  return validateVersion(JSON.parse(fs.readFileSync(path.join(root, 'android/version.json'))), process.env.RELEASE_TAG);
}

function tool(name) {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdk) throw Error('Set ANDROID_HOME to the Android SDK');
  return path.join(sdk, 'build-tools/35.0.0', name);
}

function git(...args) {
  return execFileSync('git', args, {cwd: root, encoding: 'utf8'}).trim();
}

function makeBundle() {
  const v = version();
  const apk = path.join(root, 'android/app/build/outputs/apk/release/app-release.apk');
  const cert = (process.env.ANDROID_EXPECTED_CERT_SHA256 || fs.readFileSync(path.join(root, 'android/signing-certificate.sha256'), 'utf8')).trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(cert)) throw Error('Invalid expected signing certificate fingerprint');
  const verification = execFileSync(tool('apksigner'), ['verify', '--verbose', '--print-certs', apk], {encoding: 'utf8'});
  const actualCert = verification.match(/Signer #1 certificate SHA-256 digest:\s*([a-f0-9:]+)/i)?.[1].replaceAll(':', '').toLowerCase();
  if (actualCert !== cert) throw Error('APK signing certificate does not match the pinned release certificate');
  const badging = execFileSync(tool('aapt'), ['dump', 'badging', apk], {encoding: 'utf8'});
  const identity = badging.match(/package: name='([^']+)' versionCode='([^']+)' versionName='([^']+)'/);
  if (!identity || identity[1] !== APPLICATION_ID || Number(identity[2]) !== v.versionCode || identity[3] !== v.versionName || badging.includes('application-debuggable')) throw Error('APK package/version/build type does not match release configuration');
  const content = JSON.parse(fs.readFileSync(path.join(root, 'android/app/src/main/assets/site/release.json')));
  const bytes = fs.readFileSync(apk);
  const metadata = {schema: 1, applicationId: APPLICATION_ID, ...v, commit: git('rev-parse', 'HEAD'), contentId: content.id, apk: APK_NAME, bytes: bytes.length, sha256: sha256(bytes), certificateSHA256: cert};
  fs.mkdirSync(bundleDir, {recursive: true});
  fs.writeFileSync(path.join(bundleDir, APK_NAME), bytes);
  const json = JSON.stringify(metadata, null, 2) + '\n';
  fs.writeFileSync(path.join(bundleDir, METADATA_NAME), json);
  fs.writeFileSync(path.join(bundleDir, 'SHA256SUMS'), `${metadata.sha256}  ${APK_NAME}\n${sha256(json)}  ${METADATA_NAME}\n`);
  fs.writeFileSync(path.join(bundleDir, 'release-notes.md'), `Android ${v.versionName}\n\n- Android 8.0+ 离线课程阅读。\n- 内置内容版本：\`${content.id}\`；联网后可下载更新课程。\n- 原生外壳版本：${v.versionName}（versionCode ${v.versionCode}）。\n- APK 与校验文件见下方 Assets。\n\n[固定下载入口](https://github.com/${repository}/releases/latest/download/${APK_NAME})\n\n首次从 debug 体验包迁移到正式签名需要卸载体验包；后续正式版使用相同签名覆盖升级。\n`);
  console.log(JSON.stringify(metadata));
}

function gh(...args) {
  return execFileSync('gh', args, {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
}

function apiOrMissing(endpoint) {
  try { return JSON.parse(gh('api', endpoint)); }
  catch (error) {
    if (/\(HTTP 404\)/.test(String(error.stderr))) return null;
    throw Error('GitHub API request failed; check the release job token permissions');
  }
}

function publish() {
  const v = version();
  if (process.env.GITHUB_REPOSITORY !== repository) throw Error('Releases must be published from the upstream repository');
  if (!process.env.GH_TOKEN) throw Error('GH_TOKEN is required to publish a release');
  const metadata = JSON.parse(fs.readFileSync(path.join(bundleDir, METADATA_NAME)));
  const pinnedCert = fs.readFileSync(path.join(root, 'android/signing-certificate.sha256'), 'utf8').trim();
  if (metadata.tag !== v.tag || metadata.versionCode !== v.versionCode || metadata.commit !== git('rev-parse', 'HEAD') || metadata.certificateSHA256 !== pinnedCert || sha256(fs.readFileSync(path.join(bundleDir, APK_NAME))) !== metadata.sha256) throw Error('Release bundle does not match this checkout or the production certificate');
  const existing = apiOrMissing(`repos/${repository}/releases/tags/${v.tag}`);
  if (existing) assertDraftRelease(existing, metadata.commit);
  const latest = apiOrMissing(`repos/${repository}/releases/latest`);
  if (latest) {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'llm-infra-release-'));
    try {
      const previous = path.join(temp, 'previous.json');
      gh('release', 'download', latest.tag_name, '--repo', repository, '--pattern', METADATA_NAME, '--output', previous);
      assertUpgrade(metadata, JSON.parse(fs.readFileSync(previous)));
    } finally { fs.rmSync(temp, {recursive: true, force: true}); }
  }
  if (!existing) gh('release', 'create', v.tag, '--repo', repository, '--draft', '--verify-tag', '--target', metadata.commit, '--title', `Android ${v.versionName}`, '--notes-file', path.join(bundleDir, 'release-notes.md'));
  // Only an unpublished draft can be retried; make Latest visible after every asset is uploaded.
  gh('release', 'upload', v.tag, '--repo', repository, path.join(bundleDir, APK_NAME), path.join(bundleDir, METADATA_NAME), path.join(bundleDir, 'SHA256SUMS'), '--clobber');
  gh('release', 'edit', v.tag, '--repo', repository, '--draft=false', '--latest');
  console.log(`Published https://github.com/${repository}/releases/latest/download/${APK_NAME}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const command = process.argv[2];
    if (command === 'check') console.log(JSON.stringify(version()));
    else if (command === 'bundle') makeBundle();
    else if (command === 'publish') publish();
    else throw Error('Usage: node scripts/android-release.mjs check|bundle|publish');
  } catch (error) {
    // Never print process environments, signing passwords or raw subprocess errors.
    console.error(error.message?.startsWith('Command failed:') ? 'Android release command failed; inspect the preceding build or GitHub step.' : error.message);
    process.exitCode = 1;
  }
}
