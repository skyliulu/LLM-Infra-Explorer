import {chromium} from '/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {writeFile} from 'node:fs/promises';
const folder = new URL('.', import.meta.url).pathname;
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const observations=[];
for(const [width,language,theme] of [[1440,'zh','light'],[390,'en','dark'],[320,'en','light']]){
 const page=await browser.newPage({viewport:{width,height:1000}});
 const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({language,theme})=>{localStorage.setItem('llm-infra.language',language);localStorage.setItem('infra-explorer-theme',theme)}, {language,theme});
 await page.goto('http://127.0.0.1:5174/#attention'); await page.waitForSelector('.attn-page');
 for(const id of ['attention-heads','attention-source-qkv','attention-source-rope','attention-source-attention','attention-source-output']){
  const element=page.getByTestId(id);
  if(id.includes('source'))await element.locator('summary').click();
  await element.scrollIntoViewIfNeeded();
  await element.screenshot({path:`${folder}review-${width}-${id}.png`});
  observations.push({width,language,theme:await page.locator('html').getAttribute('data-theme'),id,text:await element.innerText(),bounds:await element.evaluate(el=>({width:el.clientWidth,scroll:el.scrollWidth})),mathErrors:await page.locator('.katex-error').count()});
 }
 await page.getByTestId('attention-merge-head-1').click();
 observations.push({width,branch:'merge-select1',selection:await page.getByTestId('attention-head-1').getAttribute('aria-pressed'),errors});
 await page.getByTestId('attention-rope-use').check();
 await page.getByTestId('attention-rope-shift').fill('7');
 await page.getByTestId('attention-rope-query').selectOption('2');
 await page.getByTestId('attention-rope-key').selectOption('3');
 await page.getByTestId('attention-heads').screenshot({path:`${folder}review-${width}-heads-rope.png`});
 observations.push({width,branch:'rope-shift7-head1-query2-key3',heads:await page.getByTestId('attention-heads').innerText(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});
 const beforeP=await page.getByTestId('attention-heads').locator('[data-matrix^="P_"]').allTextContents();
 const beforeO=await page.getByTestId('attention-heads').locator('[data-matrix^="O_"]').allTextContents();
 await page.getByTestId('attention-values').selectOption('alternate');
 const afterP=await page.getByTestId('attention-heads').locator('[data-matrix^="P_"]').allTextContents();
 const afterO=await page.getByTestId('attention-heads').locator('[data-matrix^="O_"]').allTextContents();
 await page.getByTestId('attention-scaled').uncheck();await page.getByTestId('attention-causal').uncheck();
 observations.push({width,branch:'V-only-then-disable-scale-mask',pUnchanged:JSON.stringify(beforeP)===JSON.stringify(afterP),oChanged:JSON.stringify(beforeO)!==JSON.stringify(afterO),sourceContext:await page.getByTestId('attention-source-attention').locator('.attn-caption').innerText(),errors});
 const merge=page.getByTestId('attention-merge');
 await page.evaluate(el=>scrollTo(0,el.getBoundingClientRect().top+scrollY-65),await merge.elementHandle());
 await page.screenshot({path:`${folder}review-${width}-merge-viewport.png`});
 await page.close();
}
await writeFile(`${folder}review-observations.json`,JSON.stringify(observations,null,2));
await browser.close();
