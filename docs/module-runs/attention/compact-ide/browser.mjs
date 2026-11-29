import fs from 'node:fs';import assert from 'node:assert/strict';import{chromium}from'/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const dir='docs/module-runs/attention/compact-ide/',startedAt=new Date().toISOString();const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});const errors=[],observations=[];
for(const width of [1440,768,390,320])for(const lang of ['zh','en'])for(const theme of ['light','dark']){
 const p=await b.newPage({viewport:{width,height:1100}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(({lang,theme})=>{localStorage.setItem('llm-infra.language',lang);localStorage.setItem('infra-explorer-theme',theme)},{lang,theme});
 for(const ch of ['attention','rope']){
 await p.goto('http://127.0.0.1:5174/#'+ch);await p.waitForSelector('.sg-ide');await p.evaluate(()=>document.fonts.ready);
 const panels=p.locator('.sg-ide');const heights=[];
 for(let i=0;i<await panels.count();i++){
  const panel=panels.nth(i),tabs=panel.locator('.sg-ide-tabs button');
  for(let j=0;j<await tabs.count();j++){
   await tabs.nth(j).click();const info=await panel.evaluate(el=>{let code=el.querySelector('.sg-ide-code'),pre=code.querySelector('pre'),ex=el.querySelector('.sg-ide-explanation'),tabs=el.querySelector('.sg-ide-tabs');return{stage:el.dataset.testid,function:el.dataset.function,height:el.getBoundingClientRect().height,position:getComputedStyle(el).position,over:[...el.querySelectorAll('*')].filter(e=>e.scrollWidth>e.clientWidth+1&&e.clientWidth>0).map(e=>e.className),codeExtra:pre.getBoundingClientRect().bottom-code.getBoundingClientRect().bottom,notesExtra:ex.scrollHeight-ex.clientHeight,tabsExtra:tabs.scrollHeight-tabs.clientHeight,lines:[...el.querySelectorAll('.sg-code-line')].map(l=>({n:l.dataset.line,text:l.querySelector('.sg-line-content').textContent})),href:el.querySelector('footer a').href}});
   assert(!info.over.length,JSON.stringify({width,lang,theme,ch,...info}));assert(info.codeExtra<=1,JSON.stringify({width,lang,theme,ch,...info}));assert(info.notesExtra<=1&&info.tabsExtra<=1,JSON.stringify({width,lang,theme,ch,...info}));assert(!['sticky','fixed'].includes(info.position));assert(info.lines.length<=14);assert(info.href.includes('7ae368ef'));heights.push(info.height);await panel.locator('summary').click();assert(await panel.locator('details').getAttribute('open')!==null);await panel.locator('summary').click();assert.equal(await panel.locator('details').getAttribute('open'),null);
  }
 }
 if(width>1150)assert(Math.max(...heights)-Math.min(...heights)<1,'uniform desktop panels');
 assert.equal(await p.locator('.katex-error').count(),0);assert.equal(await p.locator('.sg-knowledge-group').count(),3);
 // Same-chapter links preserve the inspected head/pair and scroll to the actual target.
 if(width===1440&&lang==='zh'&&theme==='light'){
 if(ch==='attention')await p.getByTestId('attention-head-1').click();else{await p.getByTestId('attention-rope-head').selectOption('1');await p.getByTestId('rope-pair-3').click();}
 const links=p.locator('.sg-knowledge-layout>nav>a');
 for(let i=0;i<await links.count();i++){
 const link=links.nth(i),href=await link.getAttribute('href');if(!href.startsWith('#'+ch+'?'))continue;
 await link.click();const anchor=new URLSearchParams(href.split('?')[1]).get('section');
 const top=await p.locator(`[data-section-anchor="${anchor}"]`).evaluate(el=>el.getBoundingClientRect().top);assert(top>=0&&top<250,'concept target visible');
 if(ch==='attention')assert.equal(await p.getByTestId('attention-head-1').getAttribute('aria-pressed'),'true');else{assert.equal(await p.getByTestId('attention-rope-head').inputValue(),'1');assert.equal(await p.getByTestId('rope-pair-3').getAttribute('aria-pressed'),'true');}
 }
 if(ch==='attention'){await p.locator('.sg-knowledge-layout>nav>a[href^="#rope?"]').click();await p.waitForSelector('[data-section-anchor="rope-calculation"]');await p.goto('http://127.0.0.1:5174/#attention');await p.waitForSelector('.sg-ide');}
 }
 const docOverflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert(docOverflow<=1);
 // Verify the editor stays attached to its section while the document scrolls.
 await p.evaluate(()=>scrollTo(0,0));const y0=await panels.first().evaluate(el=>el.getBoundingClientRect().top);await p.evaluate(()=>scrollTo(0,200));const y1=await panels.first().evaluate(el=>el.getBoundingClientRect().top);assert(Math.abs(y0-y1-200)<2);
 await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:dir+`${width}-${lang}-${theme}-${ch}.png`});
 observations.push({width,lang,theme,chapter:ch,panels:await panels.count(),heights:[Math.min(...heights),Math.max(...heights)]});
 }
 await p.close();console.log('PASS',width,lang,theme);
}
assert.deepEqual(errors,[]);fs.writeFileSync(dir+'results.json',JSON.stringify({startedAt,finishedAt:new Date().toISOString(),errors,observations},null,2));await b.close();
