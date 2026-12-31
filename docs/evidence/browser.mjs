// Use an existing browser installation, keeping Playwright out of the Pages build.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const { chromium }=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
export const origin=process.env.GAME_ORIGIN||'http://127.0.0.1:4192';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname),'Use a loopback game with writes off');
export const sizes=[[1440,900],[1280,800],[768,1024],[390,844],[360,800],[844,390],[320,640]];
export async function launch(){
  const args=process.env.USE_NATIVE_GL==='1'?['--enable-gpu','--use-angle=gl','--ozone-platform=x11','--disable-software-rasterizer']:['--enable-unsafe-swiftshader'];
  return chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args});
}
export function profile(width,height){
  const mobile=width<=820||height<=480;
  return {viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?2:1,locale:'en-GB',timezoneId:'America/New_York'};
}
export async function load(page,path='/'){
  await page.goto(origin+path,{waitUntil:'domcontentloaded'});
  await page.waitForSelector('#world.live canvas[data-frames]',{timeout:20000});
  await page.evaluate(()=>document.fonts.ready);
}
export async function suite(page,name){
  return page.evaluate(await readFile(new URL('../p1-'+name+'-check.js',import.meta.url),'utf8'));
}
export function diagnostics(page,issues){
  page.on('pageerror',e=>issues.push(e.message.slice(0,200)));
  page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,190));});
  page.on('response',r=>{if(r.status()>=400)issues.push(new URL(r.url()).pathname+' '+r.status());});
}

