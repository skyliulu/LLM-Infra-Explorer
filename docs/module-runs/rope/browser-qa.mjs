import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import katex from '../../../node_modules/katex/dist/katex.mjs';
import { deriveRoPEModel, ROPE_DEFAULTS, format } from '../../../src/components/rope/model.js';

// Use the available browser runtime without adding a project dependency.
const runtime = process.env.PLAYWRIGHT_MODULE || path.join(os.homedir(), '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
const { chromium } = await import(pathToFileURL(runtime));
const origin = process.env.ROPE_URL || 'http://127.0.0.1:5174/';
const evidence = new URL('./evidence/', import.meta.url);
fs.mkdirSync(evidence, { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true });
const errors = [], results = [], startedAt = new Date().toISOString();
const setRange = async (page, id, value) => {
  await page.getByTestId(id).evaluate((input, value) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, String(value));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
};
async function checkMath(page) {
  for (const tex of await page.locator('.rope-page annotation[encoding="application/x-tex"]').allTextContents()) {
    assert(!tex.includes('String.raw'), 'No template helper leaked into a formula');
    katex.renderToString(tex, { throwOnError: true });
  }
  assert.equal(await page.locator('.rope-page .katex-error').count(), 0);
}
async function capture(page, locator, name) {
  await locator.scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);
  await locator.screenshot({ path: path.join(evidence.pathname, name), style: '.site-header{visibility:hidden!important}' });
}
try {
  for (const width of [1440, 768, 390]) for (const lang of ['zh', 'en']) for (const theme of ['light', 'dark']) {
    const context = await browser.newContext({ viewport: { width, height: 960 }, colorScheme: 'light' });
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => { localStorage.setItem('llm-infra.language', 'zh'); localStorage.setItem('infra-explorer-theme', 'light'); });
    await page.goto(`${origin}#rope`);
    await page.waitForSelector('[data-testid="rope-frequencies"]');
    if (lang === 'en') await page.getByRole('button', { name: 'EN', exact: true }).click();
    await page.getByRole('button', { name: lang === 'zh' ? '外观' : 'Appearance', exact: true }).click();
    await page.getByRole('button', { name: lang === 'zh' ? (theme === 'light' ? '浅色' : '深色') : (theme === 'light' ? 'Light' : 'Dark'), exact: true }).click();
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
    const prefix = `${width}-${lang}-${theme}`;
    const options = await page.locator('.site-breadcrumb select option').allTextContents();
    assert.equal(options.length, 6);
    assert.deepEqual(options.slice(1), await page.locator('[data-section-anchor]').allTextContents());
    assert(options.every(text => text.trim() && text.length < 64 && !text.includes('\n')));
    await page.locator('.site-breadcrumb select').selectOption('rope-rotation');
    await setRange(page, 'rope-angle', 90); await setRange(page, 'rope-x', -3); await setRange(page, 'rope-y', 4);
    await page.locator('.rope-local-tabs button').nth(0).click();
    await page.locator('.rope-local-tabs button').nth(2).click();
    const rotationTex = await page.getByTestId('rope-rotation-result').locator('annotation').allTextContents();
    assert(rotationTex.join('').includes('-4.000') && rotationTex.join('').includes('-3.000'));
    await capture(page, page.locator('.rope-rotation-grid'), `${prefix}-rotation.png`);
    await setRange(page, 'rope-position-input', 2); await setRange(page, 'rope-gap', 5); await setRange(page, 'rope-shift', 7);
    await page.getByTestId('rope-content').selectOption('mixed'); await page.getByTestId('rope-pair-2').click();
    const positions = deriveRoPEModel({position:2,gap:5,shift:7,content:'mixed'}).positions;
    const positionTex = (await page.getByTestId('rope-shift-result').locator('annotation').allTextContents()).join(' ');
    assert(positionTex.includes(format(positions.raw,6)) && positionTex.includes(format(positions.shiftedRaw,6)));
    await page.locator('.rope-detail summary').click();
    assert(await page.locator('.rope-detail').evaluate(el => el.open));
    await capture(page, page.locator('.rope-position-grid'), `${prefix}-position.png`);
    await page.getByTestId('rope-attention-toggle').uncheck();
    await page.getByTestId('rope-attention-content').selectOption('aligned');
    const uniform = await page.locator('.rope-table tbody tr').allTextContents(); assert(uniform.every(text => text.includes('16.7%')));
    await page.getByTestId('rope-attention-toggle').check();
    await page.getByTestId('rope-key-5').click();
    await page.locator('.rope-contributions button').nth(3).click();
    const changed = await page.locator('.rope-table tbody tr').allTextContents(); assert(changed.some(text => !text.includes('16.7%')));
    await capture(page, page.locator('.rope-attention-layout'), `${prefix}-attention.png`);
    await page.getByTestId('rope-distance-6283').click();
    await page.getByTestId('rope-frequency-content').selectOption('opposite');
    assert.equal(await page.getByTestId('rope-distance-number').inputValue(), '6283');
    const total = deriveRoPEModel({content:'opposite',distance:6283}).frequencyRaw;
    assert((await page.getByTestId('rope-frequency-total').locator('annotation').textContent()).includes(format(total)));
    await capture(page, page.locator('.rope-frequency-grid'), `${prefix}-frequencies.png`);
    await checkMath(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(overflow <= 1, `Page overflow: ${prefix} ${overflow}`);
    const componentOverflow = await page.locator('.rope-page').evaluate(root => [...root.querySelectorAll('.rope-section,.rope-inspector,.rope-control,.rope-pair-strip>button,.rope-frequency,.rope-vector-values,.rope-contributions>button')].filter(el => el.scrollWidth - el.clientWidth > 3 && !['auto','scroll'].includes(getComputedStyle(el).overflowX)).map(el => ({tag:el.tagName,cls:el.className,width:el.clientWidth,scroll:el.scrollWidth})));
    assert.deepEqual(componentOverflow, [], `Component overflow ${prefix}`);
    if (lang === 'en') assert(!/[\u3400-\u9fff]/.test(await page.locator('.rope-page').innerText()), 'English chapter has no untranslated Chinese');
    if (width === 390) {
      await page.getByRole('button', { name: lang === 'zh' ? '打开章节导航' : 'Open chapter navigation', exact: true }).click();
      assert(await page.locator('#chapter-sidebar a[aria-current="page"]').isVisible());
      assert.equal(await page.locator('#chapter-sidebar a[aria-current="page"]').innerText(), 'RoPE');
      await page.keyboard.press('Escape');
    }
    const colors = await page.locator('.rope-section').first().evaluate(el => ({surface:getComputedStyle(el).backgroundColor,text:getComputedStyle(el).color,axis:getComputedStyle(el.querySelector('.rope-axis')).stroke}));
    const control = await page.locator('.rope-reset').evaluate(el => { const box=el.getBoundingClientRect(), icon=el.querySelector('svg').getBoundingClientRect(); return {height:box.height,centerDeltaY:Math.abs((box.top+box.bottom-icon.top-icon.bottom)/2)}; });
    assert(control.centerDeltaY <= 1);
    await page.locator('.site-breadcrumb select').selectOption('');
    await page.screenshot({path:path.join(evidence.pathname,`${prefix}-viewport.png`)});
    results.push({width,lang,theme,options,overflow,colors,control,journeys:['negative-vector-quarter-turn','component-select','position-content-pair','common-shift','transpose-open','uniform-baseline','rope-score-change','key-and-pair-select','near-cycle-opposite-content','math','section-menu','active-nav']});
    console.log(`PASS ${prefix}`); await context.close();
  }
  const context = await browser.newContext({viewport:{width:320,height:844},colorScheme:'dark'}), page=await context.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('llm-infra.language','zh');localStorage.setItem('infra-explorer-theme','system')});
  await page.goto(`${origin}#rope`);await page.waitForSelector('.rope-page');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.emulateMedia({colorScheme:'light'});await page.waitForTimeout(100);assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
  await page.getByRole('button',{name:'外观',exact:true}).click();await page.getByRole('button',{name:'深色',exact:true}).click();assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await setRange(page,'rope-x',0);await setRange(page,'rope-y',0);await page.getByRole('button',{name:'合成向量',exact:true}).click();assert((await page.getByTestId('rope-rotation').innerText()).includes('零向量'));
  await page.getByTestId('rope-distance-63').click();await page.locator('.site-breadcrumb select').selectOption('rope-frequencies');
  await page.getByRole('button',{name:'分享配置',exact:true}).click();const share=await page.getByRole('textbox',{name:'分享链接',exact:true}).inputValue();
  await page.goto(`${origin}#home`);await page.waitForSelector('.rope-page',{state:'detached'});await page.goto(`${origin}#rope`);await page.waitForSelector('.rope-page');assert.equal(await page.getByTestId('rope-distance-number').inputValue(),'63','Config survives Home');
  const restore=await context.newPage();await restore.goto(share);await restore.waitForSelector('.rope-page');assert.equal(await restore.getByTestId('rope-x').inputValue(),'0');assert.equal(await restore.getByTestId('rope-distance-number').inputValue(),'63');
  assert.equal(await restore.getByTestId('rope-pair-0').getAttribute('aria-pressed'),'true','Presentation selection resets');
  assert((await restore.locator('.site-breadcrumb select').inputValue())==='rope-frequencies');await checkMath(restore);assert(await restore.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await restore.locator('.site-breadcrumb select').selectOption('');await restore.screenshot({path:path.join(evidence.pathname,'320-zh-dark-zero-share.png')});
  results.push({width:320,lang:'zh',theme:'dark',system:['dark','light','explicit-dark'],journeys:['zero-vector','system-two-OS-branches','explicit-override','home-return','share-fresh-page','section-restoration','selection-reset']});
  await context.close();
  assert.deepEqual(errors,[]);
  fs.writeFileSync(new URL('./browser-results.json',import.meta.url),JSON.stringify({startedAt,finishedAt:new Date().toISOString(),origin,errors,results},null,2)+'\n');
  console.log(`PASS ${results.length} rendered configurations; 12 full interaction journeys, System light/dark, 320px boundary and share/reentry.`);
} finally {await browser.close();}
