const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.slice(html.indexOf('    const safeStorage'), html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"));
const context = {window: {devicePixelRatio: 2}, navigator: {hardwareConcurrency: 8}, console};
const subjects = vm.runInNewContext(script + '\n({BreathApp, BreathVisuals, InfiniteVisuals, budget: typeof AdaptiveFrameBudget === "undefined" ? null : AdaptiveFrameBudget})', context);

function playFrames(gov, from, hz, duration, cost) {
    let frames = 0;
    for (let i = 1; i <= duration * hz; i++) {
        const stamp = from + (i * 1000 / hz);
        if (gov.begin(stamp)) {
            frames++;
            gov.finish(stamp, cost);
        }
    }
    return frames / duration;
}

test('a balanced scene presents 60 evenly paced frames on 60/120 Hz with headroom', () => {
    assert(subjects.budget, 'adaptive cadence is missing; the old 22.23 ms threshold skips alternate 60 Hz callbacks');
    for (const hz of [60, 120]) {
        const governor = new subjects.budget(3);
        playFrames(governor, 0, hz, 3, 2);
        const fps = playFrames(governor, 3000, hz, 4, 2);
        assert(fps >= 58 && fps <= 61, `${hz} Hz produced ${fps} fps`);
    }
});

test('sustained 100 ms frames reduce both pixels and detail, then headroom restores them', () => {
    assert(subjects.budget, 'the old load monitor drops all these samples');
    const governor = new subjects.budget(4);
    const initialPixels = governor.pixelRatio(1366, 1024, 2);
    const initialDetail = governor.profile.detail;
    playFrames(governor, 0, 10, 5, 28);
    assert(governor.pixelRatio(1366, 1024, 2) < initialPixels * .65);
    assert(governor.profile.detail < initialDetail * .65);
    playFrames(governor, 5000, 60, 24, 2);
    assert(governor.pixelRatio(1366, 1024, 2) >= initialPixels * .98);
    assert.equal(governor.profile.detail, initialDetail);
});

test('returning from a hidden view does not immediately lower detail', () => {
    assert(subjects.budget);
    const governor = new subjects.budget(3);
    playFrames(governor, 0, 60, 2, 2);
    const level = governor.level;
    governor.resetTiming();
    playFrames(governor, 120000, 60, 1, 2);
    assert(governor.level >= level);
});

test('a stable 30 or 40 Hz browser limit is not mistaken for overload', () => {
    for (const hz of [30, 40]) {
        const governor = new subjects.budget(3);
        playFrames(governor, 0, hz, 10, 2);
        assert.equal(governor.profile.detail, 1, `${hz} Hz leaves enough headroom for full detail`);
        for (let start = 10; start < 30; start++) {
            assert.equal(playFrames(governor, start * 1000, hz, 1, 2), hz);
            assert.equal(governor.profile.detail, 1, 'quality must not cycle between steps');
        }
    }
});

test('moving out of a browser power-saving limit does not halve the faster cadence',()=>{
    for (const [from,to] of [[30,40],[30,50],[40,50],[30,60],[60,120]]) for (const reset of [true,false]){
        const b=new subjects.budget(3);
        playFrames(b,0,from,8,2);
        if(reset)b.resetTiming();
        playFrames(b,8000,to,8,2);
        assert.equal(playFrames(b,16000,to,2,2),Math.min(60,to),from+' to '+to);
        assert.equal(b.profile.detail,1);
    }
});

test('a faster display is recognised even with a missed callback or a small timing wobble',()=>{
    for (const hz of [40,48,50]){
        const b=new subjects.budget(3);
        playFrames(b,0,30,6,2);
        let draws=0, callbacks=0;
        for(let i=1;i<=hz*12;i++){
            if(hz===40 && i%20===0)continue;
            const t=6000+i*1000/hz+(hz!==40 && i%5===0 ? 1.5 : 0);
            if(i>hz*6)callbacks++;
            if(b.begin(t)){b.finish(t,2);if(i>hz*6)draws++;}
        }
        assert.equal(draws,callbacks,'30 → '+hz+' Hz');
        assert.equal(b.profile.detail,1);
    }
});

test('ordinary timestamp jitter must not halve the frame rate or trip the load governor', () => {
    for (const hz of [60, 120]) {
        const b = new subjects.budget(3), draws = [];
        for(let i=1;i<=hz*10;i++){
            const t=i*1000/hz+(i%5===3 ? 1.8 : 0);
            if(b.begin(t)){b.finish(t,1.3);if(t>3000)draws.push(t);}
        }
        assert.ok(draws.length>=410 && draws.length<=430, hz+' Hz: '+draws.length+' frames in seven seconds');
        assert.ok(Math.max(...draws.slice(1).map((t,i)=>t-draws[i]))<21);
        assert.equal(b.profile.detail,1);
    }
});

test('a high tier that repeatedly overloads is not retried every few seconds',()=>{
    const b=new subjects.budget(3);
    let up=0;
    for(let i=1;i<=1800;i++){
        const t=i*1000/60,level=b.level;
        if(b.begin(t))b.finish(t,level>=3?13:3);
        if(level<b.level)up++;
    }
    assert.ok(up<=2,'attempts in 30 seconds: '+up);
});

test('software rendering retains a last-resort budget without capping healthy displays',()=>{
    const b=new subjects.budget(0);
    assert.ok(b.pixelRatio(1024,768,2)<=.55 && b.profile.detail<=.23);
    playFrames(b,0,60,24,2);
    assert.equal(b.profile.detail,1);
});

test('a brief launch stall does not turn a sharp first frame into a low resolution ladder', () => {
    const b=new subjects.budget(3);
    for(const [w,h] of [[390,844],[1024,1366]]){
        assert.ok(b.pixelRatio(w,h,3)>=1.5,'high density display starts sharp');
        assert.ok(b.pixelRatio(w,h,1)<=1);
    }
    playFrames(b,0,10,1,7);
    assert.ok(b.pixelRatio(390,844,3)>=1.5,'shader setup is not sustained overload');
    playFrames(b,1000,60,8,2);
    assert.ok(b.pixelRatio(390,844,3)>=1.99);
    assert.ok(b.pixelRatio(1024,1366,2)>=1.7);
});

test('quality changes keep the projected sprite diameter stable and do not soften classic overlays',()=>{
    const r=Object.create(subjects.InfiniteVisuals.prototype);
    Object.assign(r,{frameBudget:new subjects.budget(3),canvas:{parentElement:{}},renderer:{setDrawingBufferSize(){}},
        camera:{aspect:390/844},viewWidth:390,viewHeight:844,uniforms:{uPointScale:{value:0}},iosStandalone:true});
    const diameters=[];
    for(const level of [3,4,2,1,0]){
        r.frameBudget.level=level;r.resize();
        if(level===3)assert.ok(r.lastPixelWidth>=585,'standalone cannot cap a Retina phone at 1.32×');
        diameters.push(r.uniforms.uPointScale.value/r.renderPixelRatio);
    }
    assert.ok(Math.max(...diameters)-Math.min(...diameters)<.00001);
});

test('both bloom shaders keep the accumulated phase when the slider moves',()=>{
    const vertex=subjects.InfiniteVisuals.prototype.buildCore.toString();
    const waves=Array.from(vertex.matchAll(/float w=([^;]+);/g),match=>match[1]);
    assert.equal(waves.length,2,'smooth edges and wireframe');
    for (const expression of waves) {
        const height=motion=>vm.runInNewContext(expression,{sin:Math.sin,cos:Math.cos,p:{x:.5,y:.6},
            uForm:.45,uWarp:.4,kinetic:motion*motion,uFlowTime:1200,uMotionTime:{x:600,y:300}});
        assert.equal(height(.5),height(.501));
    }
});

test('particles are not popped on or off by stale XY weight bins',()=>{
    const r=Object.create(subjects.InfiniteVisuals.prototype);
    const layers=Array.from({length:4},()=>({points:{},uniforms:{uFamily:{},uLayerWeight:{}},geometry:{setDrawRange(_,n){this.count=n;}}}));
    Object.assign(r,{uniforms:{uCoreWeight:{}},mixStrength:1,particleLayers:layers,recipe:{density:.8,complexity:.5},qualityScale:1,minPoints:2000,maxPoints:9000});
    for(const x of [0,.001,.012,.021,.023,.025,.026,.043,.07,.5,.04,.019,.01,.001,0]){
        r.setFamilyMix([0,5,0,5],[1-x,x,0,0]);
        const layer=layers[1];
        assert.equal(layer.points.visible && layer.geometry.count>0,x>.002,'unexpected geometry cutoff at '+x);
        assert.equal(layer.points.visible,layer.geometry.count>0);
    }
});

test('mist does not flash on exhale or keep bright accents at zero opacity',()=>{
    const r=Object.create(subjects.BreathVisuals.prototype);
    let alpha;
    Object.assign(r,{initParticles:true,visualTime:0,pCount:1,intensity:1,breathValue:1,tapPulse:0,randomness:0,
        frameBudget:new subjects.budget(4),noise:{noise2D:()=>0},luminanceGain:()=>1,particleSprite:{},mistPresence:1,mistDetail:1,
        p_life:[100],p_maxLife:[200],p_x:[0],p_y:[0],p_vx:[0],p_vy:[0],p_baseAlpha:[.2],p_size:[1],
        ctx:{drawImage(){alpha=this.globalAlpha;}}});
    r.phase='in';r.renderMist(1,0);const first=alpha;
    r.phase='out';r.renderMist(1,0);assert.ok(Math.abs(first-alpha)<.01);
    r.renderMist(0,.15);assert.equal(alpha,0);
});

test('repeating the same visible palette does not reapply materials or CSS variables', () => {
    const calls = {colors:0, gl:0, properties:0};
    context.document = {body:{style:{setProperty:()=>{calls.properties++;}}}};
    const app = Object.create(subjects.BreathApp.prototype);
    app.viz = {refreshColorPalette:()=>{calls.colors++;}};
    app.infiniteViz = {setColor:()=>{calls.gl++;}};
    app.updateThemeColor(8);
    app.updateThemeColor(8.00001);
    assert.deepEqual(calls, {colors:1, gl:1, properties:2});
    app.updateThemeColor(40);
    assert.deepEqual(calls, {colors:2, gl:2, properties:4});
});
