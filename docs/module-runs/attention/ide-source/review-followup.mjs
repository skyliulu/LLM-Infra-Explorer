import {chromium} from '/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {writeFile} from 'node:fs/promises';
const folder=new URL('.',import.meta.url).pathname;
const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true}),out=[];
for(const width of [390,768,1140,1280]){
 const p=await b.newPage({viewport:{width,height:900}});await p.addInitScript(()=>{localStorage.setItem('llm-infra.language','en');localStorage.setItem('infra-explorer-theme','dark')});
 await p.goto('http://127.0.0.1:5174/#attention');await p.getByTestId('source-ide-scale').waitFor();
 if(width===390){await p.locator('#site-menu').click();await p.screenshot({path:`${folder}review-mobile-drawer.png`});out.push({branch:'drawer',visible:await p.locator('#chapter-sidebar').isVisible(),groups:await p.locator('#chapter-sidebar nav>section').evaluateAll(es=>es.map(e=>({name:e.getAttribute('aria-label'),text:e.textContent}))) });await p.keyboard.press('Escape');}
 const ide=p.getByTestId('source-ide-scale');
 for(const tab of await ide.locator('.sg-ide-tabs button').all()){
  await tab.click();await ide.scrollIntoViewIfNeeded();
  out.push({width,branch:'code-active-visibility',function:await ide.getAttribute('data-function'),metrics:await ide.evaluate(el=>{const s=el.querySelector('.sg-ide-code'),a=el.querySelector('[data-active=true]'),sr=s.getBoundingClientRect(),ar=a.getBoundingClientRect();return{scrollTop:s.scrollTop,scrollerOffset:s.offsetTop,activeOffset:a.offsetTop,activeLine:a.dataset.line,visible:ar.top>=sr.top&&ar.bottom<=sr.bottom}})});
 }
 await p.screenshot({path:`${folder}review-${width}-active-code-viewport.png`});
 await p.close();
}
const p=await b.newPage({viewport:{width:1440,height:900}});await p.addInitScript(()=>localStorage.setItem('llm-infra.language','en'));
const old={v:1,values:{'Attention.config':{query:2,causal:false,rope:true,scaled:false,input:'contrast',values:'alternate',shift:7},'RoPE.config':{x:3,y:2,angle:30,position:1,gap:2,shift:3,content:'aligned',distance:6283,attentionRoPE:false,attentionContent:'mixed'}}};
await p.goto(`http://127.0.0.1:5174/#attention?section=attention-rope-calculation&setup=${encodeURIComponent(JSON.stringify(old))}`);await p.getByTestId('rope-calculation').waitFor();
out.push({branch:'legacy-combined-rope',hash:await p.evaluate(()=>location.hash),projection:{query:await p.getByTestId('attention-rope-query').inputValue(),input:await p.getByTestId('rope-projection-input').inputValue(),shift:await p.getByTestId('attention-rope-shift').inputValue()},distance:await p.getByTestId('rope-distance-number').inputValue(),targetTop:await p.locator('[data-section-anchor=rope-calculation]').evaluate(e=>e.getBoundingClientRect().top)});
await p.getByTestId('attention-rope-query').selectOption('3');await p.locator('#chapter-sidebar nav a[href="#attention"]').click();await p.getByTestId('attention-workbench').waitFor();
out.push({branch:'legacy-return-attention',query2:await p.getByTestId('attention-query-2').getAttribute('aria-pressed'),input:await p.getByTestId('attention-input').inputValue(),values:await p.getByTestId('attention-values').inputValue(),causal:await p.getByTestId('attention-causal').isChecked(),rope:await p.getByTestId('attention-rope').isChecked(),scaled:await p.getByTestId('attention-scaled').isChecked(),shift:await p.getByTestId('attention-shift').inputValue()});
await p.locator('#chapter-sidebar nav a[href="#rope"]').click();await p.getByTestId('rope-calculation').waitFor();out.push({branch:'separate-config-return',ropeQuery:await p.getByTestId('attention-rope-query').inputValue()});
await p.close();await b.close();await writeFile(`${folder}review-followup.json`,JSON.stringify(out,null,2));console.log(JSON.stringify(out));
