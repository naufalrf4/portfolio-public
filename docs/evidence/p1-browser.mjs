import assert from 'node:assert/strict';
import { readFile,writeFile } from 'node:fs/promises';
import { launch,profile,diagnostics,load,sizes,suite } from './browser.mjs';

const browser=await launch();
const results={browser:browser.version(),sizes:[],issues:[]};
const snapshot=await readFile(new URL('../p1-check.js',import.meta.url),'utf8');
const save=async()=>writeFile(process.env.REPORT||'docs/p1/checks.json',JSON.stringify(results,null,2)+'\n');
try{
  for(const [w,h] of sizes){
    const context=await browser.newContext(profile(w,h));
    const page=await context.newPage();
    diagnostics(page,results.issues);
    await load(page);
    const config=await page.evaluate(async()=>await(await fetch('/api/session')).json());
    assert.ok(!config.live&&!config.reads,'Use local snapshot mode, no CMS reads');
    await page.waitForTimeout(950);
    const hero=await suite(page,'hero');
    const routes=await page.evaluate(snapshot);
    await load(page);
    const game=await suite(page,'game');
    const checks=[hero,routes,game];
    for(const check of checks)assert.deepEqual([check.width,check.height],[w,h]);
    results.sizes.push({hero,routes,game});
    console.log(w,h,checks.reduce((s,r)=>s+r.assertions,0),checks.flatMap(r=>r.failed),results.issues.length);
    await context.close();
    await save();
  }
  const final=await browser.newPage(profile(1280,800));
  diagnostics(final,results.issues);
  for(const mode of ['lifecycle','loss']){
    await load(final,'/?hero-check='+mode);
    results[mode]=await suite(final,'hero');
    console.log(mode,results[mode].failed);
  }
  await save();
  const checks=[...results.sizes.flatMap(obj=>Object.values(obj)),results.lifecycle,results.loss];
  assert.deepEqual(checks.flatMap(x=>x.failed),[]);
  assert.deepEqual(results.issues,[]);
  console.log('Passed',checks.reduce((sum,r)=>sum+r.assertions,0),'browser assertions');
}finally{await browser.close();}

