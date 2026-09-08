/* Dependency-free logic tests. This intentionally does NOT emulate a browser's
   layout, GPU, audio output latency, or mobile lifecycle. Those need device QA. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const main = html.slice(html.indexOf('    /* --- SIMPLEX NOISE --- */'), html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"));
const plain = value => JSON.parse(JSON.stringify(value));
const deferred = () => { let resolve, reject; const promise = new Promise((a,b) => { resolve=a; reject=b; }); return {promise,resolve,reject}; };

class Events {
    constructor() { this.listeners = {}; }
    addEventListener(name, listener) { (this.listeners[name] ||= []).push(listener); }
    removeEventListener(name, listener) { this.listeners[name] = (this.listeners[name] || []).filter(item => item !== listener); }
    dispatchEvent(event) { event.target ||= this; (this.listeners[event.type] || []).forEach(listener => listener(event)); return true; }
}
class Element extends Events {
    constructor(tag, attrs = {}, document) {
        super(); this.tagName = tag.toUpperCase(); this.attrs = attrs; this.document = document;
        this.children = []; this.style = {setProperty(name,value) { this[name]=value; }};
        this._value = attrs.value || ''; this.textContent = ''; this.disabled = false; this.hidden = 'hidden' in attrs;
        this.classes = new Set((attrs.class || '').split(/\s+/).filter(Boolean));
        this.classList = {contains:name => this.classes.has(name), add:(...names) => names.forEach(name=>this.classes.add(name)),
            remove:(...names) => names.forEach(name=>this.classes.delete(name)), toggle:(name,force) => {
                const add = force === undefined ? !this.classes.has(name) : force; if(add)this.classes.add(name);else this.classes.delete(name);return add;
            }};
        this.dataset = {}; this.inert = 'inert' in attrs;
    }
    get id() { return this.attrs.id || ''; } set id(value) { this.attrs.id=value; }
    get title() { return this.attrs.title || ''; } set title(value) { this.attrs.title=value; }
    get value() { if(this.tagName==='SELECT')return this._value || this.options.find(option=>option.selected)?.value || this.options[0]?.value || ''; return this._value; }
    set value(value) { this._value=String(value); }
    get min() { return this.attrs.min; } get max() { return this.attrs.max; } get step() { return this.attrs.step; }
    get innerText() { return this.textContent; } set innerText(value) { this.textContent=String(value); }
    get innerHTML() { return this._html || ''; } set innerHTML(value) { this._html=value; this.children=[]; }
    set className(value) { this.classes = new Set(value.split(/\s+/)); }
    get parentElement() { return this.parent; }
    get previousElementSibling() { const children=this.parent?.children || []; return children[children.indexOf(this)-1] || null; }
    get options() { return this.children.filter(child=>child.tagName==='OPTION'); }
    get isConnected() { return true; }
    setAttribute(name,value) { this.attrs[name]=String(value); if(name==='inert')this.inert=true; }
    getAttribute(name) { return this.attrs[name] ?? null; }
    removeAttribute(name) { delete this.attrs[name]; }
    appendChild(child) { child.remove(); child.parent=this; this.children.push(child); return child; }
    add(option) { this.appendChild(option); }
    remove() { if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this); }
    contains(element) { return element===this || this.children.some(child=>child.contains(element)); }
    matches(selector) { return selector.split(',').some(item=>matches(this,item.trim())); }
    closest(selector) { for(let item=this;item;item=item.parent)if(item.matches(selector))return item;return null; }
    querySelectorAll(selector) {
        const result=[]; const visit=node=>{for(const child of node.children){if(child.matches(selector))result.push(child);visit(child);}};visit(this);return result;
    }
    querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
    getElementsByTagName(tag) { return this.querySelectorAll(tag); }
    focus() { this.document.activeElement=this; }
    blur() { this.document.activeElement=this.document.body; }
    getClientRects() { return this.hidden || this.style.display==='none' ? [] : [{}]; }
    getBoundingClientRect() { return {left:0,top:0,width:280,height:220}; }
    setPointerCapture() {} releasePointerCapture() {}
}
function matches(element, selector) {
    // Only the selectors used by the controls under test are modeled here.
    const tokens = selector.split(/\s+(?![^\[]*\])/);
    const own = tokens.pop().replace(':first-child','');
    const tag = own.match(/^[a-zA-Z]+/); if(tag && element.tagName!==tag[0].toUpperCase())return false;
    for(const [,name] of own.matchAll(/#([\w-]+)/g))if(element.id!==name)return false;
    for(const [,name] of own.matchAll(/\.([\w-]+)/g))if(!element.classList.contains(name))return false;
    for(const [,name,op,value] of own.matchAll(/\[([\w-]+)(?:(\*?=)["']?([^\]"']*)["']?)?\]/g)) {
        const actual=element.getAttribute(name); if(actual===null)return false;
        if(op==='=' && actual!==value)return false; if(op==='*=' && !actual.includes(value))return false;
    }
    if(tokens.length){for(let parent=element.parent;parent;parent=parent.parent)if(matches(parent,tokens.join(' ')))return true;return false;}
    return true;
}
function dom() {
    const document=new Events();
    const root=new Element('root',{},document); let stack=[root];
    const voids=new Set(['meta','link','input','br','hr','img','source','wbr']);
    for(const match of html.slice(0,html.indexOf('    <script>')).matchAll(/<!--[^]*?-->|<\/?([\w-]+)([^>]*?)>/g)) {
        if(!match[1])continue;
        const tag=match[1].toLowerCase();
        if(match[0].startsWith('</')){const index=stack.map(node=>node.tagName).lastIndexOf(tag.toUpperCase());if(index>0)stack.length=index;continue;}
        const attrs={}; for(const [,name,a,b,c] of match[2].matchAll(/([^\s=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s]+)))?/g))attrs[name]=a??b??c??'';
        const element=new Element(tag,attrs,document); element.selected='selected' in attrs; stack.at(-1).appendChild(element);
        if(!voids.has(tag) && !match[0].endsWith('/>'))stack.push(element);
    }
    document.body=root.querySelector('body'); document.activeElement=document.body; document.hidden=false;
    document.getElementById=id=>root.querySelector('#'+id);
    document.querySelector=selector=>root.querySelector(selector); document.querySelectorAll=selector=>root.querySelectorAll(selector);
    document.createElement=tag=>new Element(tag,{},document); document.focus=()=>{};
    return document;
}
function environment() {
    let now=0, identifier=0;
    const frames=new Map(), intervals=new Map(), document=dom();
    class Media extends Events {
        constructor(){super();this.currentTime=0;this.paused=true;this.ended=false;this.attrs={};this.readyState=4;Media.created.push(this);}
        static created=[]; static playHook=null;
        set src(value){this.attrs.src=value;} get src(){return this.attrs.src;}
        setAttribute(k,v){this.attrs[k]=v;} getAttribute(k){return this.attrs[k]??null;} removeAttribute(k){delete this.attrs[k];}
        async play(){if(Media.playHook)await Media.playHook(this);this.paused=false;}
        pause(){const wasPaused=this.paused;this.paused=true;if(!wasPaused)this.dispatchEvent({type:'pause'});}
        load(){}
    }
    const context={document, Audio:Media, console, DOMException, Event:class {constructor(type){this.type=type;}},
        navigator:{}, performance:{now:()=>now},
        setTimeout, clearTimeout, setInterval:callback=>{const id=++identifier;intervals.set(id,callback);return id;}, clearInterval:id=>intervals.delete(id),
        requestAnimationFrame:callback=>{const id=++identifier;frames.set(id,callback);return id;}, cancelAnimationFrame:id=>frames.delete(id),
        MutationObserver:class{observe(){}},
        getComputedStyle:()=>({direction:'ltr'}), matchMedia:()=>({matches:false}),
        Option:class extends Element {constructor(text,value,defaultSelected,selected){super('option',{value},document);this.textContent=text;this.selected=selected;}},
        crypto:require('node:crypto').webcrypto, Uint8Array, Uint32Array, Float32Array, Date, Map, Set,
    };
    context.window=context; context.innerWidth=1280; context.focus=()=>{}; context.addEventListener=()=>{};
    context.localStorage={getItem:()=>null,setItem:()=>{}};
    vm.createContext(context);
    vm.runInContext(main+'\nthis.subjects={GentleAudio,BreathApp,BreathVisuals,InfiniteVisuals,breathPhaseAt,COMPOSED_TRACKS,VISUAL_FAMILIES};',context);
    const node=()=>({connect(){},disconnect(){this.disconnected=true;},start(when){this.startedAt=when;},stop(){this.stopped=true;},
        gain:{value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}},
        frequency:{value:0},detune:{value:0}});
    const audioContext=new Events();
    Object.assign(audioContext,{currentTime:0,state:'running',outputLatency:0,destination:{},
        resume:async()=>{audioContext.state='running';}, suspend:async()=>{audioContext.state='suspended';},
        createBufferSource:node,createGain:node,createOscillator:node,createMediaElementSource:node});
    class Renderer {
        constructor(){this.available=true;this.active=true;this.manualYaw=0;this.manualPitch=0;this.autoYaw=0;this.recommendedClassicFrameInterval=34;this.colors={};this.weights={};}
        getStats(){return {points:2000};}
        setActive(value){this.active=value;} setRecipe(recipe){this.recipe=recipe;}
        setBreathState(value,phase){this.breathValue=value;this.phase=phase;}
    }
    for(const name of ['resize','setRandomness','setIntensity','setOverdrive','setLumaPoints','setAutoRotation','setColorVariance','setSpatialDepth','setColor','refreshColorPalette','setFamilyMix','setHybridMix','setRotation','triggerPulse','triggerBreathTurn','beginManualRotation','endManualRotation','resetManualRotation'])Renderer.prototype[name]=function(){};
    context.TestRenderer=Renderer;
    function app() {
        vm.runInContext('BreathVisuals=TestRenderer;InfiniteVisuals=TestRenderer;this.app=new BreathApp();',context);
        const result=context.app;
        result.audio.ctx=audioContext;result.audio.musicGain=node();result.audio.masterGain=node();result.audio.reverbNode=node();
        result.audio.buffers.bowl={};
        return result;
    }
    return {context,document,Media,audioContext,app, ...context.subjects,
        advance(ms){now+=ms;if(audioContext.state==='running')audioContext.currentTime+=ms/1000;},
        render(){const queued=[...frames.values()];frames.clear();queued.forEach(callback=>callback(now));},
        schedule(){[...intervals.values()].forEach(callback=>callback());},
        get frames(){return frames;}, get intervals(){return intervals;}};
}

