// Step actual renderers across a tunnel wrap and an XY drift after a long session.
// No network, audio, microphone or timers from an external page.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
    const b=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-compositing']});
    try {
        const page=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,locale:'de-DE'});
        const errors=[];page.on('pageerror',err=>errors.push(err.message));
        await page.route('**/*',r=>r.request().url()==='https://smooth.invalid/'?r.fulfill({path:path.resolve(__dirname,'../index.html'),contentType:'text/html; charset=utf-8'}):r.abort());
        await page.goto('https://smooth.invalid/');await page.waitForFunction(()=>window.app?.visualRecipe);
        const result=await page.evaluate(()=>{
            const gl=app.infiniteViz,flat=app.viz;
            if(!gl.available)throw Error('WebGL renderer unavailable');
            app.toggleDrift(false);if(app.colorDriftActive)app.toggleColorDrift();
            app.updateThemeColor(48);
            flat.setActive(false);gl.setActive(false);
            app.triggerVisualPulse(1);gl.triggerBreathTurn(1);
            for(let i=1;i<=180;i++){gl.animate(i*1000/60);flat.animate(i*1000/60);}
            const hiddenPulse=Math.max(gl.pulse,gl.turnAccent,flat.tapPulse);
            const shot=document.createElement('canvas');shot.width=150;shot.height=324;
            const ctx=shot.getContext('2d',{willReadFrequently:true});
            const measure=(a,b)=>{let diff=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)diff+=Math.abs(a[i+k]-b[i+k]);return +(diff/(a.length*.75)).toFixed(4);};
            const rows=[];
            for(let f=0;f<15;f++){
                const mixed=f===14,id=mixed?2:f;
                app.labPadCorners=mixed?{tl:0,tr:2,bl:9,br:6}:{tl:id,tr:id,bl:id,br:id};
                const recipe=app.beautifulVisualRecipe(731,id,false);recipe.motion=.5;recipe.rotation=0;
                app.applyVisualRecipe(recipe,false);app.updateLabMix(.5,.5);
                app.setVisualBreath(.72,'in');gl.uniforms.uBreath.value=flat.breathValue=.72;
                gl.turnAccent=gl.pulse=flat.tapPulse=0;
                gl.flowTime=1.8/.19-.044;
                // Cross the real turning points as well as the old sawtooth wrap.
                gl.tunnelPhase=(mixed?2:1)*Math.PI-.044*.19/.9;
                gl.frameBudget.level=flat.frameBudget.level=3;
                gl.frameBudget.resetTiming();flat.frameBudget.resetTiming();gl.lastFrame=flat.lastFrameTime=0;
                let prev=null,prevZ=null,maxDelta=0,maxZ=0,range=255;
                for(let i=1;i<=7;i++){
                    const t=i*1000/60;gl.animate(t);flat.animate(t);
                    ctx.fillStyle='#0a0a0a';ctx.fillRect(0,0,150,324);
                    if(gl.active)ctx.drawImage(gl.canvas,0,0,150,324);
                    if(flat.active)ctx.drawImage(flat.canvas,0,0,150,324);
                    const px=ctx.getImageData(0,0,150,324).data;
                    if(prev)maxDelta=Math.max(maxDelta,measure(px,prev));
                    if(prevZ!==null && gl.active)maxZ=Math.max(maxZ,Math.abs(gl.camera.position.z-prevZ));
                    prevZ=gl.camera.position.z;prev=px;
                    let lo=255,hi=0;for(let j=0;j<px.length;j+=4){lo=Math.min(lo,px[j]);hi=Math.max(hi,px[j]);}
                    range=Math.min(range,hi-lo);
                }
                rows.push({id:mixed?'mix':f,range,maxDelta,maxZ:+maxZ.toFixed(5)});
            }
            // Same small XY step at 20 minutes must not recalculate the entire winding.
            app.labPadCorners={tl:9,tr:11,bl:9,br:11};app.updateLabMix(.5,0);
            flat.visualTime=1200000;flat.frameBudget.resetTiming();flat.lastFrameTime=1000;
            const saved=flat.ctx.rotate.bind(flat.ctx),angles=[];
            flat.ctx.rotate=a=>{angles.push(a);saved(a);};
            flat.manualYaw=flat.manualPitch=flat.autoRotation=0;
            const angleAt=(x,t)=>{angles.length=0;app.updateLabMix(x,0);flat.animate(t);return angles[0];};
            const a=angleAt(.5,1017),c=angleAt(.51,1034);flat.ctx.rotate=saved;
            // Look at the actual light of a faint corner, including the bright dust cores.
            gl.setRecipe({...gl.recipe,light:.95,atmosphere:.8});
            gl.nebulaLayers.forEach(l=>l.sprite.visible=false);
            gl.core.visible=gl.rings.visible=gl.coreGlow.visible=false;
            function luminance(weight){
                gl.setFamilyMix([7,9,7,9],[weight,1-weight,0,0]);
                gl.renderer.render(gl.scene,gl.camera);ctx.drawImage(gl.canvas,0,0,150,324);
                const pix=ctx.getImageData(0,0,150,324).data;
                let energy=0;for(let i=0;i<pix.length;i+=4)energy+=pix[i]+pix[i+1]+pix[i+2];
                return energy;
            }
            const dark=luminance(0),full=luminance(1)-dark,faint=(luminance(.035)-dark)/full;
            // Same frame and identical orientation: a small speed edit must not rotate a 20-minute spiral.
            gl.setFamilyMix([1,1,1,1],[1,0,0,0]);gl.setActive(true);gl.flowTime=1200;
            gl.uniforms.uMotionTime?.value.set(600,300);
            function spiral(motion){
                gl.setRecipe({...gl.recipe,motion});gl.frameBudget.resetTiming();gl.lastFrame=1000;gl.animate(1000);
                ctx.drawImage(gl.canvas,0,0,150,324);return ctx.getImageData(0,0,150,324).data;
            }
            const sliderStep=measure(spiral(.5),spiral(.501));
            return {rows,turn:Math.abs(c-a),classicWidth:flat.canvas.width,faint,hiddenPulse,sliderStep};
        });
        console.table(result.rows);console.log('Classic turn (rad), 20 min:',result.turn,'canvas width:',result.classicWidth);
        assert.deepEqual(errors,[]);
        console.log('fraction of full light at 3.5% XY weight:',result.faint);
        assert.ok(result.faint>0 && result.faint<.05,'faint corner spark cores must fade too');
        assert.ok(result.rows.every(row=>row.range>0 && row.maxDelta<1.6),'blank or discontinuous frame');
        assert.ok(result.hiddenPulse<.01,'hidden renderers must not replay old flashes on entry');
        console.log('20 min speed edit: pixel change',result.sliderStep);
        assert.ok(result.sliderStep<.25,'motion slider rewound the spiral');
        assert.ok(result.rows.every(row=>row.maxZ<.01),'camera discontinuity near end of tunnel travel');
        assert.ok(result.turn<.01,'XY drift must not re-time 20 min of prior motion');
        assert.ok(result.classicWidth>=585,'Classic at Retina density');
    } finally {await b.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
