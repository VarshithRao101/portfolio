import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({channel:'msedge',headless:true});
const page = await browser.newPage({viewport:{width:1440,height:960}});
const errors=[];page.on('pageerror',error=>errors.push(error.message));
try {
 let count=0;
 for(const file of ['index.html','school.html','college.html','programme.html','visit.html']) {
  await page.goto(`http://localhost:4173/event/${file}`,{waitUntil:'networkidle'});
  const images=page.locator('.workshop-picture img');
  assert.equal(await images.count(),file==='index.html'?6:3);
  for(const img of await images.all()) {
   await img.scrollIntoViewIfNeeded();
   await img.evaluate(el=>el.decode());
   assert(await img.evaluate(el=>el.naturalWidth>0&&el.alt.length>10&&el.loading==='lazy'));
   count++;
  }
  await page.setViewportSize({width:360,height:800});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),file+' mobile overflow');
  await page.setViewportSize({width:1440,height:960});
 }
 await page.goto('http://localhost:4173/event/',{waitUntil:'networkidle'});
 await page.locator('.workshop-gallery').scrollIntoViewIfNeeded();
 await page.locator('.workshop-picture img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
 await page.screenshot({path:'gallery-desktop.png'});
 await page.locator('.workshop-gallery').screenshot({path:'gallery-review.png'});
 assert.deepEqual(errors,[]);
 console.log(`PASS: ${count} image placements loaded, alt/lazy attributes, five mobile layouts, no runtime errors.`);
} finally {await browser.close();}
