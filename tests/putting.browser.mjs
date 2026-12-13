// Uses an existing Playwright/Chrome installation; never downloads a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE?pathToFileURL(resolve(process.env.PLAYWRIGHT_MODULE,'index.mjs')).href:'playwright');
fs.mkdirSync('.qa',{recursive:true});
(async()=>{
 const server=await chromium.launchServer({executablePath:process.env.CHROME_PATH,headless:true,timeout:30000});
 const watchdog=setTimeout(()=>{server.process().kill();console.error('Browser QA 300-second hard limit.');process.exit(1);},300000);
 const browser=await chromium.connect(server.wsEndpoint());const errors=[],checks=[];
 let page;
 const shot=async name=>page.screenshot({path:'.qa/'+name+'.png',animations:'disabled',timeout:30000});
 const status=()=>page.locator('.putting-status');
 const waitStatus=async text=>status().filter({hasText:text}).waitFor({timeout:25000});
 async function enter(viewport,mobile=false){
  const context=await browser.newContext({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('wh-options-v1',JSON.stringify({quality:'performance'})));
  await page.goto(process.env.PUTTING_PREVIEW_URL||'http://127.0.0.1:4178/',{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>document.querySelector('[aria-label="Modes and gestures"]')?.disabled===false,{},{timeout:90000});
  await page.getByRole('button',{name:'Modes and gestures',exact:true}).click();
  await page.getByRole('button',{name:/Visit putting practice/}).click();
  await page.getByRole('button',{name:'Explore Play putting practice',exact:true}).click();
  await page.getByRole('region',{name:'Putting practice'}).waitFor();
  return context;
 }
 try{
  let context=await enter({width:1024,height:768});
  await page.getByRole('button',{name:'Exit putting',exact:true}).focus();await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('aria-label')),'Putting starting position','Tab reaches native controls');
  await shot('putting-final-desktop-ready');
  await page.getByRole('slider',{name:'Putting power'}).focus();for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');
  await page.locator('canvas').first().focus();await page.keyboard.press('Space');await waitStatus('Ball rolling');
  await page.getByRole('button',{name:'Pause',exact:true}).click();await waitStatus('Paused');
  const distance=await page.locator('.putting-score').innerText();await page.waitForTimeout(350);assert.equal(await page.locator('.putting-score').innerText(),distance);
  await shot('putting-final-desktop-paused');
  await page.getByRole('button',{name:'Resume',exact:true}).click();await page.getByRole('button',{name:'Replay',exact:true}).waitFor({timeout:25000});
  assert.match(await status().innerText(),/Hole in one! 1 stroke/);await shot('putting-final-desktop-holed');checks.push('Keyboard power/Space shot, visible roll, pause/resume and one-stroke cup capture');
  await page.getByRole('button',{name:'Replay',exact:true}).click();await page.getByRole('slider',{name:'Putting power'}).press('End');await page.getByRole('button',{name:'Putt',exact:true}).dblclick();await waitStatus('fringe');assert.match(await page.locator('.putting-score').innerText(),/1 stroke/);checks.push('Fast shot passes cup, stops at fringe, repeated click counts once');
  await page.getByRole('button',{name:'Reset',exact:true}).click();await page.getByRole('combobox',{name:'Putting starting position'}).selectOption('1');await shot('putting-final-desktop-across');
  await page.locator('canvas').first().focus();await page.keyboard.press('Escape');await page.getByRole('button',{name:'Explore Play putting practice',exact:true}).waitFor();
  await page.getByRole('button',{name:'Explore Play putting practice',exact:true}).click();assert.match(await page.locator('.putting-score').innerText(),/0 strokes/);await page.getByRole('button',{name:'Exit putting',exact:true}).click();checks.push('Replay/reset, alternate start, Escape exit, re-entry and walking UI restored');
  await context.close();context=await enter({width:390,height:844},true);
  await shot('putting-final-phone-ready');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
  const cdp=await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:260,y:220}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:100,y:230}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
  assert.match(await page.locator('.putting-score').innerText(),/0 strokes/);await page.touchscreen.tap(280,240);assert.match(await page.locator('.putting-score').innerText(),/0 strokes/);
  await page.getByRole('button',{name:'Reset',exact:true}).tap();
  const power=await page.getByRole('slider',{name:'Putting power'}).boundingBox();await page.touchscreen.tap(power.x+power.width*.45,power.y+power.height/2);
  await page.getByRole('button',{name:'Putt',exact:true}).tap();await page.getByRole('button',{name:'Replay',exact:true}).waitFor({timeout:25000});await shot('putting-final-phone-holed');
  checks.push('390x844: touch aim/cancel, touch power and putt, cup capture, no horizontal overflow');
  await page.getByRole('button',{name:'Replay',exact:true}).tap();await page.getByRole('combobox',{name:'Putting starting position'}).selectOption('1');
  await page.setViewportSize({width:844,height:390});await shot('putting-final-phone-landscape');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),844);checks.push('844x390 landscape alternate start and scrollable controls');
  await page.getByRole('button',{name:'Exit putting',exact:true}).tap();await page.getByRole('button',{name:'Jump',exact:true}).waitFor();
  assert.deepEqual(errors,[]);console.log(JSON.stringify({checks,errors},null,2));fs.writeFileSync('.qa/putting-browser-results.json',JSON.stringify({checks,errors},null,2));
 }catch(e){console.error(e);if(page)await shot('putting-final-failure').catch(()=>{});process.exitCode=1;}
 finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,5000))]);server.process().kill();clearTimeout(watchdog);}
})().catch(e=>{console.error(e);process.exitCode=1;});
