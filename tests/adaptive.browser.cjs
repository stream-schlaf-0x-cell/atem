const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');
const cp = require('node:child_process');
const html = process.env.ATEM_BENCH_REF ? cp.execFileSync('git',['show',process.env.ATEM_BENCH_REF+':index.html'],{encoding:'utf8',maxBuffer:4000000})
    : fs.readFileSync(process.env.ATEM_HTML || path.join(__dirname, '..', 'index.html'), 'utf8');
const url = process.env.ATEM_TEST_URL || 'https://atem-adaptive.invalid/';
const bench = process.env.ATEM_BENCH === '1';

(async () => {
    const software = process.env.ATEM_SOFTWARE_GL !== '0';
    const browser = await chromium.launch({channel:'chrome', args: software ? ['--use-angle=swiftshader','--disable-gpu-compositing','--enable-unsafe-swiftshader'] : []});
    async function open(width, height, dpr = 1, cores = 6, reduce = 'no-preference') {
        const context = await browser.newContext({viewport:{width,height}, deviceScaleFactor:dpr, hasTouch:true, reducedMotion:reduce});
        await context.addInitScript(count => {
            Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>count});
            Object.defineProperty(navigator,'deviceMemory',{get:()=>count >= 8 ? 8 : 2});
            // Repeat exactly the same random recipe in baseline and candidate.
            const original = crypto.getRandomValues.bind(crypto);
            crypto.getRandomValues = values => values instanceof Uint32Array && values.length===1 ? (values[0]=0x57ab395, values) : original(values);
        }, cores);
        const page = await context.newPage();
        page.setDefaultTimeout(7500);
        if (!process.env.ATEM_TEST_URL) {
            await page.route('**/*', route => route.request().url() === url ? route.fulfill({contentType:'text/html; charset=utf-8',body:html}) : route.abort());
        }
        await page.goto(url,{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.app);
        return {page,context};
    }
    try {
        if (bench) {
            for (const fixture of [{name:'tablet',width:1024,height:768,dpr:2,cores:8,cpu:1},{name:'weak',width:844,height:390,dpr:2,cores:2,cpu:4}]) {
                const {page,context} = await open(fixture.width,fixture.height,fixture.dpr,fixture.cores);
                const cdp = await context.newCDPSession(page);
                await cdp.send('Emulation.setCPUThrottlingRate',{rate:fixture.cpu});
                const families=(process.env.ATEM_BENCH_FAMILIES||'0,5,8,10').split(',').map(Number);
                assert.equal(families.length,4);
                const result = await page.evaluate(async ({families,warmup,measure}) => {
                    if (!app.infiniteViz.available) return {skipped:'WebGL unavailable'};
                    app.toggleDrift(false);
                    if(app.colorDriftActive) app.toggleColorDrift();
                    app.applyVisualRecipe(app.beautifulVisualRecipe(0x57ab395,0,true),false);
                    app.currentColorValue=8;app.updateThemeColor(8);
                    app.labPadCorners = {tl:families[0],tr:families[1],bl:families[2],br:families[3]};
                    app.updateXY(.45,.56);
                    await new Promise(resolve=>setTimeout(resolve,warmup));
                    const viz=app.infiniteViz, canvas=app.viz, frames=[], paint=[];
                    const render=viz.renderer.render.bind(viz.renderer);
                    viz.renderer.render=(...args)=>{
                        const t=performance.now();
                        const value=render(...args);
                        frames.push(t); paint.push(performance.now()-t);
                        return value;
                    };
                    const start=performance.now();
                    await new Promise(resolve=>setTimeout(resolve,measure));
                    const elapsed=performance.now()-start;
                    const gaps=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
                    const percentile=(list,p)=>Number((list[Math.floor(list.length*p)] || 0).toFixed(1));
                    return {fps:Number((frames.length*1000/elapsed).toFixed(1)),p95:percentile(gaps,.95),long:gaps.filter(t=>t>60).length,
                        workP95:percentile(paint.sort((a,b)=>a-b),.95),buffer:[viz.canvas.width,viz.canvas.height],
                        canvas:[canvas.canvas.width,canvas.canvas.height],points:viz.currentPointCount,tier:viz.getStats().tier,gpu:viz.getStats().gpu};
                },{families,warmup:Math.max(0,Number(process.env.ATEM_BENCH_WARMUP)||0),measure:Math.max(1000,Number(process.env.ATEM_BENCH_MS)||4800)});
                console.log(fixture.name, families.join(','),JSON.stringify(result));
                await context.close();
            }
            return;
        }
        const {page,context}=await open(320,568,1,6,'reduce');
        const errors=[];
        page.on('pageerror',error=>errors.push(error.message));
        await page.locator('#soundSelect').selectOption('none');
        await page.locator('#breath-presets button').filter({hasText:'5 : 5 : 5 : 5'}).click();
        await page.locator('#soundSelect').selectOption('none');
        await page.locator('#startBtn').click();
        await page.waitForFunction(()=>app.isRunning && document.getElementById('session-timer').textContent.includes(':'));
        const critical = ['stop-float','session-timer','tap-float','preset-display','xy-pad-toggle-btn'];
        for (const [width,height,safeSide,safeBottom] of [[320,568,0,20],[375,667,0,24],[844,390,47,21],[768,1024,0,20],[1024,768,0,20],[1440,900,0,0]]) {
            await page.setViewportSize({width,height});
            const boxes=await page.evaluate(([ids,side,bottom])=>{
                const style=document.documentElement.style;
                style.setProperty('--safe-left',side+'px');style.setProperty('--safe-right',side+'px');style.setProperty('--safe-bottom',bottom+'px');
                return ids.map(id=>{const el=document.getElementById(id),r=el.getBoundingClientRect();return {id,l:r.left,r:r.right,t:r.top,b:r.bottom};});
            },[critical,safeSide,safeBottom]);
            for(const b of boxes) assert(b.l >= safeSide-1 && b.r <= width-safeSide+1 && b.t >= 0 && b.b <= height-safeBottom+1,
                `HUD outside ${width}×${height} safe area: ${JSON.stringify(b)}`);
            for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++) {
                const a=boxes[i],b=boxes[j];
                assert(!(a.l<b.r-1 && a.r>b.l+1 && a.t<b.b-1 && a.b>b.t+1), `HUD overlap ${width}: ${a.id} × ${b.id}`);
            }
            if(process.env.ATEM_QA_DIR && (width===320 || width===844)) {
                fs.mkdirSync(process.env.ATEM_QA_DIR,{recursive:true});
                await page.screenshot({path:path.join(process.env.ATEM_QA_DIR,`session-${width}.png`)});
            }
            console.log(`PASS HUD ${width}×${height}`);
        }
        await page.locator('#stop-float').click();
        await page.setViewportSize({width:844,height:390});
        for (const [width,height,side,top] of [[320,568,0,20],[375,667,0,25],[844,390,47,0],[768,1024,0,20],[1024,768,24,16],[1440,900,0,0]]) {
            await page.setViewportSize({width,height});
            const clear = await page.evaluate(([side,top])=>{
                const style=document.documentElement.style;
                style.setProperty('--safe-left',side+'px');style.setProperty('--safe-right',side+'px');style.setProperty('--safe-top',top+'px');
                const rail=['color-control','info-toggle-btn','desktop-viz-toggle','layout-toggle-btn','volume-control','top-random-btn']
                    .map(id=>document.getElementById(id)).filter(el=>getComputedStyle(el).display!=='none');
                return rail.map(el=>{const r=el.getBoundingClientRect(),at=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
                    return {id:el.id,hit:el===at||el.contains(at),left:r.left,right:r.right,top:r.top};});
            },[side,top]);
            assert(clear.every(t=>t.hit&&t.left>=side-1&&t.right<=width-side+1&&t.top>=top), `unreachable top rail ${width}×${height}: ${JSON.stringify(clear)}`);
        }
        await page.setViewportSize({width:844,height:390});
        await page.locator('#ui-container .handle').press('Enter');
        await page.locator('#restore-ui-btn').waitFor();
        await page.locator('#restore-ui-btn').press('Enter');
        await page.locator('#startBtn').waitFor();
        await page.locator('#ui-container .handle').click();
        await page.locator('#desktop-viz-toggle').click();
        await page.locator('#xy-pad-toggle-btn').click();
        await page.locator('#xy-pad-window').waitFor();
        await page.locator('#xy-pad-container').waitFor({state:'hidden'});
        await page.locator('#xy-pad-window .close-btn').click();
        await page.locator('#info-toggle-btn').click();
        assert(await page.locator('.info-content').evaluate(el=>el.dispatchEvent(new Event('touchmove',{bubbles:true,cancelable:true}))),
            'Touch scroll must be permitted inside the info panel');
        const infoClose=page.locator('#info-overlay button').last();
        await infoClose.scrollIntoViewIfNeeded();
        await infoClose.click({timeout:3500});
        const bufferUnchanged=await page.evaluate(()=>{
            const v=app.viz,ctx=v.ctx;
            v.resize();
            ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#ff0000';ctx.fillRect(0,0,1,1);ctx.restore();
            const before=ctx.getImageData(0,0,1,1).data[0];
            v.resize();
            return ctx.getImageData(0,0,1,1).data[0]===before;
        });
        assert(bufferUnchanged,'repeat resize must not clear a complete Canvas frame');
        await page.setViewportSize({width:320,height:240});
        // The small drawer can reappear while a resized/embedded viewport has almost no
        // vertical room. The start action must not slide in from off-screen on return.
        await page.waitForFunction(()=>{
            const menu=document.getElementById('ui-container');
            return menu.classList.contains('hidden') && menu.getBoundingClientRect().top >= innerHeight;
        });
        const tiny = await page.evaluate(()=>{
            app.toggleUI();
            const start=document.getElementById('startBtn'),r=start.getBoundingClientRect();
            return {top:r.top,bottom:r.bottom,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===start};
        });
        assert(tiny.hit && tiny.top>=0 && tiny.bottom<=240,`short drawer reopen: ${JSON.stringify(tiny)}`);
        assert.deepEqual(errors,[]);
        await context.close();
    } finally { await browser.close(); }
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
