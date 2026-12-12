// Real pixel motion must survive a fixed breath, without relying on zoom or rotation.
const {chromium}=require('playwright'), assert=require('node:assert/strict'), path=require('node:path');
(async()=>{
  const errors=[];
  for(const software of [false,true]){
    const b=await chromium.launch({channel:'chrome',args:software?['--disable-webgl']:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    try {
      const page=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,locale:'de-DE'});
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(/GL_INVALID|SHADER ERROR|ERROR: 0:/.test(m.text())) errors.push(m.text().slice(-600));});
      const url=process.env.ATEM_TEST_URL||'https://licht.invalid/';
      if(!process.env.ATEM_TEST_URL)await page.route('**/*',r=>r.request().url().startsWith(url+'?')?r.fulfill({path:path.resolve(__dirname,'../index.html'),contentType:'text/html; charset=utf-8'}):r.abort());
      for(const [name,id] of [['seide',14],['strom',15],['glas',30],['tiefsee',31],['polarlicht',32],['interferenz',33],['sternennebel',34]]){
        await page.goto(url+'?studie='+name);
        await page.waitForFunction(()=>window.app?.visualRecipe,null,{timeout:8000});
        const result=await page.evaluate(()=>{
          const r=app.infiniteViz, canvas=document.createElement('canvas'),s=180;
          canvas.width=canvas.height=s;const ctx=canvas.getContext('2d',{willReadFrequently:true});
          const corners=Object.values(app.labPadCorners);
          const paint=(breath,step,still=false,level=3)=>{
            r.frameBudget.level=level;r.frameBudget.resetTiming();r.lastFrame=1000;
            r.reducedMotion=still;r.flowTime=0;r.autoYaw=r.pulse=r.turnAccent=0;
            r.breath=r.shownBreath=breath;if(r.uniforms)r.uniforms.uBreath.value=breath;
            r.atlasTime=step;r.animate(1000);cancelAnimationFrame(r.raf);
            ctx.drawImage(r.canvas,0,(r.canvas.height-r.canvas.width)/2,r.canvas.width,r.canvas.width,0,0,s,s);
            const p=ctx.getImageData(0,0,s,s).data;
            let total=0,radius=0,bright=0,edge=0;
            for(let i=0;i<p.length;i+=4){
              const v=Math.max(0,p[i]+p[i+1]+p[i+2]-p[0]-p[1]-p[2]-5);
              total+=v;radius+=v*Math.hypot((i/4)%s-s/2,Math.floor(i/4/s)-s/2);if(v>80)bright++;
              if((i/4)%s<2||(i/4)%s>=s-2)edge=Math.max(edge,v);
            }
            return {p,radius:radius/total,bright,edge};
          };
          const d=(a,b)=>{let diff=0;for(let i=0;i<a.p.length;i++)diff+=Math.abs(a.p[i]-b.p[i]);return +(diff/(s*s*3)).toFixed(4);};
          const a=paint(.6,0),tick=paint(.6,.006),c=paint(.6,2),frozen=d(paint(.6,0,true),paint(.6,2,true));
          const gain=paint(1,1).radius/paint(0,1).radius;
          const meshes=[...r.atlas.layers.values()];paint(.6,2,false,0);
          const stable=meshes.every(m=>[...r.atlas.layers.values()].includes(m));
          const edge=corners[0]>=30 ? Math.max(...[0,1.3,2.9,4,5.1].map(t=>paint(1,t).edge)) : 0;
          return {mode:app.visualEngine,corners,change:d(a,c),tick:d(a,tick),bright:a.bright,gain,frozen,stable,edge};
        });
        console.log(name,result);
        assert.deepEqual(errors,[]);assert.equal(result.mode,software?'projection':'three');
        assert.ok(result.corners.every(c=>c===id));assert.ok(result.bright>90);
        assert.ok(result.change>.6 && result.tick<result.change*.18,'flow without jitter');
        assert.equal(result.frozen,0);assert.ok(result.gain>1.22,'clear breath displacement');assert.ok(result.stable);
        assert.ok(result.edge<38,name+' clipped on a phone at full inhale');
      }
      const coverage=await page.evaluate(()=>{
        const r=app.infiniteViz, canvas=document.createElement('canvas'),s=96;
        canvas.width=canvas.height=s;const ctx=canvas.getContext('2d',{willReadFrequently:true});
        r.reducedMotion=false;
        const check=(ids,x,y)=>{
          app.labPadCorners={tl:ids[0],tr:ids[1],bl:ids[2],br:ids[3]};
          app.updateLabMix(x,y);r.frameBudget.level=2;r.frameBudget.resetTiming();
          r.lastFrame=1000;r.animate(1017);cancelAnimationFrame(r.raf);
          ctx.drawImage(r.canvas,0,0,s,s);
          const p=ctx.getImageData(0,0,s,s).data;
          let n=0;for(let i=0;i<p.length;i+=4) if(Math.abs(p[i]-p[0])+Math.abs(p[i+1]-p[1])+Math.abs(p[i+2]-p[2])>15)n++;
          return n;
        };
        const counts=Array.from({length:21},(_,i)=>check(Array(4).fill(i+14),.5,.5));
        const mixed=check([14,15,18,23],.5,.5), layers=r.atlas.layers.size;
        const hybrid=check([14,15,2,11],.35,.67),classic=app.viz.active;
        const currents=check([30,31,32,34],.5,.5);
        const duet=check([33,33,15,7],.64,.42);
        // Family 7 is drawn by the particle renderer in WebGL, by the shared atlas otherwise.
        const ids=[...r.atlas.layers.keys()].sort((a,b)=>a-b);
        const expected=r.projection?'7,15,33':'15,33';
        if(!currents || !duet || ids.join(',')!==expected)throw Error('crossfade failed: '+ids);
        return {counts,mixed,layers,hybrid,classic};
      });
      assert.deepEqual(errors,[]);
      assert.ok(coverage.counts.every(n=>n>6),JSON.stringify(coverage));
      assert.ok(coverage.hybrid>6 && coverage.classic && coverage.mixed>6 && coverage.layers===4);
      if(!software){
        const shifts=await page.evaluate(()=>{
          const r=app.infiniteViz;
          app.labPadCorners={tl:30,tr:2,bl:30,br:2};r.resetManualRotation();
          r.manualPitch=.18;r.manualYaw=.56;
          const sample=x=>{
            app.updateLabMix(x,.5);
            r.frameBudget.resetTiming();r.lastFrame=1000;
            r.flowTime=18;r.tunnelPhase=Math.PI;r.animate(1000);cancelAnimationFrame(r.raf);
            return {z:r.camera.position.z,view:[...r.atlas.layers.get(30).mesh.modelViewMatrix.elements]};
          };
          return [true,false].map(flag=>{
            r.reducedMotion=flag;
            const a=sample(0),b=sample(.5),c=sample(0);
            const gap=s=>Math.max(...s.view.map((v,i)=>Math.abs(v-a.view[i])));
            return {travel:a.z-b.z,shift:gap(b),reset:gap(c)};
          });
        });
        assert.ok(shifts.every(v=>v.travel>.8 && v.shift<.00001 && v.reset<.00001),
                  'tunnel moved the other surface '+JSON.stringify(shifts));
      }
      console.log('21 individual surfaces, four sheets and hybrid visible:',software?'canvas':'WebGL');
      await page.setViewportSize({width:844,height:390});
      for (const name of ['glas','tiefsee','polarlicht','interferenz','sternennebel']) {
        await page.goto(url+'?studie='+name);
        await page.waitForFunction(()=>window.app?.visualRecipe,null,{timeout:8000});
        for(const fine of software ? [false] : [false,true]){
          const edge=await page.evaluate(fine=>{
            const r=app.infiniteViz, canvas=document.createElement('canvas');
            // A visible surface keeps its initial mesh across quality changes. Exercise
            // both startup paths explicitly, regardless of when the first RAF fired.
            if(!r.projection){
              r.atlas.sync([],r.recipe,fine,r.atlasRoot,r.uniforms);
              r.atlas.sync(r.atlasMix,r.recipe,fine,r.atlasRoot,r.uniforms);
            }
            r.flowTime=r.autoYaw=r.pulse=r.turnAccent=0;
            canvas.width=420;canvas.height=194;
            const ctx=canvas.getContext('2d',{willReadFrequently:true});
            let peak=0;
            for(const t of [0,1.3,2.9,3.75,4,5.1]){
              r.frameBudget.level=3;r.frameBudget.resetTiming();r.lastFrame=1000;
              r.breath=r.shownBreath=1;if(r.uniforms)r.uniforms.uBreath.value=1;
              r.reducedMotion=false;r.atlasTime=t;r.animate(1000);cancelAnimationFrame(r.raf);
              ctx.drawImage(r.canvas,0,0,420,194);
              for(const y of [0,192]){
                const p=ctx.getImageData(0,y,420,2).data;
                for(let i=4;i<p.length;i+=4)peak=Math.max(peak,p[i]+p[i+1]+p[i+2]-p[0]-p[1]-p[2]);
              }
            }
            return peak;
          },fine);
          const mode=software?'canvas':fine?'fine':'coarse';
          console.log('landscape edge',name,mode,edge);
          assert.ok(edge<43,name+' ('+mode+') reaches landscape edge at full inhale: '+edge);
        }
      }
      assert.deepEqual(errors,[]);
    } finally {await b.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
