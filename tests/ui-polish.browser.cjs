const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const local=process.env.ATEM_LOCAL_HTML==='1';
const url=local?'https://atem-layout-test.invalid/':process.env.ATEM_TEST_URL||'https://stream-schlaf-0x-cell.github.io/atem/preview/ui-polish/';
const html=local?fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'):null;
async function serveLocal(page) {
    if(local)await page.route('**/*',route=>route.request().url()===url
        ?route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:html}):route.abort());
}
(async()=>{
    const browser=await chromium.launch({headless:true,channel:'chrome',args:process.env.ATEM_SOFTWARE_GL==='1'?['--use-angle=swiftshader','--disable-gpu-compositing','--enable-unsafe-swiftshader']:[]});
    try {
        for(const viewport of [{width:390,height:844},{width:1024,height:768},{width:1440,height:900}]) {
            const context=await browser.newContext({viewport,locale:'de-DE'}),page=await context.newPage(),errors=[];
            await serveLocal(page);
            await context.addInitScript(()=>localStorage.setItem('atem-visual-engine','canvas'));
            page.on('pageerror',error=>errors.push(error.message));
            await page.goto(url,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.app&&app.visualRecipe);
            assert.equal(await page.evaluate(()=>app.visualEngine),'three','Opening must use the existing combined Lab, not a persisted Canvas-only choice');
            assert.equal(await page.evaluate(()=>app.infiniteViz.shaderError),undefined);
            assert.deepEqual(await page.evaluate(()=>[app.evolveActive,app.colorDriftActive,app.evolveCycles,app.colorDriftCycles]),[true,true,7,7]);
            assert.equal(await page.locator('#soundSelect').inputValue(),'bowl-mp3');
            assert(await page.locator('#soundSelect').isVisible());assert(await page.locator('#duration-scroll').isVisible());
            assert.equal(await page.locator('#breath-presets button').count(),8);
            const menuText=await page.locator('#ui-container').innerText();
            assert(!/Visuals anpassen|Visuals erkunden|Tonglen-Modus|Pure Lab Sets|Ein Moment für deinen Atem/.test(menuText));
            assert.equal(await page.locator('#ui-container #pure-set-grid').count(),0);
            await page.locator('.collapsible-time > summary').focus();await page.locator('.collapsible-time > summary').press('Space');
            const disclosure=await page.locator('.collapsible-time').evaluate(details=>({open:details.open,height:details.getBoundingClientRect().height,active:document.activeElement.tagName,running:app.isRunning}));
            assert.equal(disclosure.open,true,JSON.stringify(disclosure));
            await page.locator('#inTime').waitFor({state:'visible'});assert.equal(await page.evaluate(()=>app.isRunning),false);
            await page.locator('#inTime').fill('6');await page.locator('#outTime').fill('6');
            await page.locator('.collapsible-time > summary').press('Space');
            await page.locator('#ui-container').evaluate(menu=>menu.scrollTop=0);
            const start=await page.locator('#startBtn').boundingBox();assert(start.y>=0&&start.y+start.height<=viewport.height);
            assert(await page.locator('#desktop-viz-toggle').isVisible());assert(await page.locator('#xy-pad-toggle-btn').isVisible());
            if(process.env.ATEM_QA_DIR){fs.mkdirSync(process.env.ATEM_QA_DIR,{recursive:true});await page.screenshot({path:path.join(process.env.ATEM_QA_DIR,'start-'+viewport.width+'.png')});}
            await page.locator('#desktop-viz-toggle').click();
            assert(await page.locator('#xy-pad-container').isVisible());
            await page.locator('#family-group').selectOption('0');
            assert.equal(await page.locator('#family-selector button').count(),14,'all original families still share one shelf');
            const catalog=[];
            for(let group=0;group<6;group++){
                await page.locator('#family-group').selectOption(String(group));
                catalog.push(...await page.locator('#family-selector button').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.family))));
            }
            assert.deepEqual(catalog,Array.from({length:35},(_,i)=>i),'every family is selectable exactly once');
            // A new selection cannot be pulled back to the previous orbit on the very next tick.
            await page.locator('#family-selector [data-family="33"]').click();
            const anchor=await page.evaluate(()=>{
                app.updateDrift(.016,11);
                return [app.labPadCorners.tl,app.currentX,app.currentY,app.evolveActive];
            });
            assert(anchor[0]===33 && anchor[1]<.004 && anchor[2]<.004 && anchor[3],JSON.stringify(anchor));
            const jumps=await page.evaluate(()=>{
                const step=fn=>{
                    fn();const {currentX:x,currentY:y}=app;app.updateDrift(.016,11);
                    return Math.hypot(x-app.currentX,y-app.currentY);
                };
                return [step(()=>app.randomizeVisualLab()),step(()=>app.visualHistory(-1)),step(()=>app.visualHistory(1))];
            });
            assert(jumps.every(gap=>gap<.004),JSON.stringify(jumps));
            assert.equal(await page.locator('.engine-switch').isVisible(),false);
            for(const id of ['lab-light','lab-motion','lab-response'])assert(await page.locator('#'+id).isVisible());
            assert.equal(await page.locator('#lab-complexity').isVisible(),false);
            const seed=await page.evaluate(()=>app.visualRecipe.seed);
            await page.locator('#mutate-visual').click();assert.notEqual(await page.evaluate(()=>app.visualRecipe.seed),seed);
            await page.locator('#advanced-visuals > summary').focus();await page.locator('#advanced-visuals > summary').press('Space');
            for(const id of ['lab-form','lab-depth','lab-complexity','lab-atmosphere','lab-rotation','lab-colorVariance','lab-chaos','target-family','pure-set-grid'])assert(await page.locator('#'+id).isVisible(),id);
            assert.equal(await page.evaluate(()=>app.isRunning),false);
            if(process.env.ATEM_QA_DIR)await page.screenshot({path:path.join(process.env.ATEM_QA_DIR,'editor-'+viewport.width+'.png')});
            await page.locator('#xy-pad-container > .btn').click();
            await page.locator('#ui-container .handle').click();
            await page.locator('#xy-pad-toggle-btn').click();assert(await page.locator('#xy-pad-window').isVisible());
            assert.equal(await page.locator('.xy-tl option').count(),35);
            await page.locator('.xy-tl').selectOption('9');assert.equal(await page.evaluate(()=>app.labPadCorners.tl),9);
            const rect=await page.locator('#xy-pad').boundingBox();
            await page.mouse.move(rect.x+rect.width*.4,rect.y+rect.height*.4);await page.mouse.down();await page.mouse.move(rect.x+rect.width*.6,rect.y+rect.height*.65,{steps:5});await page.mouse.up();
            const xy=await page.evaluate(()=>[app.currentX,app.currentY]);assert(Math.abs(xy[0]-.6)<.08&&Math.abs(xy[1]-.65)<.08,JSON.stringify(xy));
            await page.locator('#xy-pad-window .close-btn').click();
            await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.app&&app.visualRecipe);
            assert.notEqual(await page.evaluate(()=>app.visualRecipe.seed),seed);
            assert.equal(await page.locator('#soundSelect').inputValue(),'bowl-mp3');assert.deepEqual(errors,[]);
            console.log('PASS original-look UI '+viewport.width+'×'+viewport.height);await context.close();
        }
        const layout=await browser.newPage({viewport:{width:390,height:844}});
        await serveLocal(layout);
        await layout.goto(url,{waitUntil:'domcontentloaded'});await layout.waitForFunction(()=>window.app);
        for(const [width,height,large] of [[320,480],[390,844],[844,390],[768,1024],[1024,768],[1440,900],[320,240],[640,200],[375,667,true]]) {
            await layout.setViewportSize({width,height});
            await layout.evaluate(large=>{document.documentElement.style.fontSize=large?'200%':'';document.getElementById('ui-container').scrollTop=0;},large);
            for(const bottom of [false,true]) {
                if(bottom)await layout.locator('#ui-container').evaluate(menu=>menu.scrollTop=menu.scrollHeight);
                const result=await layout.locator('#startBtn').evaluate(button=>{const r=button.getBoundingClientRect();return {top:r.top,bottom:r.bottom,hit:button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))};});
                assert(result.top>=0&&result.bottom<=height&&result.hit,JSON.stringify({width,height,large,bottom,...result}));
            }
            console.log('PASS Beginnen '+width+'×'+height+(large?' large text':''));
        }
        await layout.close();
        const fallback=await browser.newPage({viewport:{width:390,height:844}}),fallbackErrors=[];
        await serveLocal(fallback);
        fallback.on('pageerror',error=>fallbackErrors.push(error.message));
        await fallback.addInitScript(()=>{const getContext=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return /webgl/i.test(type)?null:getContext.call(this,type,...args);};});
        await fallback.goto(url,{waitUntil:'domcontentloaded'});await fallback.waitForFunction(()=>window.app);
        assert.equal(await fallback.evaluate(()=>app.visualEngine),'projection');
        assert.ok(await fallback.evaluate(()=>app.infiniteViz.active && !!app.infiniteViz.projection));
        assert.equal(await fallback.locator('.xy-tl option').count(),35);
        assert(await fallback.locator('#three-unavailable').isVisible()===false,'Fallback notice lives in the editor, not across the start menu');
        await fallback.locator('#desktop-viz-toggle').click();assert(await fallback.locator('#three-unavailable').isVisible());
        assert.deepEqual(fallbackErrors,[]);console.log('PASS graceful no-WebGL fallback');await fallback.close();
    }finally{await browser.close();}
})().catch(error=>{console.error(error.stack);process.exitCode=1;});
