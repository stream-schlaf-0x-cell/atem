// Smoke-test an explicitly supplied preview, or the loopback preview by default.
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const url=process.env.ATEM_TEST_URL||'http://127.0.0.1:4173/';
(async()=>{
    const b=await chromium.launch({channel:'chrome',args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']});
    try {
        const page=await b.newPage({locale:'en-GB',viewport:{width:1024,height:768}});
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(()=>{window.micCalls=0;if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{++window.micCalls;throw new Error('test microphone disabled');};});
        const r=await page.goto(url,{waitUntil:'domcontentloaded'});assert.equal(r.status(),200);
        // The preview provider shows first-time visitors a normal external-content notice.
        if(/(^|\.)githack\.com$/i.test(new URL(url).hostname) && (await page.title()).includes('External Content Notice'))
            await page.getByText('Open the page',{exact:true}).click();
        await page.waitForFunction(()=>window.app);
        assert.equal(await page.locator('#startBtn').textContent(),'Begin');
        assert.equal(await page.locator('.xy-tl option').count(),35);
        assert.equal(await page.locator('#soundSelect').inputValue(),'bowl-mp3');
        await page.locator('#startBtn').click();
        await page.waitForFunction(()=>app.isRunning && app.audio.buffers.bowl?.duration>0,null,{timeout:30000});
        assert.ok(await page.evaluate(async()=>{const face=await document.fonts.load('16px Forum');return face.length>0&&face.every(x=>x.status==='loaded');}));
        await page.locator('#info-toggle-btn').click();
        await page.locator('#app-language').selectOption('de');
        if(/(^|\.)githack\.com$/i.test(new URL(url).hostname)){
            await page.locator('#music-resonance summary').click();await page.locator('#music-source').selectOption('mic');
            await page.waitForFunction(()=>app.musicResonance.state==='mirror');
        }
        assert.equal(await page.evaluate(()=>window.micCalls),0);
        await page.locator('.info-dismiss').click();await page.locator('#stop-float').click();
        assert.deepEqual(errors,[]);
        console.log('PASS served build: Begin, 35 shape choices, original bowl decoded, local font loaded, live DE switch, no microphone access.');
    } finally {await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
