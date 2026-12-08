// Real Web Audio graph, generated local percussion. The microphone is synthetic; never request a host mic.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(__dirname,'..'),origin='https://resonanz-test.invalid';
function track(){
    const rate=22050,n=rate*15,buf=Buffer.alloc(44+2*n);
    buf.write('RIFF');buf.writeUInt32LE(buf.length-8,4);buf.write('WAVEfmt ',8);
    buf.writeUInt32LE(16,16);buf.writeUInt16LE(1,20);buf.writeUInt16LE(1,22);buf.writeUInt32LE(rate,24);
    buf.writeUInt32LE(rate*2,28);buf.writeUInt16LE(2,32);buf.writeUInt16LE(16,34);buf.write('data',36);buf.writeUInt32LE(2*n,40);
    for(let i=0;i<n;i++){const t=i/rate%0.625;
        const x=Math.exp(-18*t)*(.44*Math.sin(2*Math.PI*114*t)+.18*Math.sin(2*Math.PI*932*t)+.16*Math.sin(2*Math.PI*3632*t));
        buf.writeInt16LE(Math.round(x*32600),44+i*2);}
    return buf;
}
(async()=>{
    const browser=await chromium.launch({channel:'chrome',args:['--disable-webgl','--autoplay-policy=no-user-gesture-required']});
    try {
        const page=await browser.newPage({locale:'de-DE',viewport:{width:950,height:720}});
        page.setDefaultTimeout(5000);
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.addInitScript(()=>{
            window.micCalls=0;
            navigator.mediaDevices.getUserMedia=async()=>{
                window.micCalls++;
                if(window.denyTestMic)throw new DOMException('Denied','NotAllowedError');
                const ctx=window.app.audio.ctx,d=ctx.createMediaStreamDestination();
                window.testTrack=d.stream.getAudioTracks()[0];
                if(window.holdTestMic)await new Promise(r=>window.resolveTestMic=r);
                return d.stream;
            };
        });
        await page.route(origin+'/**',route=>route.request().url()===origin+'/' ?
            route.fulfill({path:path.join(root,'index.html'),contentType:'text/html; charset=utf-8'}): route.abort());
        await page.goto(origin+'/');await page.waitForFunction(()=>window.app);
        assert.equal(await page.evaluate(()=>window.micCalls),0);
        await page.locator('#audioFileInput').setInputFiles({name:'Pulse 96.wav',mimeType:'audio/wav',buffer:track()});
        await page.locator('#open-music-settings').click();
        await page.locator('#music-source').selectOption('app');
        await page.locator('.info-dismiss').click();
        await page.locator('#startBtn').click();
        await page.waitForFunction(()=>window.app.musicResonance?.tracker?.locked,null,{timeout:15000});
        assert.ok(Math.abs((await page.evaluate(()=>60/app.musicResonance.tracker.period))-96)<3);
        assert.ok((await page.evaluate(()=>app.musicResonance.material.energy))>.035);
        await page.locator('#info-toggle-btn').click();
        await page.locator('#music-link').click();
        assert.equal(await page.evaluate(()=>app.musicResonance.pace.active),true);
        await page.locator('#music-source').selectOption('off');
        assert.equal(await page.evaluate(()=>app.musicResonance.pace.active),false);
        await page.evaluate(()=>window.holdTestMic=true);
        await page.locator('#music-source').selectOption('mic');await page.waitForFunction(()=>!!window.resolveTestMic);
        await page.locator('#music-source').selectOption('off');await page.evaluate(()=>window.resolveTestMic());
        await page.waitForFunction(()=>window.testTrack.readyState==='ended');assert.equal(await page.locator('#music-mic-badge').isVisible(),false);
        await page.evaluate(()=>{window.holdTestMic=false;window.denyTestMic=true;});
        await page.locator('#music-source').selectOption('mic');
        await page.waitForFunction(()=>app.musicResonance.state==='denied');
        assert.equal(await page.evaluate(()=>app.isRunning),true);
        await page.evaluate(()=>window.denyTestMic=false);
        await page.locator('#music-source').selectOption('mic');
        await page.locator('#music-mic-badge').waitFor({state:'visible'});
        await page.locator('.info-dismiss').click();
        await page.locator('#music-mic-badge').click();
        await page.waitForFunction(()=>window.testTrack.readyState==='ended');
        await page.locator('#stop-float').click();
        assert.deepEqual(errors,[]);console.log('PASS: 96 BPM via actual local file, consent, unlink, late/denied/active mic cleanup, standard stop.');
    } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
