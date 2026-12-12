import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const browser=await chromium.launch({channel:'msedge',headless:true});
const page=await browser.newPage({viewport:{width:1440,height:960}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
try{
 await page.goto('http://localhost:4173/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!window.trntbeeSphereHero);
 await page.waitForTimeout(3000);
 assert.equal(await page.locator('.sh-sync,.sh-feed-card,.sh-latency,.sh-throughput').count(),0,'Demo cards removed');
 assert.equal(await page.locator('.sh-outline').textContent(),'TRNT BEE');
 for(const width of [320,360,390,480,600,768,820,1000,1100,1440]){
  await page.setViewportSize({width,height:960});await page.waitForTimeout(150);
  const checks=await page.locator('.sphere-hero').evaluate(root=>{
   const r=root.getBoundingClientRect();
   return [...root.querySelectorAll('.sh-top,.sh-copy,.sh-sync,.sh-feed-card,.sh-pitch,.sh-latency,.sh-throughput,.sh-sections')].map(el=>{
    const b=el.getBoundingClientRect();return {name:el.className,ok:b.width>0&&b.left>=r.left-1&&b.right<=r.right+1&&b.bottom<=r.bottom+1,overflow:el.scrollWidth>el.clientWidth+2};
   });
  });
  assert(checks.every(c=>c.ok&&!c.overflow),`${width}: ${JSON.stringify(checks.filter(c=>!c.ok||c.overflow))}`);
 }
 await page.screenshot({path:'main-hero-desktop.png'});
 await page.mouse.move(800,350);await page.waitForTimeout(250);
 assert(await page.locator('.sphere-hero').evaluate(el=>el.classList.contains('sh-pointer')));
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'main-hero-mobile.png',fullPage:false});
 await page.emulateMedia({reducedMotion:'reduce'});await page.mouse.move(0,0);await page.waitForTimeout(3500);
 const first=await page.locator('.sh-canvas').screenshot();await page.waitForTimeout(150);const second=await page.locator('.sh-canvas').screenshot();
 assert(first.equals(second),'Reduced-motion sphere should be still after pointer settles');
 await page.evaluate(()=>window.trntbeeSphereHero.destroy());
 assert(!await page.locator('body').evaluate(el=>el.classList.contains('sphere-pointer')));
 assert.deepEqual(errors,[]);
 console.log('PASS: all 10 hero widths, pointer, reduced motion, destroy, no browser runtime errors.');
}finally{await browser.close();}