test('HTML scripts parse and every declared id is unique',()=>{
    for(const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
    const ids=[...html.slice(0,html.indexOf('    <script>')).matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
    assert.equal(new Set(ids).size,ids.length);
});

test('opening the menu docks the same running timer without resetting its state',()=>{
    const env=environment(), app=env.app();
    const timer=env.document.getElementById('session-timer');
    timer.textContent='04:12'; timer.classList.add('visible');
    for(let i=0;i<4;i++) {
        app.setUIHidden(false);
        assert.equal(timer.parentElement.id,'menu-session-time');
        assert.equal(env.document.querySelectorAll('#session-timer').length,1);
        assert.equal(timer.textContent,'04:12');
        assert.equal(timer.classList.contains('visible'),true);
        app.setUIHidden(true);
        assert.equal(timer.parentElement.id,'bottom-controls');
        assert.equal(timer.textContent,'04:12');
    }
});

test('all 14 form choices preserve the same global controls and keep Canvas inactive',()=>{
    const env=environment(), app=env.app();
    const keys=['seed','form','motion','depth','light','complexity','atmosphere','rotation','response','colorVariance','chaos'];
    const original=Object.fromEntries(keys.map(key=>[key,app.visualRecipe[key]]));
    for(let family=0;family<14;family++) {
        app.selectVisualFamily(family); env.render();
        assert.equal(app.visualEngine,'three'); assert.equal(app.infiniteViz.active,true);
        assert.equal(app.viz.active,false,`Canvas must not render family ${family}`);
        assert.equal(app.labPadCorners.tl,family);
        assert.equal(app.visualRecipe.family,family);
        assert.deepEqual(Object.fromEntries(keys.map(key=>[key,app.visualRecipe[key]])),original);
    }
});

test('all 14 pure sets exist; Licht is calm and Welle has six percent Chaos',()=>{
    const env=environment(), app=env.app();
    for(let family=0;family<14;family++) {
        app.loadPureSet(family); env.render();
        assert.deepEqual(plain(app.labPadCorners),{tl:family,tr:family,bl:family,br:family});
        assert.equal(app.visualEngine,'three'); assert.equal(app.viz.active,false);
        assert.equal(app.visualRecipe.complexity,0.45);
        assert.equal(app.visualRecipe.motion,0.18);
        if(family===9)assert.equal(app.visualRecipe.chaos,0);
        if(family===10)assert.equal(app.visualRecipe.chaos,0.06);
    }
});

// Real bundled Three.js geometry/materials, but no browser/GPU: shader compilation,
// pixel output and frame times must still be accepted on actual devices.
function spatialSubject(tier='low') {
    const env=environment();
    const library=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(match=>match[1]).find(source=>source.includes('e.REVISION=') || source.includes('t.REVISION='));
    assert(library,'The embedded Three.js library must be available to geometry tests');
    vm.runInContext(library,env.context);
    const T=env.context.THREE;
    const subject=Object.create(env.InfiniteVisuals.prototype);
    const recipe={seed:7,family:0,form:.5,motion:.18,depth:.6,light:.62,complexity:.45,atmosphere:.28,rotation:0,response:.6,colorVariance:.35,chaos:.12,symmetry:.7,warp:.2,density:.52,scale:.52};
    const uniforms={};
    for(const key of ['Time','FlowTime','Breath','Pulse','Response','ColorVariance','Chaos','CoreWeight','Family','Form','Motion','Depth','Light','Atmosphere','Complexity','SeedPhase','Symmetry','Warp','Scale','PointScale'])uniforms['u'+key]={value:0};
    for(const key of ['Color','Accent','Second'])uniforms['u'+key]={value:new T.Color('#a65959')};
    uniforms.uDrift={value:new T.Vector2(.5,.5)};
    Object.assign(subject,{available:true,root:new T.Group(),camera:new T.PerspectiveCamera(58,1,.05,80),uniforms,recipe,
        hardwareTier:tier,surfaceLayers:[],particleLayers:[],nebulaTexture:new T.Texture(),maxPoints:400,minPoints:100,qualityScale:.8,
        layerFamilies:[0,1,2,3],layerWeights:[1,0,0,0],layerBudgetWeights:[1,0,0,0],lastBudgetKey:''});
    subject.buildParticles(); subject.buildClassicSurfaces(); subject.setRecipe(recipe);
    return {env,subject,T};
}

test('all six spatial Classic meshes share the Lab root, camera parameters and global uniforms',()=>{
    const {subject}=spatialSubject();
    assert.deepEqual(Array.from(subject.surfaceLayers,layer=>layer.family),[8,9,10,11,12,13]);
    for(const layer of subject.surfaceLayers) {
        assert.equal(layer.mesh.parent,subject.root);
        assert.equal(layer.mesh.isMesh,true); assert.equal(layer.mesh.isSprite,undefined);
        assert.equal(layer.material.side,2,'Surfaces must remain visible from both sides');
        for(const key of ['uBreath','uFlowTime','uResponse','uForm','uMotion','uDepth','uLight','uAtmosphere','uComplexity','uColorVariance','uChaos','uColor'])assert.equal(layer.uniforms[key],subject.uniforms[key],key);
        const vertices=layer.geometry.getAttribute('position');
        const indices=layer.geometry.getIndex();
        assert(vertices.count>100); assert(indices.count>100);
        for(const index of indices.array)assert(index>=0 && index<vertices.count);
        for(const value of vertices.array)assert(Number.isFinite(value));
    }
    for(const [key,uniform] of Object.entries({form:'Form',motion:'Motion',depth:'Depth',light:'Light',complexity:'Complexity',atmosphere:'Atmosphere',response:'Response',colorVariance:'ColorVariance',chaos:'Chaos'})) {
        for(const value of [0,.5,1]) {
            subject.setRecipe({...subject.recipe,[key]:value});
            for(const layer of [...subject.surfaceLayers,...subject.particleLayers])assert.equal(layer.uniforms['u'+uniform].value,value);
        }
    }
});

test('pure Classic never stops the shared scene; repeated corners combine and tiny weights fade continuously',()=>{
    const {subject}=spatialSubject();
    for(let family=8;family<14;family++) {
        subject.setFamilyMix([family,family,family,family],[.25,.25,.25,.25]);
        assert.equal(subject.mixStrength,1);
        assert.equal(subject.currentPointCount,0);
        assert.equal(subject.surfaceLayers.filter(layer=>layer.mesh.visible).length,1);
        assert.equal(subject.surfaceLayers.find(layer=>layer.family===family).uniforms.uLayerWeight.value,1);
    }
    subject.setFamilyMix([9,9,0,10],[.125,.375,.25,.25]);
    assert.equal(subject.surfaceLayers.find(layer=>layer.family===9).uniforms.uLayerWeight.value,.5);
    assert.equal(subject.surfaceLayers.find(layer=>layer.family===10).uniforms.uLayerWeight.value,.25);
    const positions=Array.from(subject.sharedParticleAttributes.position.array);
    const form=subject.uniforms.uForm.value;
    for(const weight of [0,.0001,.001,.02,.5,1]) {
        subject.setFamilyMix([9,0,9,0],[1-weight,weight,0,0]);
        assert.equal(subject.surfaceLayers.find(layer=>layer.family===9).uniforms.uLayerWeight.value,1-weight);
        assert.equal(subject.particleLayers[1].uniforms.uLayerWeight.value,weight);
        assert.equal(subject.particleLayers[1].points.visible,weight>0);
        assert.equal(subject.particleLayers[1].geometry.drawRange.count>0,weight>0);
        assert.deepEqual(Array.from(subject.sharedParticleAttributes.position.array),positions);
        assert.equal(subject.uniforms.uForm.value,form);
    }
});

test('Classic surfaces have no breath-turn brightness impulse and particle glow respects crossfade weight',()=>{
    const {subject}=spatialSubject();
    for(const layer of subject.surfaceLayers) {
        assert(!layer.material.fragmentShader.includes('uPulse'));
        assert.match(layer.material.fragmentShader,/coverage\*gain\)\*uLayerWeight/);
        assert.match(layer.material.vertexShader,/modelViewMatrix\*vec4\(p,1\.0\)/);
    }
    assert.match(subject.particleLayers[0].material.fragmentShader,/vec4\(color,alpha\*vMixWeight\)/);
});

test('switching to the explicit fallback preserves Classic corner identities and restores the spatial mix',()=>{
    const env=environment(), app=env.app();
    app.labPadCorners={tl:9,tr:10,bl:11,br:13}; app.updateXY(.3,.7); env.render();
    app.setVisualEngine('canvas'); env.render();
    assert.deepEqual(plain(app.padCorners),{tl:'circle',tr:'ripple',bl:'luma',br:'aura'});
    assert.equal(app.viz.active,true); assert.equal(app.infiniteViz.active,false);
    app.setVisualEngine('three'); env.render();
    assert.deepEqual(plain(app.labPadCorners),{tl:9,tr:10,bl:11,br:13});
    assert.equal(app.viz.active,false); assert.equal(app.infiniteViz.active,true);
    assert.equal(app.currentX,.3); assert.equal(app.currentY,.7);
});

test('the six Classic start-menu buttons select spatial families instead of forcing Canvas',()=>{
    const env=environment(), app=env.app();
    for(const [index,mode] of ['mist','circle','ripple','luma','leere','aura'].entries()) {
        app.setVisualMode(mode); env.render();
        assert.equal(app.visualEngine,'three'); assert.equal(app.viz.active,false);
        assert.equal(app.labPadCorners.tl,8+index);
    }
});
test('all 14 families remain available',()=>assert.equal(environment().VISUAL_FAMILIES.length,14));
test('phase boundaries, holds, and 30-minute fixed rhythms have no accumulating drift',()=>{
    const {breathPhaseAt:phase}=environment();
    assert.equal(phase(5,[5,0,5,0]).type,'out'); assert.equal(phase(10,[5,0,5,0]).type,'in');
    assert.equal(phase(4,[4,7,8,0]).type,'hold-full');assert.equal(phase(11,[4,7,8,0]).type,'out');
    for(const duration of [5,5.5])for(let n=0;n<400;n++){
        const p=phase(n*duration,[duration,0,duration,0]); assert.equal(p.type,n%2?'out':'in');assert.equal(p.progress,0);
    }
    assert.equal(phase(-0.15,[5,0,5,0]).value,0);
});
test('app initializes with original bowl and correctly disabled history arrows',()=>{
    const env=environment(),app=env.app();
    assert.equal(env.document.getElementById('soundSelect').value,'bowl-mp3');
    assert.equal(app.sessionState,'idle');assert.equal(env.document.getElementById('history-back').disabled,true);
});
test('composed track controls lock/unlock without silently selecting different music',()=>{
    const env=environment(),app=env.app(),select=env.document.getElementById('soundSelect');
    select.value='audio/yrrpheus_coherence.mp3';app.updateRhythmLock();app.loadPreset('p1',null);
    assert.deepEqual(plain(app.getRhythm()),[5,0,5,0]);assert.equal(env.document.getElementById('inTime').disabled,true);
    select.value='bowl-mp3';app.updateRhythmLock();app.loadPreset('p8',null);
    assert.equal(select.value,'bowl-mp3');assert.equal(env.document.getElementById('inTime').disabled,false);
});
test('media playhead, not system time, determines composed-track breathing',async()=>{
    const env=environment(),app=env.app();env.document.getElementById('soundSelect').value='audio/yrrpheus_coherence.mp3';
    await app.start();app.audio.audioEl.currentTime=7.5;env.advance(3600000);env.render();
    assert.equal(env.document.getElementById('instruction').textContent,'Ausatmen');
    assert.ok(Math.abs(app.viz.breathValue-0.5)<1e-10);assert.equal(app.sessionElapsed(),7.5);
    assert.equal(app.audio.audioEl.loop,false);app.stop();
});
test('bell onsets are scheduled exactly, including after a 100ms delayed scheduling tick',async()=>{
    const env=environment(),app=env.app();await app.start();
    const first=[...app.audio.cues][0];assert.equal(first.source.startedAt,0.15);
    env.advance(5400);env.schedule(); // 0.25s lookahead crosses the next cue at 5.65
    assert.ok([...app.audio.cues].some(cue=>Math.abs(cue.source.startedAt-5.65)<1e-10));
    env.advance(100);env.schedule();assert.equal(app.sessionState,'running');
    app.stop();assert.equal(app.audio.cues.size,0);assert.equal(first.source.stopped,true);
});
test('a missed cue pauses instead of firing a late bell',async()=>{
    const env=environment(),app=env.app();await app.start();env.advance(7000);env.schedule();
    assert.equal(app.sessionState,'paused');assert.equal(app.audio.cues.size,0);app.stop();
});
test('pause excludes interruption time and resume does not replay the current phase cue',async()=>{
    const env=environment(),app=env.app();await app.start();env.advance(2150);env.render();app.pauseSession();
    const elapsed=app.sessionElapsed();env.advance(30000);assert.equal(app.sessionElapsed(),elapsed);
    await app.resumeSession();assert.equal(app.sessionState,'running');assert.equal(app.audio.cues.size,0);
    assert.equal(app.nextCuePosition,5.5);app.stop();
});
test('media waiting pauses both; a playing event does not automatically resume',async()=>{
    const env=environment(),app=env.app();env.document.getElementById('soundSelect').value='audio/yrrpheus_coherence 5.5.mp3';
    await app.start();app.audio.audioEl.currentTime=12;app.audio.audioEl.dispatchEvent({type:'waiting'});
    assert.equal(app.sessionState,'paused');assert.equal(app.audio.audioEl.paused,true);
    app.audio.audioEl.dispatchEvent({type:'playing'});assert.equal(app.sessionState,'paused');app.stop();
});
test('stopping during a delayed audio load cannot resurrect a session',async()=>{
    const env=environment(),app=env.app(),gate=deferred();delete app.audio.buffers.bowl;
    app.audio.loadBuffer=()=>gate.promise;const starting=app.start();await new Promise(setImmediate);
    app.stop();gate.resolve(true);await starting;
    assert.equal(app.sessionState,'idle');assert.equal(app.audio.transport,null);assert.equal(env.frames.size,0);
});
test('replaced async playback cannot stop or replace the latest track',async()=>{
    const env=environment(),app=env.app(),gate=deferred();
    env.Media.playHook=media=>media.src.includes('coherence.mp3')?gate.promise:Promise.resolve();
    env.document.getElementById('soundSelect').value='audio/yrrpheus_coherence.mp3';const old=app.start();await new Promise(setImmediate);
    const replacedMedia=app.audio.audioEl;
    env.document.getElementById('soundSelect').value='audio/yrrpheus_coherence 5.5.mp3';app.updateRhythmLock();
    await app.syncAudioAndPacer('audio/yrrpheus_coherence 5.5.mp3');gate.resolve();await old;
    assert.equal(app.audio.currentType,'audio/yrrpheus_coherence 5.5.mp3');assert.equal(app.sessionState,'running');
    assert.equal(app.audio.audioEl.paused,false);app.stop();
    assert.equal(replacedMedia.paused,true);
});
test('a composed track ending finishes the session and does not loop',async()=>{
    const env=environment(),app=env.app();env.document.getElementById('soundSelect').value='audio/yrrpheus_coherence.mp3';
    await app.start();app.audio.audioEl.currentTime=324;app.audio.audioEl.ended=true;app.audio.audioEl.dispatchEvent({type:'ended'});
    assert.equal(app.sessionState,'idle');assert.equal(app.lastSession.activeSeconds,324);
    assert.match(env.document.getElementById('session-notice-text').textContent,/Musiktrack ist zu Ende/);
});
test('mutations preserve unselected parameters and selecting no targets is a no-op',()=>{
    const env=environment(),app=env.app();const before=plain(app.visualRecipe),corners=plain(app.labPadCorners),color=app.currentColorValue;
    app.visualTargets=new Set(['light']);app.mutateVisual();
    assert.notEqual(app.visualRecipe.light,before.light);
    for(const key of Object.keys(before).filter(key=>key!=='light'))assert.equal(app.visualRecipe[key],before[key],key);
    assert.deepEqual(plain(app.labPadCorners),corners);assert.equal(app.currentColorValue,color);
    app.visualTargets.clear();const length=app.visualHistoryStack.length;app.mutateVisual();assert.equal(app.visualHistoryStack.length,length);
});
test('history restores corner assignments, XY position, color and recipe',()=>{
    const env=environment(),app=env.app();const before=plain(app.visualHistoryStack[app.visualHistoryIndex]);
    app.randomizeVisualLab();app.visualHistory(-1);env.render();
    assert.deepEqual(plain(app.labPadCorners),before.corners);assert.equal(app.currentColorValue,before.color);
    assert.equal(app.currentX,before.x);assert.equal(app.currentY,before.y);assert.deepEqual(plain(app.visualRecipe),before.recipe);
});
test('dialog states isolate controls and menu state tracks visibility',()=>{
    const env=environment(),app=env.app();app.toggleMixer();
    assert.equal(env.document.getElementById('mixer-toggle').getAttribute('aria-expanded'),'true');
    app.toggleInfo();assert.equal(env.document.getElementById('info-overlay').inert,false);assert.equal(env.document.getElementById('visual-area').inert,true);
    app.toggleInfo();assert.equal(env.document.getElementById('visual-area').inert,false);
    app.setUIHidden(true);assert.equal(env.document.getElementById('ui-container').inert,true);
});
test('a late resume completion is cancelled without resurrecting old audio',async()=>{
    const env=environment(),app=env.app(),gate=deferred();env.document.getElementById('soundSelect').value='audio/yrrpheus_coherence.mp3';
    await app.start();const media=app.audio.audioEl;app.pauseSession();env.Media.playHook=()=>gate.promise;
    const resuming=app.resumeSession();await new Promise(setImmediate);app.stop();gate.resolve();await resuming;
    assert.equal(app.sessionState,'idle');assert.equal(media.paused,true);assert.equal(app.audio.transport,null);
});
test('changing rhythm while paused starts a newly aligned transport on deliberate resume',async()=>{
    const env=environment(),app=env.app();await app.start();env.advance(2150);app.pauseSession();
    env.document.getElementById('inTime').value=4;env.document.getElementById('outTime').value=4;
    await app.resumeSession();assert.deepEqual(plain(app.pacingPattern),[4,0,4,0]);
    assert.ok(app.audio.position(false)<0);assert.equal(app.elapsedBeforeTransport,2);app.stop();
});
test('the session summary is the only modal even if information was open at the end',async()=>{
    const env=environment(),app=env.app();await app.start();app.toggleInfo();env.advance(35000);app.stop();
    assert.equal(env.document.getElementById('info-overlay').classList.contains('visible'),false);
    assert.equal(env.document.getElementById('summary-modal').inert,false);
    assert.equal(env.document.getElementById('ui-container').inert,true);
});
test('no-audio mode works without Web Audio and uses a monotonic clock',async()=>{
    const env=environment();const audio=new env.GentleAudio();await audio.play('none');env.advance(1234);
    assert.equal(audio.transport.clock,'monotonic');assert.equal(audio.position(),1.234);audio.stop();
});
test('output latency is accounted for without changing the source clock',async()=>{
    const env=environment(),app=env.app();env.audioContext.outputLatency=0.04;await app.start();env.advance(1150);
    assert.ok(Math.abs(app.audio.position(false)-1)<1e-9);assert.ok(Math.abs(app.audio.position(true)-0.96)<1e-9);app.stop();
});
test('all locked targets remain unchanged when mutating color only',()=>{
    const env=environment(),app=env.app();const recipe=plain(app.visualRecipe),corners=plain(app.labPadCorners),color=app.currentColorValue;
    app.visualTargets=new Set(['color']);app.mutateVisual();
    assert.deepEqual(plain(app.visualRecipe),recipe);assert.deepEqual(plain(app.labPadCorners),corners);assert.notEqual(app.currentColorValue,color);
});
test('unselected rotation is preserved through repeated mutations',()=>{
    const env=environment(),app=env.app();app.visualTargets.delete('rotation');app.setRotationControl(-0.27);
    for(let i=0;i<12;i++){app.mutateVisual();assert.equal(app.visualRecipe.rotation,-0.27);}
});
test('selecting the already-active renderer is not a destructive reactivation',()=>{
    const env=environment(),app=env.app();let calls=0;app.infiniteViz.setActive=()=>calls++;app.viz.setActive=()=>calls++;
    app.setVisualEngine('three');assert.equal(calls,0);
});
test('XY crossfade continuously preserves the exact four corner weights',()=>{
    const env=environment(),app=env.app();app.labPadCorners={tl:0,tr:2,bl:6,br:7};
    let total;app.infiniteViz.setFamilyMix=(families,weights)=>{total={families,weights};};
    for(let i=0;i<=100;i++) { const x=i/100,y=0.37;app.updateXY(x,y);env.render();
        assert.deepEqual(plain(total.families),[0,2,6,7]);assert.ok(Math.abs(total.weights.reduce((a,b)=>a+b,0)-1)<1e-12);
        assert.ok(Math.abs(total.weights[0]-(1-x)*(1-y))<1e-12);
    }
});
test('media permission is requested synchronously from the initiating action',async()=>{
    const env=environment(),app=env.app();let requested=false;env.Media.playHook=()=>{requested=true;};
    env.document.getElementById('soundSelect').value='audio/yrrpheus_coherence.mp3';
    const starting=app.start();assert.equal(requested,true);await starting;app.stop();
});
test('both visual engines consume the synchronized breath without a second timing lag',()=>{
    const env=environment();const classic={breathValue:0.3,breathTarget:0.3},lab={breath:0.3,uniforms:{uBreath:{value:0.3}}};
    env.BreathVisuals.prototype.setBreathState.call(classic,0.8,'in',true);
    env.InfiniteVisuals.prototype.setBreathState.call(lab,0.8,'in',true);
    assert.equal(classic.breathValue,0.8);assert.equal(lab.uniforms.uBreath.value,0.8);
});
test('tunnel camera travel has no discontinuity at former wrap boundaries',()=>{
    const expression=html.match(/const tunnelTravel = (.*);/)[1];
    const travel=new Function('flowTime','motion', 'return (function(){return '+expression.replaceAll('tunnelBlend','1')+'}).call({flowTime, recipe:{motion}})');
    for(const motion of [0,0.5,1]){
        const period=1.8/(0.08+motion*0.22);
        for(let n=1;n<10;n++)assert.ok(Math.abs(travel(n*period-0.001,motion)-travel(n*period+0.001,motion))<0.002);
    }
});
test('sampled 30fps phase changes remain within one frame of scheduled cues',async()=>{
    const env=environment(),app=env.app();await app.start();let seconds=0;
    for(let phaseIndex=1;phaseIndex<=20;phaseIndex++) {
        const boundary=0.15+phaseIndex*5.5;
        const scheduleAt=boundary-0.2;env.advance((scheduleAt-seconds)*1000);seconds=scheduleAt;env.schedule();
        const frameAt=Math.ceil(boundary*30)/30;env.advance((frameAt-seconds)*1000);seconds=frameAt;env.render();
        assert.equal(env.document.getElementById('instruction').textContent,phaseIndex%2?'Ausatmen':'Einatmen');
        assert.ok((frameAt-boundary)*1000 <= 1000/30+1e-6);
        assert.equal(app.syncDiagnostics.sourceSeconds,app.audio.position(true));
    }
    app.stop();
});
test('grabbing a slider thumb preserves its value and lost capture finishes the drag',()=>{
    const env=environment(),app=env.app();const slider=env.document.getElementById('lab-light');slider.value='0.8';
    const pointer=(type,x)=>({type,pointerId:1,isPrimary:true,button:0,clientX:x,preventDefault(){}});
    slider.dispatchEvent(pointer('pointerdown',10+260*0.8));assert.equal(Number(slider.value),0.8);
    slider.dispatchEvent(pointer('pointermove',10+260*0.6));assert.equal(Number(slider.value),0.6);
    slider.dispatchEvent(pointer('lostpointercapture',10+260*0.6));const value=slider.value;
    slider.dispatchEvent(pointer('pointermove',10));assert.equal(slider.value,value);
    assert.equal(app.visualRecipe.light,0.6);
});
test('disabled range inputs reject pointer edits',()=>{
    const env=environment();env.app();const slider=env.document.getElementById('lab-light');slider.disabled=true;const before=slider.value;
    slider.dispatchEvent({type:'pointerdown',pointerId:1,isPrimary:true,button:0,clientX:150,preventDefault(){}});
    assert.equal(slider.value,before);
});
test('rotation has a true still center and symmetric limits',()=>{
    const env=environment(),app=env.app();
    assert.equal(app.setRotationControl(0.01),0);assert.equal(app.setRotationControl(-0.01),0);
    assert.equal(app.setRotationControl(-2),-1);assert.equal(app.setRotationControl(2),1);
});
