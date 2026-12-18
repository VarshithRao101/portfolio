import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage({viewport:{width:1280,height:900}});
 await page.goto('http://localhost:4173/event/',{waitUntil:'networkidle'});
 await page.mouse.move(300,260);await page.mouse.move(430,290,{steps:8});await page.waitForTimeout(60);
 assert(await page.locator('.workshop-trail').evaluate(el=>{const d=el.getContext('2d').getImageData(0,0,el.width,el.height).data;return d.some((v,i)=>i%4===3&&v>0);}), 'Trail should draw');
 await page.locator('.motion-toggle').click();
 assert.equal(await page.locator('.workshop-trail').evaluate(el=>getComputedStyle(el).display),'none');
 await page.locator('.motion-toggle').click();
 await page.evaluate(()=>scrollTo(0,400));await page.waitForTimeout(100);
 assert(await page.locator('.flight-stage').evaluate(el=>parseFloat(el.style.getPropertyValue('--scroll-shift'))<0));
 for (const file of ['index.html','school.html','college.html','programme.html','visit.html']) {
  await page.goto(`http://localhost:4173/event/${file}`,{waitUntil:'networkidle'});
  await page.mouse.move(200,250);await page.mouse.move(700,400,{steps:5});await page.waitForTimeout(150);
  assert.equal(await page.locator('.workshop-pointer-field i').count(),3);
  assert(await page.locator('.workshop-pointer-field').evaluate(el=>el.classList.contains('is-visible')));
  assert.equal(await page.locator('.workshop-pointer-field').evaluate(el=>getComputedStyle(el).pointerEvents),'none');
  await page.locator('.motion-toggle').click();
  assert.equal(await page.locator('.workshop-pointer-field').evaluate(el=>getComputedStyle(el).display),'none');
 }
 const touch=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const mobile=await touch.newPage();await mobile.goto('http://localhost:4173/',{waitUntil:'domcontentloaded'});await mobile.waitForFunction(()=>!!window.trntbeeSphereHero);
 assert.equal(await mobile.locator('.bee-journey.sh-enabled').count(),0,'Reduced motion on a phone should remove the pinned track');
 assert.equal(await mobile.locator('.sphere-hero.sh-fallback').count(),1);
 console.log('PASS: workshop trail, pause, scroll-linked movement, mobile reduced-motion fallback.');
}finally{await browser.close();}
