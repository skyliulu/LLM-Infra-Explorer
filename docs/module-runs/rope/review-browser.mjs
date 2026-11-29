import {chromium} from '/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const reports=[];
for (const [width,lang,theme] of [[1440,'zh','light'],[390,'en','dark']]) {
 const page=await browser.newPage({viewport:{width,height:1000}}), errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({lang,theme})=>{localStorage.setItem('llm-infra.language',lang);localStorage.setItem('infra-explorer-theme',theme)}, {lang,theme});
 await page.goto('http://127.0.0.1:5174/#rope'); await page.waitForSelector('.rope-page'); await page.waitForTimeout(500);
 const report={width,lang,theme,errors,initialText:await page.locator('.rope-page').innerText(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)};
 for(const section of ['rotation','position','attention','frequencies']){
  const el=page.getByTestId('rope-'+section);await el.scrollIntoViewIfNeeded();
  await el.screenshot({path:`docs/module-runs/rope/evidence/review-${width}-${lang}-${section}.png`});
 }
 await page.getByTestId('rope-angle').fill('90');await page.getByTestId('rope-angle').dispatchEvent('input');
 report.rotation90=await page.getByTestId('rope-rotation-result').innerText();
 await page.getByTestId('rope-content').selectOption('mixed');
 await page.getByTestId('rope-shift').fill('20');await page.getByTestId('rope-shift').dispatchEvent('input');
 report.shiftMixed=await page.getByTestId('rope-shift-result').innerText();
 await page.getByTestId('rope-attention-toggle').uncheck();await page.getByTestId('rope-attention-content').selectOption('aligned');
 report.weightsNoRoPE=await page.locator('.rope-table tbody').innerText();
 await page.getByTestId('rope-attention-toggle').check();
 report.weightsRoPE=await page.locator('.rope-table tbody').innerText();
 await page.getByTestId('rope-key-0').click();
 report.inspectFirst=await page.locator('.rope-attention-layout>.rope-inspector').innerText();
 await page.getByTestId('rope-frequency-content').selectOption('aligned');
 for(const value of [0,6,63,6283]){await page.getByTestId('rope-distance-'+value).click();report['total'+value]=await page.getByTestId('rope-frequency-total').innerText();}
 report.errorColoredLatex=await page.locator('.katex [style*="color:#cc0000"]').count();
 report.labels=await page.locator('.rope-frequency-grid svg').evaluateAll(svgs=>svgs.map(svg=>[...svg.querySelectorAll('.rope-vector text')].map(x=>({text:x.textContent,x:x.getBoundingClientRect().x,y:x.getBoundingClientRect().y,width:x.getBoundingClientRect().width,height:x.getBoundingClientRect().height}))));
 reports.push(report);await page.close();
}
fs.writeFileSync('docs/module-runs/rope/evidence/review-observations.json',JSON.stringify(reports,null,2));
console.log(reports.map(({width,lang,theme,errors,overflow,errorColoredLatex,rotation90,total6,total6283})=>({width,lang,theme,errors,overflow,errorColoredLatex,rotation90,total6,total6283})));
await browser.close();
