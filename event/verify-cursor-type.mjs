import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'msedge',headless:true});
const page = await browser.newPage({viewport:{width:1280,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try {
 await page.goto('http://localhost:4173/event/',{waitUntil:'networkidle'});
 const section=page.locator('.cursor-type');
 await section.scrollIntoViewIfNeeded();await page.waitForTimeout(200);
 const circles=page.locator('.cursor-type-shape');
 const before=await circles.first().evaluate(el=>el.style.transform);
 const box=await section.boundingBox();await page.mouse.move(box.x+box.width*.75,box.y+box.height*.4);
 await page.waitForTimeout(450);
 const after=await circles.first().evaluate(el=>el.style.transform);assert.notEqual(before,after);
 await section.screenshot({path:'cursor-type-preview.png'});
 await page.emulateMedia({reducedMotion:'reduce'});await page.waitForTimeout(100);
 const still=await circles.first().evaluate(el=>el.style.transform);
 await page.mouse.move(box.x+30,box.y+50);await page.waitForTimeout(200);
 assert.equal(await circles.first().evaluate(el=>el.style.transform),still);
 for(const width of [320,390,768]){
  await page.setViewportSize({width,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: text mask follows mouse, reduced-motion static fallback, three responsive widths, no runtime errors.');
}finally{await browser.close();}
