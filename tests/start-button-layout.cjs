// Browser check against a served/public app, including small embedded viewports.
// Requires Playwright; ATEM_TEST_URL selects the page and ATEM_BROWSER_CHANNEL
// optionally selects an installed browser, e.g. chrome.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.env.ATEM_TEST_URL || 'https://stream-schlaf-0x-cell.github.io/atem/preview/unified-visuals/';
const cases = [
    {name:'small phone',width:320,height:480},
    {name:'phone',width:390,height:844},
    {name:'phone landscape',width:844,height:390},
    {name:'tablet portrait',width:768,height:1024},
    {name:'tablet landscape',width:1024,height:768},
    {name:'desktop',width:1440,height:900},
    {name:'small embed',width:320,height:240,embed:true},
    {name:'short embed',width:640,height:200,embed:true},
    {name:'large text',width:375,height:667,largeText:true}
];
async function checkButton(frame, label) {
    const result = await frame.locator('#startBtn').evaluate(button => {
        const box=button.getBoundingClientRect();
        const menu=button.closest('#ui-container').getBoundingClientRect();
        const style=getComputedStyle(button);
        const top=Math.max(0,menu.top), bottom=Math.min(innerHeight,menu.bottom);
        const hit=document.elementFromPoint(box.x+box.width/2,box.y+box.height/2);
        return {text:button.textContent,top:box.top,bottom:box.bottom,left:box.left,right:box.right,
            width:innerWidth,visible:box.top>=top && box.bottom<=bottom && box.left>=0 && box.right<=innerWidth && style.visibility!=='hidden',
            clickable:hit===button || button.contains(hit)};
    });
    assert.equal(result.text,'Beginnen',label+' label');
    assert(result.visible && result.clickable,label+': Beginnen must be fully visible and hittable without scrolling: '+JSON.stringify(result));
}
(async()=>{
    const browser=await chromium.launch({headless:true,...(process.env.ATEM_BROWSER_CHANNEL?{channel:process.env.ATEM_BROWSER_CHANNEL}:{})});
    try {
        for(const scenario of cases) {
            const context=await browser.newContext({viewport:{width:scenario.width,height:scenario.height},reducedMotion:'reduce'});
            const page=await context.newPage();
            let frame=page;
            if(scenario.embed) {
                await page.setViewportSize({width:900,height:700});
                await page.setContent(`<iframe title="Tonglen" src="${url}" width="${scenario.width}" height="${scenario.height}" style="border:0"></iframe>`);
                frame=await page.locator('iframe').elementHandle().then(element=>element.contentFrame());
            } else await page.goto(url,{waitUntil:'domcontentloaded'});
            await frame.locator('#startBtn').waitFor();
            await frame.waitForFunction(()=>Boolean(window.app));
            await frame.evaluate(()=>document.fonts.ready);
            assert.equal(await frame.locator('#soundSelect').inputValue(),'bowl-mp3',scenario.name+' must open with the original Tibetan bowl');
            if(scenario.name==='small phone') {
                await frame.locator('#soundSelect').selectOption('water');
                await frame.evaluate(()=>app.randomizeVisuals());
                assert.equal(await frame.locator('#soundSelect').inputValue(),'water','Visual randomization must preserve the selected sound');
            }
            if(scenario.largeText)await frame.evaluate(()=>{document.documentElement.style.fontSize='200%';});
            await checkButton(frame,scenario.name+' on opening');
            await frame.locator('#ui-container').evaluate(menu=>{menu.scrollTop=menu.scrollHeight;});
            await checkButton(frame,scenario.name+' after scrolling');
            console.log('PASS '+scenario.name+' ('+scenario.width+'×'+scenario.height+')');
            await context.close();
        }
    } finally {await browser.close();}
})().catch(error=>{console.error(error.message);process.exitCode=1;});
