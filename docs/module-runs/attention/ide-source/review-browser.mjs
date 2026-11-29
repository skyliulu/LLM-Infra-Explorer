import {chromium} from '/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {writeFile} from 'node:fs/promises';
import {SGLANG_FUNCTIONS} from '../../../../src/components/attention/sglang-functions.js';
const folder=new URL('.',import.meta.url).pathname, out=[];
const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
const sectionIds={attention:['attention-formula-overview','attention-workbench','attention-dot-product','attention-scaling','attention-mask','attention-softmax','attention-aggregate','attention-heads'],rope:['rope-rotation','rope-calculation','rope-position','rope-attention','rope-frequencies']};
for(const [width,language,theme] of [[1440,'zh','light'],[1280,'en','dark'],[390,'en','dark'],[320,'en','light']]){
 const page=await browser.newPage({viewport:{width,height:1000}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({language,theme})=>{localStorage.setItem('llm-infra.language',language);localStorage.setItem('infra-explorer-theme',theme)},{language,theme});
 for(const chapter of ['attention','rope']){
  await page.goto(`http://127.0.0.1:5174/#${chapter}`);await page.waitForSelector(`.${chapter==='attention'?'attn':'rope'}-page`);
  await page.screenshot({path:`${folder}review-${width}-${chapter}-first.png`});
  const groups=await page.locator('#chapter-sidebar nav>section').evaluateAll(es=>es.map(el=>({name:el.getAttribute('aria-label'),links:[...el.querySelectorAll('a')].map(a=>({title:a.getAttribute('aria-label'),href:a.getAttribute('href')}))})));
  const sectionData=[];
  for(const id of sectionIds[chapter]){
   const section=page.getByTestId(id),ide=section.locator('.sg-ide');
   await section.scrollIntoViewIfNeeded();
   if(width===1440||width===390||id.includes('scaling')||id.includes('calculation'))await section.screenshot({path:`${folder}review-${width}-${id}.png`});
   sectionData.push(await section.evaluate(el=>({id:el.dataset.testid,text:el.querySelector('.algorithm-explanation').innerText,width:el.clientWidth,scroll:el.scrollWidth,leftWidth:el.querySelector('.algorithm-explanation').clientWidth,ideWidth:el.querySelector('.sg-ide').clientWidth,stacked:el.querySelector('.sg-ide').getBoundingClientRect().left<el.querySelector('.algorithm-explanation').getBoundingClientRect().right,formulaOverflow:[...el.querySelectorAll('.algorithm-explanation .attn-formula,.algorithm-explanation .rope-formula')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>({client:e.clientWidth,scroll:e.scrollWidth,tex:e.querySelector('annotation')?.textContent}))})));
   // Read every available complete function and verify original line numbers and active source.
   for(const tab of await ide.locator('.sg-ide-tabs button').all()){
    await tab.click();const id=await ide.getAttribute('data-function'),src=SGLANG_FUNCTIONS[id];
    const code=await ide.locator('.sg-line-content').allTextContents();
    const lines=await ide.locator('.sg-code-line').evaluateAll(es=>es.map(e=>Number(e.dataset.line)));
    const active=await ide.locator('.sg-code-line[data-active=true]').evaluateAll(es=>es.map(e=>Number(e.dataset.line)));
    if(code.join('\n').replaceAll('\n \n','\n\n')!==src.code.replaceAll('\n\n','\n\n')){
     // Empty display lines contain a rendering space; compare each line after removing that sole space.
     if(code.map(x=>x===' '?'':x).join('\n')!==src.code)throw Error(`code mismatch ${id}`);
    }
    if(lines.length!==src.end-src.start+1||lines[0]!==src.start||lines.at(-1)!==src.end||!active.length)throw Error(`range mismatch ${id}`);
   }
   // Return to the first function for a representative default reader state.
   await ide.locator('.sg-ide-tabs button').first().click();
  }
  out.push({width,chapter,language,theme:await page.locator('html').getAttribute('data-theme'),groups,sectionData,errors:[...errors],mathErrors:await page.locator('.katex-error').count(),overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)});
  if(chapter==='attention'){
   await page.getByTestId('attention-input').selectOption('contrast');await page.getByTestId('attention-rope').check();await page.getByTestId('attention-query-2').click();await page.getByTestId('attention-head-1').click();
   await page.getByTestId('attention-cell-2-3').click();
   out.push({width,branch:'attention-future-key',maskedTex:await page.getByTestId('attention-softmax').locator('.attn-scores tbody tr').nth(3).locator('annotation').textContent()});
   const heads=page.getByTestId('attention-heads'),pBefore=await heads.locator('[data-matrix^="P_"]').allTextContents();
   await page.getByTestId('attention-values').selectOption('alternate');out.push({width,branch:'V-only',pUnchanged:JSON.stringify(pBefore)===JSON.stringify(await heads.locator('[data-matrix^="P_"]').allTextContents())});
   await page.getByTestId('attention-scaled').uncheck();await page.getByTestId('attention-causal').uncheck();
   await heads.screenshot({path:`${folder}review-${width}-attention-branch-heads.png`});
   // Independent chapter share link, actual UI round trip.
   await page.locator('.site-share-button').click();const share=await page.locator('.site-share-popover input').inputValue();await page.goto(share);await page.waitForSelector('.attn-page');
   out.push({width,branch:'attention-share',share,input:await page.getByTestId('attention-input').inputValue(),values:await page.getByTestId('attention-values').inputValue(),rope:await page.getByTestId('attention-rope').isChecked(),causal:await page.getByTestId('attention-causal').isChecked(),scaled:await page.getByTestId('attention-scaled').isChecked()});
  }else{
   await page.getByTestId('rope-projection-input').selectOption('contrast');await page.getByTestId('attention-rope-query').selectOption('2');await page.getByTestId('attention-rope-key').selectOption('3');await page.getByTestId('attention-rope-head').selectOption('1');await page.getByTestId('attention-rope-shift').fill('7');
   await page.getByTestId('rope-calculation').screenshot({path:`${folder}review-${width}-rope-negative.png`});
   await page.getByTestId('rope-distance-6283').click();await page.getByTestId('rope-pair-3').click();await page.getByTestId('rope-attention-toggle').uncheck();await page.getByTestId('rope-key-4').click();
   await page.locator('.site-share-button').click();const share=await page.locator('.site-share-popover input').inputValue();await page.goto(share);await page.waitForSelector('.rope-page');
   out.push({width,branch:'rope-share',share,input:await page.getByTestId('rope-projection-input').inputValue(),query:await page.getByTestId('attention-rope-query').inputValue(),shift:await page.getByTestId('attention-rope-shift').inputValue(),distance:await page.getByTestId('rope-distance-number').inputValue(),attention:await page.getByTestId('rope-attention-toggle').isChecked()});
  }
 }
 if(width===1440){
  const links=await page.locator('#chapter-sidebar nav a').evaluateAll(es=>es.map(e=>({href:e.getAttribute('href'),title:e.getAttribute('aria-label')})));
  const navigation=[];
  for(const link of links){await page.locator(`#chapter-sidebar nav a[href="${link.href}"]`).click();await page.waitForFunction(({href})=>location.hash===href&&!!document.querySelector('#chapter-sidebar a[aria-current=page]'),link);await page.waitForSelector('#main-content [data-section-anchor]');navigation.push({href:link.href,title:await page.locator('#chapter-sidebar a[aria-current=page]').getAttribute('aria-label'),heading:await page.locator('#main-content h1').first().textContent()});}
  out.push({branch:'25-chapter-navigation',count:links.length,navigation,errors:[...errors]});
  const oldSetup={v:1,values:{'Attention.config':{query:2,causal:true,rope:true,scaled:true,input:'contrast',values:'base',shift:7}}};
  for(const anchor of ['rope-rotation','rope-frequencies','attention-rope-calculation']){
   await page.goto(`http://127.0.0.1:5174/#attention?section=${anchor}&setup=${encodeURIComponent(JSON.stringify(oldSetup))}`);await page.waitForSelector('.rope-page');
   out.push({branch:'legacy-section',anchor,hash:await page.evaluate(()=>location.hash),active:await page.locator('#chapter-sidebar a[aria-current=page]').getAttribute('aria-label'),query:await page.getByTestId('attention-rope-query').inputValue(),input:await page.getByTestId('rope-projection-input').inputValue(),shift:await page.getByTestId('attention-rope-shift').inputValue()});
  }
 }
 await page.close();
}
await writeFile(`${folder}review-observations.json`,JSON.stringify(out,null,2));await browser.close();console.log('Completed independent browser cases');
