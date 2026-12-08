// Real raster output from the authored shader and its Canvas projection; no audio or network.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
    for(const mode of ['three','projection']){
        const browser=await chromium.launch({channel:'chrome',args:mode==='three'?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--disable-webgl']});
        try {
            const page=await browser.newPage({viewport:{width:520,height:440}}),errors=[];
            page.on('pageerror',e=>errors.push(e.message));
            await page.route('**/*',route=>route.request().url()==='https://atlas-test.invalid/'?route.fulfill({path:path.join(__dirname,'..','index.html'),contentType:'text/html; charset=utf-8'}):route.abort());
            await page.goto('https://atlas-test.invalid/');await page.waitForFunction(()=>window.app?.visualRecipe);
            assert.equal(await page.evaluate(()=>app.visualEngine),mode);
            const hashes=await page.evaluate(()=>{
                const r=app.infiniteViz;app.toggleDrift(false);if(app.colorDriftActive)app.toggleColorDrift();app.selectVisualFamily(23);
                app.applyXYMix(0,0);r.setBreathState(.62,'in');r.resetManualRotation();r.autoYaw=0;r.reducedMotion=false;
                const base={...r.recipe,seed:71,rotation:0,depth:.5,motion:.3,complexity:.45,chaos:.2,atmosphere:.25};
                const canvas=document.createElement('canvas');canvas.width=160;canvas.height=140;const ctx=canvas.getContext('2d',{willReadFrequently:true});
                function paint(patch,time=4){
                    r.setRecipe({...base,...patch});r.flowTime=time;r.shownBreath=.62;if(r.uniforms)r.uniforms.uBreath.value=.62;
                    r.pulse=0;r.turnAccent=0;r.frameBudget.level=0;r.frameBudget.resetTiming();r.lastFrame=1000;
                    r.animate(1000);cancelAnimationFrame(r.raf);
                    ctx.drawImage(r.canvas,0,0,160,140);const pix=ctx.getImageData(0,0,160,140).data;let hash=1;
                    for(let i=0;i<pix.length;i+=4){hash=Math.imul(hash^pix[i],16777619);hash=Math.imul(hash^pix[i+1],16777619);}
                    return hash;
                }
                const orig=paint({}),result={original:orig,repeat:paint({})};
                for(const key of ['chaos','motion','atmosphere','complexity'])result[key]=paint({[key]:1});
                r.reducedMotion=true;result.restA=paint({},1);result.restB=paint({},7);
                return result;
            });
            assert.equal(hashes.original,hashes.repeat,'fixed time must be deterministic');
            for(const key of ['chaos','motion','atmosphere','complexity'])assert.notEqual(hashes[key],hashes.original,mode+' '+key+' must change real pixels at the detail floor');
            assert.equal(hashes.restA,hashes.restB,'at a fixed breath reduced motion must not drift the new scene');
            if(mode==='three'){
                await page.evaluate(()=>{app.setVisualEngine('canvas');window.oldAtlasCanvas=app.infiniteViz.canvas;
                    app.infiniteViz.renderer.getContext().getExtension('WEBGL_lose_context').loseContext();});
                await page.waitForFunction(()=>app.infiniteViz.projection);assert.equal(await page.evaluate(()=>app.visualEngine),'canvas');
                await page.evaluate(()=>window.oldAtlasCanvas.dispatchEvent(new Event('webglcontextrestored')));
                assert.equal(await page.evaluate(()=>app.visualEngine),'canvas');
            }
            assert.deepEqual(errors,[]);console.log(mode,hashes);
        } finally {await browser.close();}
    }
})().catch(err=>{console.error(err);process.exitCode=1;});
