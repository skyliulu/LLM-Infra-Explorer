import fs from 'node:fs';import assert from 'node:assert/strict';import{chromium}from'/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const dir='docs/module-runs/attention/unified-stage/',b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true}),errors=[],startedAt=new Date().toISOString();
for(const [width,lang,theme]of [[1440,'zh','dark'],[768,'en','light'],[390,'en','dark'],[320,'zh','light']]){
 const p=await b.newPage({viewport:{width,height:1000}});p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(({lang,theme})=>{localStorage.setItem('llm-infra.language',lang);localStorage.setItem('infra-explorer-theme',theme)},{lang,theme});
 for(const ch of ['attention','rope']){
 await p.goto('http://127.0.0.1:4184/#'+ch);await p.waitForSelector('.sg-knowledge-group');assert.equal(await p.locator('.sg-knowledge-group').count(),3);assert.equal(await p.locator('.sg-ide').count(),3);assert.equal(await p.locator('.katex-error').count(),0);
 const group=p.getByTestId(ch==='attention'?'knowledge-group-attention':'knowledge-group-apply');await group.screenshot({path:dir+`production-${width}-${lang}-${theme}-${ch}.png`,style:'.site-header{visibility:hidden!important}'});
 await group.locator('.sg-ide summary').click();assert(await group.locator('.sg-ide details').getAttribute('open')!==null);await group.locator('.sg-ide summary').click();assert.equal(await group.locator('.sg-ide details').getAttribute('open'),null);
 assert.equal(await group.locator('.sg-stage-knowledge>section').count(),ch==='attention'?5:1);const icon=await p.locator('.chapter-title-icon').getAttribute('class');assert(icon.includes(ch==='attention'?'lucide-combine':'lucide-rotate-cw'));if(ch==='attention'){await p.getByTestId('attention-head-1').click();await p.getByTestId('attention-values').selectOption('alternate');assert.equal(await p.getByTestId('attention-head-1').getAttribute('aria-pressed'),'true');}else{await p.getByTestId('attention-rope-query').selectOption('2');assert.equal(await p.getByTestId('attention-rope-query').inputValue(),'2');}
 }
 await p.close();
}
assert.deepEqual(errors,[]);fs.writeFileSync(dir+'production-results.json',JSON.stringify({startedAt,finishedAt:new Date().toISOString(),errors,cases:8,checks:['production routes and3 groups each','code snippets and scope open/close','concept links','actual theme screenshots']},null,2));await b.close();console.log('PASS production:8 route/viewport/language/theme cases.');
