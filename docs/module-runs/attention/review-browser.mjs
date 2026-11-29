import {chromium} from '/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const evidence='docs/module-runs/attention/evidence';fs.mkdirSync(evidence,{recursive:true});
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});const records=[];
for (const [width,lang,theme] of [[1440,'zh','light'],[390,'en','dark']]) {
 const page=await browser.newPage({viewport:{width,height:1000}}), errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({lang,theme})=>{localStorage.setItem('llm-infra.language',lang);localStorage.setItem('infra-explorer-theme',theme)}, {lang,theme});
 await page.goto('http://127.0.0.1:5174/#attention');await page.waitForSelector('.attn-page');await page.waitForTimeout(700);
 const rec={width,lang,theme,errors,themeResolved:await page.locator('html').getAttribute('data-theme'),text:await page.locator('.attn-page').innerText(),anchors:await page.locator('[data-section-anchor]').allTextContents()};
 await page.screenshot({path:`${evidence}/review-${width}-${lang}-first.png`});
 const capture=async name=>{await page.getByTestId('attention-inspector').scrollIntoViewIfNeeded();await page.waitForTimeout(120);await page.screenshot({path:`${evidence}/review-${width}-${lang}-${name}.png`});};
 for(const stage of ['input','project','rope','score','normalize','value','output']){await page.getByTestId('attention-stage-'+stage).click();rec[stage]=await page.getByTestId('attention-inspector').innerText();if(['project','normalize','value'].includes(stage))await capture(stage);}
 await page.getByTestId('attention-cell-1-3').click();await page.getByTestId('attention-stage-normalize').click();rec.future=await page.getByTestId('attention-inspector').innerText();await capture('future');
 const baselineWeights=await page.locator('.attn-scores tbody').innerText(),baselineOutput=await page.locator('.attn-final').innerText();
 await page.getByTestId('attention-values').selectOption('alternate');rec.valueOnlyWeightsUnchanged=baselineWeights===await page.locator('.attn-scores tbody').innerText();rec.valueOnlyOutputChanged=baselineOutput!==await page.locator('.attn-final').innerText();
 await page.getByTestId('attention-causal').uncheck();rec.unmasked=await page.getByTestId('attention-inspector').innerText();
 await page.getByTestId('attention-head-1').click();rec.head1=await page.locator('.attn-scores tbody').innerText();
 await page.getByTestId('attention-scaled').uncheck();rec.unscaled=await page.locator('.attn-scores tbody').innerText();
 await page.getByTestId('attention-rope').uncheck();rec.plain=await page.locator('.attn-scores tbody').innerText();
 await page.getByTestId('attention-input').selectOption('contrast');rec.contrast=await page.locator('.attn-scores tbody').innerText();
 await page.getByTestId('attention-rope').check();await page.getByTestId('attention-stage-rope').click();const beforeShift=await page.locator('.attn-scores tbody').innerText(),beforeOutput=await page.locator('.attn-final').innerText();await page.getByTestId('attention-shift').fill('20');rec.shiftWeightsUnchanged=beforeShift===await page.locator('.attn-scores tbody').innerText();rec.shiftOutputUnchanged=beforeOutput===await page.locator('.attn-final').innerText();
 await page.getByTestId('attention-heads').scrollIntoViewIfNeeded();await page.screenshot({path:`${evidence}/review-${width}-${lang}-heads.png`});
 await page.getByTestId('attention-stage-rope').click();await page.getByRole('button',{name:lang==='zh'?'查看 RoPE 的旋转推导':'Inspect the RoPE derivation'}).click();rec.jumpToRoPE=await page.locator('[data-section-anchor="rope-rotation"]').evaluate(el=>Math.round(el.getBoundingClientRect().y));
 await page.getByTestId('rope-angle').fill('90');rec.rotation90=await page.getByTestId('rope-rotation-result').innerText();await page.getByTestId('rope-frequency-content').selectOption('opposite');await page.getByTestId('rope-distance-6283').click();rec.frequencyTotal=await page.getByTestId('rope-frequency-total').innerText();
 await page.getByRole('button',{name:lang==='zh'?'回到 Attention 全貌':'Return to the attention overview'}).click();rec.returnToWhole=await page.locator('[data-section-anchor="attention-workbench"]').evaluate(el=>Math.round(el.getBoundingClientRect().y));
 rec.katexErrors=await page.locator('.katex-error,.katex [style*="color:#cc0000"]').count();rec.overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth);records.push(rec);
 await page.goto('http://127.0.0.1:5174/#rope?section=rope-attention');await page.waitForSelector('.attn-page');rec.legacyUrl=page.url();
 await page.close();
}
fs.writeFileSync(`${evidence}/review-observations.json`,JSON.stringify(records,null,2));console.log(records.map(({width,lang,theme,errors,themeResolved,valueOnlyWeightsUnchanged,valueOnlyOutputChanged,shiftWeightsUnchanged,shiftOutputUnchanged,katexErrors,overflow,legacyUrl})=>({width,lang,theme,errors,themeResolved,valueOnlyWeightsUnchanged,valueOnlyOutputChanged,shiftWeightsUnchanged,shiftOutputUnchanged,katexErrors,overflow,legacyUrl})));await browser.close();
