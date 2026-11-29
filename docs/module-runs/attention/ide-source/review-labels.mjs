import {chromium} from '/Users/carintimber/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
import {writeFile} from 'node:fs/promises';
const folder=new URL('.',import.meta.url).pathname,out=[];
const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
for(const[width,theme]of [[1440,'light'],[1440,'dark'],[390,'dark']]){
 const p=await b.newPage({viewport:{width,height:1000}});await p.addInitScript(theme=>{localStorage.setItem('llm-infra.language','en');localStorage.setItem('infra-explorer-theme',theme)},theme);await p.goto('http://127.0.0.1:5174/#rope');
 for(const distance of [0,6,63]){
  await p.getByTestId(`rope-distance-${distance}`).click();
  const section=p.getByTestId('rope-frequencies');await section.locator('.rope-frequency').first().screenshot({path:`${folder}review-labels-${width}-${theme}-${distance}.png`});
  out.push({width,theme,distance,labels:await section.locator('.rope-frequency').first().locator('.rope-vector').evaluateAll(es=>es.map(e=>({class:e.getAttribute('class'),label:e.querySelector('text')?.textContent,color:getComputedStyle(e.querySelector('text')).fill,point:[...e.querySelectorAll('line')].map(l=>({class:l.getAttribute('class'),x1:l.getAttribute('x1'),y1:l.getAttribute('y1'),x2:l.getAttribute('x2'),y2:l.getAttribute('y2'),width:getComputedStyle(l).strokeWidth,dash:getComputedStyle(l).strokeDasharray}))})))});
 }
 await p.close();
}
await b.close();await writeFile(`${folder}review-labels.json`,JSON.stringify(out,null,2));console.log('Rechecked Q/K labels at0/6/63 in Light/Dark and mobile.');
