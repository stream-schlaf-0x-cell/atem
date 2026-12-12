const assert=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'..'),origin='https://tonglen-test.invalid';
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl']});
 try{
  for(const size of [{width:390,height:844},{width:740,height:360}]){
   const page=await browser.newPage({locale:'fr-FR',viewport:size,reducedMotion:'reduce'}),errors=[],external=[];
   page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
   await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.push(u.origin);return r.abort();}
     return r.fulfill({path:path.join(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname)),...(u.pathname==='/'?{contentType:'text/html; charset=utf-8'}:{})});});
   await page.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')};});
   await page.goto(origin);await page.waitForFunction(()=>window.app);
   const text=id=>page.locator(id).textContent(),choose=l=>page.locator('#app-language').selectOption(l);
   assert.equal(await text('#startBtn'),'Begin');
   assert.match(await page.title(),/breath/i);
   const originals=['Bloom','Spiral','Tunnel','Veil','Orbit','Cathedral','Mandala','Aurora','Mist','Light','Wave','Lines','Emptiness','Aura'];
   const shapes=await page.locator('.xy-tl option').allTextContents();
   assert.equal(shapes.length,35);assert.deepEqual(shapes.slice(0,14),originals);
   assert.deepEqual(shapes.slice(14),['Tidal Glass','Thermal','Ember Sail','Strata','Twin Galaxies','Vortex Ring','Field Lines','Eclipse','Lightwell','Dust Dune','Prism','Caustics','Möbius Silk','Chladni Plate','Folded Star','Quasicrystal','Liquid Glass','Deep Current','Polar Light','Interference','Nebula']);
   assert.equal(await text('#family-group option:last-child'),'Light currents');
   assert.equal(await page.getByRole('combobox',{name:'Sound / music',exact:true}).count(),1);
   await page.getByRole('button',{name:'About Tonglen',exact:true}).focus();await page.keyboard.press('Enter');
   assert.match(await text('.intro-text'),/Breathe in as the shape opens/);
   await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement.id),'app-language');
   await choose('de');assert.equal(await text('#startBtn'),'Beginnen');
   assert.equal(await text('#family-group option:last-child'),'Lichtströme');
   assert.deepEqual((await page.locator('.xy-tl option').allTextContents()).slice(30),['Flüssigglas','Tiefsee','Polarlicht','Interferenz','Sternennebel']);assert.equal(await page.locator('html').getAttribute('lang'),'de');
   await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.id),'info-toggle-btn');
   for(const opener of ['open-music-settings','info-toggle-btn']){
    for(const close of ['Escape','dismiss']){
     await page.locator('#'+opener).focus();await page.keyboard.press('Enter');
     if(close==='Escape')await page.keyboard.press('Escape');
     else await page.locator('.info-dismiss').press('Enter');
     assert.equal(await page.evaluate(()=>document.activeElement.id),opener,'Return focus after '+close+' from '+opener);
    }
   }
   // Touch activation need not focus the launcher (Safari). Test that activeElement is not used as the opener.
   await page.locator('#startBtn').focus();await page.locator('#open-music-settings').dispatchEvent('click');
   await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.id),'open-music-settings');
   await page.keyboard.press('Enter');await page.locator('#open-music-settings').evaluate(el=>el.hidden=true);
   await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>document.activeElement.id),'info-toggle-btn');
   await page.reload();await page.waitForFunction(()=>window.app);assert.equal(await text('#startBtn'),'Beginnen');
   assert.equal(await text('#breath-presets button:first-child'),'5,5 : 5,5');
   await page.locator('#soundSelect').selectOption('none');await page.locator('#startBtn').click();
   await page.waitForFunction(()=>app.isRunning && document.querySelector('#instruction').textContent==='Einatmen');
   await page.evaluate(()=>{window.before={signal:app.abortCtrl.signal,seed:app.visualRecipe.seed,started:app.startTime,drive:app.evolveActive};});
   await page.locator('#info-toggle-btn').click();await choose('en');
   assert.match(await text('#instruction'),/^Breathe (in|out)$/);
   assert.equal(await page.locator('#preset-display .pd-num').first().textContent(),'5.5');
   assert.equal(await page.locator('#session-timer').evaluate(el=>getComputedStyle(el,'::after').content),'"TIME"');
   await page.locator('#music-resonance summary').click();await page.locator('#music-source').selectOption('mic');
   await page.waitForFunction(()=>app.musicResonance.state==='denied');
   assert.match(await text('#music-status'),/denied/);await choose('de');assert.match(await text('#music-status'),/nicht freigegeben/);
   assert.ok(await page.evaluate(()=>app.isRunning && app.visualRecipe.seed===before.seed && app.abortCtrl.signal===before.signal && app.evolveActive===before.drive && app.startTime===before.started));
   await page.evaluate(()=>app.toggleReverse());assert.match(await text('.intro-text'),/ein, wenn sich die Form sammelt/);
   await page.keyboard.press('Escape');await page.locator('#stop-float').click();
   await page.locator('#slowing-settings summary').click();await page.locator('#slowing-start').fill('5.5');
   await page.locator('#startBtn').click();await page.waitForFunction(()=>app.slowingSession?.lastPhase>=0);
   await page.evaluate(()=>{app.pauseSlowingBreath();window.paused=app.slowingSession.clock;window.elapsed=paused.elapsed;});
   await page.locator('#info-toggle-btn').click();await choose('en');
   assert.equal(await text('#instruction'),'Paused');assert.equal(await text('#slowing-resume'),'Resume');
   assert.equal(await page.locator('#preset-display .pd-num').first().textContent(),'5.5');
   assert.match(await text('.intro-text'),/Breathe in as the shape gathers/);
   assert.ok(await page.evaluate(()=>app.slowingSession.clock===paused&&paused.elapsed===elapsed));
   await page.keyboard.press('Escape');await page.locator('#slowing-resume').click();
   await page.waitForFunction(()=>app.slowingSession?.status==='running');await page.locator('#stop-float').click();
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await page.close();
  }
  console.log('Language: short/tall, keyboard, fallback, live round trip, catalog, reverse and denied mic passed.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
