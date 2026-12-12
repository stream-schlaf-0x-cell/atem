// Native Firefox in a new temporary profile, using WebDriver BiDi. No audio.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process');
const profile=fs.mkdtempSync('/private/tmp/atem-polish-firefox-');
const firefox=spawn('/Applications/Firefox.app/Contents/MacOS/firefox',['--headless','--no-remote','--profile',profile,'--remote-debugging-port','0'],{stdio:['ignore','pipe','pipe']});
let socket,id=0;const pending=new Map();
function command(method,params={}){return new Promise((resolve,reject)=>{const identifier=++id,timer=setTimeout(()=>{pending.delete(identifier);reject(new Error(method+' timeout'));},20000);pending.set(identifier,{resolve,reject,timer});socket.send(JSON.stringify({id:identifier,method,params}));});}
(async()=>{
    const endpoint=await new Promise((resolve,reject)=>{let output='';const timer=setTimeout(()=>reject(new Error('Firefox did not start')),20000);firefox.on('error',reject);firefox.stderr.on('data',chunk=>{output+=chunk;const match=output.match(/WebDriver BiDi listening on (ws:\/\/127\.0\.0\.1:\d+)/);if(match){clearTimeout(timer);resolve(match[1]+'/session');}});});
    socket=new WebSocket(endpoint);socket.addEventListener('message',event=>{const data=JSON.parse(event.data),request=pending.get(data.id);if(!request)return;clearTimeout(request.timer);pending.delete(data.id);if(data.type==='error')request.reject(new Error(data.message));else request.resolve(data.result);});
    await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
    const session=await command('session.new',{capabilities:{}}),{context}=await command('browsingContext.create',{type:'tab'});
    await command('browsingContext.setViewport',{context,viewport:{width:1024,height:768}});
    const local=process.env.ATEM_LOCAL_HTML==='1';
    const url=local?'data:text/html;charset=utf-8;base64,'+fs.readFileSync(path.join(__dirname,'..','index.html')).toString('base64')
        :process.env.ATEM_TEST_URL||'https://stream-schlaf-0x-cell.github.io/atem/preview/ui-polish/';
    await command('browsingContext.navigate',{context,url,wait:'interactive'});
    const evaluate=async expression=>{const result=await command('script.evaluate',{expression,target:{context},awaitPromise:true});if(result.type==='exception')throw new Error(result.exceptionDetails.text);return JSON.parse(result.result.value);};
    const initial=await evaluate(`JSON.stringify({engine:app.visualEngine,drives:[app.evolveActive,app.colorDriftActive,app.evolveCycles,app.colorDriftCycles],sound:document.getElementById('soundSelect').value,menu:document.getElementById('ui-container').innerText,start:(()=>{const r=document.getElementById('startBtn').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;})()})`);
    assert.equal(initial.engine,'three');assert.deepEqual(initial.drives,[true,true,7,7]);assert.equal(initial.sound,'bowl-mp3');assert.equal(initial.start,true);assert(!/Visuals anpassen|Tonglen-Modus|Pure Lab Sets|Ein Moment für deinen Atem/.test(initial.menu));
    if(process.env.ATEM_SLOWING_TEST==='1'){
        const ramp=await evaluate(`(async()=>{
            const menu=document.getElementById('slowing-settings'),start=document.getElementById('startBtn');
            const closed=!menu.open;
            const waitToggle=()=>new Promise(resolve=>menu.addEventListener('toggle',resolve,{once:true}));
            const open=waitToggle();menu.querySelector('summary').click();await open;
            const durationHidden=document.getElementById('duration-scroll').hidden;
            const sound=document.getElementById('soundSelect');sound.value='none';sound.dispatchEvent(new Event('change'));
            start.click();
            const phases=app.slowingSession?.clock.plan.phases;
            const running=app.slowingSession?.status==='running'&&phases[0].half===5&&phases.at(-1).half===11;
            document.getElementById('stop-float').click();
            const close=waitToggle();menu.querySelector('summary').click();await close;
            return JSON.stringify({closed,durationHidden,running,returned:!app.isRunning&&!document.getElementById('duration-scroll').hidden});
        })()`);
        assert.deepEqual(ramp,{closed:true,durationHidden:true,running:true,returned:true});
        console.log('PASS native Firefox optional ramp / normal start');
    }
    const editor=await evaluate(`(()=>{document.getElementById('desktop-viz-toggle').click();document.querySelector('#advanced-visuals > summary').click();return JSON.stringify({visible:getComputedStyle(document.getElementById('xy-pad-container')).display,forms:document.querySelectorAll('#family-selector button').length,advanced:document.getElementById('advanced-visuals').open,chaos:document.getElementById('lab-chaos').getClientRects().length>0});})()`);
    assert.equal(editor.visible,'flex');assert.equal(editor.forms,14);assert.equal(editor.advanced,true);assert.equal(editor.chaos,true);
    if(local){
        const families=await evaluate(`(()=>{const sel=document.getElementById('family-group'),list=[];for(const opt of sel.options){sel.value=opt.value;sel.dispatchEvent(new Event('change'));list.push(...Array.from(document.querySelectorAll('#family-selector button'),e=>Number(e.dataset.family)));}sel.value='0';sel.dispatchEvent(new Event('change'));return JSON.stringify(list);})()`);
        assert.deepEqual(families,Array.from({length:35},(_,i)=>i));
    }
    if(local){
        const layout=await evaluate(`(()=>{const basic=[...document.querySelectorAll('#three-controls > .lab-slider-grid input')].map(x=>x.getBoundingClientRect().width);const clipped=[...document.querySelectorAll('#family-selector button')].filter(x=>x.scrollWidth>x.clientWidth+1).map(x=>x.textContent);const input=document.getElementById('lab-color-drift');input.scrollIntoView({block:'end'});const r=input.getBoundingClientRect(),hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return JSON.stringify({basic,clipped,hit:hit===input,space:input.closest('.visual-editor-content').getBoundingClientRect().bottom-r.bottom});})()`);
        assert(layout.basic.every(width=>width>=100));assert.deepEqual(layout.clipped,[]);assert.equal(layout.hit,true);assert(layout.space>=8);
    }
    console.log('PASS native Firefox '+session.capabilities.browserVersion+' · original rendering + timing/audio menu + editor and shape catalogue');
    await command('browser.close').catch(()=>{});
})().catch(error=>{console.error(error.message);process.exitCode=1;}).finally(()=>{if(socket)socket.close();for(const request of pending.values())clearTimeout(request.timer);firefox.kill('SIGTERM');});
