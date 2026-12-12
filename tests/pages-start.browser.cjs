// Smoke-test the stable app at the real Pages subpath, with returning-user settings.
const {chromium}=require('playwright');
const path=require('node:path'), assert=require('node:assert/strict');
const url=new URL(process.env.ATEM_TEST_URL || 'https://pages.invalid/atem/');
(async()=>{
    const b=await chromium.launch({channel:'chrome',args:['--mute-audio','--use-angle=swiftshader','--disable-gpu-compositing','--enable-unsafe-swiftshader']});
    try {
        const page=await b.newPage({locale:'de-DE',viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});
        const errors=[],requested=[];
        page.on('pageerror',err=>errors.push(err.message));
        page.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);});
        await page.addInitScript(()=>{
            localStorage.setItem('atem-volume','0.17');localStorage.setItem('atem-quality','highQuality');
            localStorage.setItem('preview-bildruhe:atem-volume','0.59');
            localStorage.setItem('preview-resonanz:atem-volume','0.61');
        });
        await page.route('**/*',r=>{
            const u=new URL(r.request().url());
            if(u.origin!==url.origin || !u.pathname.startsWith(url.pathname)){errors.push(u.origin);return r.abort();}
            const name=u.pathname.slice(url.pathname.length)||'index.html';
            requested.push(name);
            if(process.env.ATEM_TEST_URL)return r.continue();
            if(!/^(?:index\.html|icon\.png|manifest\.json|assets\/type\/[\w-]+\.woff2|audio\/e-flat-tibetan-singing-bowl-struck-38746\.mp3)$/.test(name)){
                errors.push(name);return r.abort();
            }
            return r.fulfill({path:path.resolve(__dirname,'..',name)});
        });
        for(const entry of ['', 'index.html']){
            const response=await page.goto(new URL(entry,url).href,{waitUntil:'domcontentloaded'});
            assert.equal(response.status(),200);
            await page.waitForFunction(()=>window.app?.visualRecipe,null,{timeout:10000});
            const start=await page.evaluate(async()=>{
                const faces=await Promise.all(['Forum','Tenor Sans'].map(font=>document.fonts.load('16px "'+font+'"')));
                const val=id=>document.getElementById(id).value;
                const r=document.getElementById('startBtn').getBoundingClientRect();
                return {ready:r.top>=0&&r.bottom<=innerHeight&&r.height>0,fonts:faces.every(list=>list.length&&list.every(f=>f.status==='loaded')),
                    sound:val('soundSelect'),settings:[app.audio.volume,app.qualityTier],modes:document.querySelectorAll('.xy-tl option').length,
                    drive:[app.evolveActive,app.evolveCycles,app.colorDriftActive,app.colorDriftCycles],
                    music:[val('music-source'),app.musicResonance.pace.active],
                    breath:[val('inTime'),val('outTime')],ramp:[document.getElementById('slowing-settings').open,val('slowing-start'),val('slowing-target')]};
            });
            assert.deepEqual(errors,[],'no off-site requests, missing assets or JS errors');
            assert.deepEqual(start,{ready:true,fonts:true,sound:'bowl-mp3',settings:[.17,'highQuality'],modes:35,
                drive:[true,7,true,7],music:['off',false],breath:['5.5','5.5'],ramp:[false,'5','11']});
        }
        assert.ok(!requested.some(name=>name.endsWith('.mp3')),'no sound downloads before user action');
        await page.locator('#startBtn').click();
        await page.waitForFunction(()=>app.isRunning && app.audio.buffers.bowl?.duration>0,null,{timeout:15000});
        await page.locator('#stop-float').click();
        assert.deepEqual(errors,[]);
        console.log('PASS',url.href,'both entry points, local fonts, saved settings, 35 modes, 7-cycle drives, music response off, closed ramp, default bowl.');
    } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
