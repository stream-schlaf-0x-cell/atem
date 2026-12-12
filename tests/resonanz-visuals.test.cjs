const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const doc={getElementById:()=>({style:{},classList:{toggle(){}},setAttribute(){}}),body:{classList:{toggle(){}},style:{setProperty(){}}}};
const scope={window:{},document:doc,navigator:{},performance,console};
const {families,geometry,Atlas,App,Renderer}=vm.runInNewContext(html.slice(html.indexOf('    const safeStorage'),html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"))+
    '\n({families:VISUAL_FAMILIES,geometry:typeof atlasGeometry==="function"&&atlasGeometry,Atlas:typeof SpatialAtlas==="function"&&SpatialAtlas,App:BreathApp,Renderer:InfiniteVisuals})',scope);
const ids='tidal-glass thermal ember-sail strata twin-galaxies vortex-ring field-lines eclipse lightwell dust-dune prism caustics mobius-silk chladni-plate folded-star quasicrystal liquid-glass deep-current polar-light interference star-nebula'.split(' ');
test('the atlas appends bilingual stable IDs',()=>{
    assert.deepEqual(Array.from(families.slice(14),f=>f.id),ids);
    for(const f of families.slice(14)) assert(f.name&&f.en);
});
test('every seed produces finite distinctive three-dimensional breathing surfaces even at low detail',()=>{
    assert.ok(geometry,'no shared world-space atlas yet');
    const signatures=new Set();
    for(let i=14;i<35;i++){
        const low=geometry(i,71,false),full=geometry(i,71,true);
        assert(low.position.length>45 && low.position.length<full.position.length,ids[i-14]);
        assert.deepEqual(low,geometry(i,71,false));
        assert.notDeepEqual(low.position,geometry(i,73,false).position);
        let travel=0,minZ=Infinity,maxZ=-Infinity;
        for(let j=0;j<low.position.length;j+=3){
            for(let k=0;k<3;k++) assert(Number.isFinite(low.open[j+k])&&Number.isFinite(low.position[j+k]));
            travel=Math.max(travel,Math.hypot(...[0,1,2].map(k=>low.open[j+k]-low.position[j+k])));
            minZ=Math.min(minZ,low.position[j+2]);maxZ=Math.max(maxZ,low.position[j+2]);
        }
        assert(travel>.25 && maxZ-minZ>.08,ids[i-14]);signatures.add(JSON.stringify(low.position.slice(0,30)));
    }
    assert.equal(signatures.size,21);
});
test('light currents retain their material and depth as the mesh resolution changes',()=>{
    for(let i=30;i<35;i++) for(const seed of [0,71,244149,0xffffffff]){
        const low=geometry(i,seed,false),full=geometry(i,seed,true);
        for(const mesh of [low,full]){
            assert.equal(mesh.weave?.length,mesh.position.length,ids[i-14]);
            assert(mesh.weave.every(Number.isFinite));
            assert(mesh.index.every(j=>j<mesh.ink.length));
            assert(mesh.ink.length<10000,'bounded surface budget');
        }
        const points=new Set();
        const key=(mesh,j)=>[...mesh.weave.subarray(j,j+3),...mesh.position.subarray(j,j+3),...mesh.open.subarray(j,j+3)].join(',');
        for(let j=0;j<full.position.length;j+=3)points.add(key(full,j));
        for(let j=0;j<low.position.length;j+=3)assert(points.has(key(low,j)),ids[i-14]);
    }
});
test('fallback light is painted in connected paths rather than overlapping triangle tiles',()=>{
    scope.Path2D=class{moveTo(){}lineTo(){}closePath(){}};
    const r={seed:71,scale:.54,depth:.5,form:.5,colorVariance:.86,light:.78,atmosphere:.43,complexity:.72,chaos:.28,motion:.37};
    const atlas=new Atlas(),ctx={fillRect(){},fill(){this.tiles++},save(){},restore(){},beginPath(){this.n=0;},moveTo(){},
        lineTo(x,y){assert(Number.isFinite(x+y));this.n++},stroke(){if(this.n>8)this.arcs++;}};
    for(let i=30;i<35;i++){
        ctx.tiles=ctx.arcs=0;
        atlas.sync([{family:i,weight:1}],r,false,null,null);
        atlas.project(ctx,390,844,.45,.6,.64,r,{r:94,g:114,b:145},{r:7,g:7,b:9},0,3.8);
        assert.equal(ctx.tiles,0,ids[i-14]);
        assert(ctx.arcs>=8,ids[i-14]);
    }
});
test('crossfade groups identical atlas corners and keeps the remaining physical surfaces present',()=>{
    const r=Object.create(Renderer.prototype);
    Object.assign(r,{projection:{},particleLayers:[],mixStrength:0});
    r.setFamilyMix([14,19,14,29],[.25,.25,.25,.25]);
    assert.deepEqual(Array.from(r.atlasMix||[],x=>[x.family,x.weight]),[[14,.5],[19,.25],[29,.25]]);
    r.setFamilyMix([14,19,14,29],[0,1,0,0]);assert.deepEqual(Array.from(r.atlasMix,x=>[x.family,x.weight]),[[19,1]]);
});
test('the silk reads as a folded horizontal loop, not the circular silhouette of the vortex',()=>{
    const aspect=family=>{const p=geometry(family,71,false).open,x=[],y=[];for(let i=0;i<p.length;i+=3){x.push(p[i]);y.push(p[i+1]);}
        return (Math.max(...x)-Math.min(...x))/(Math.max(...y)-Math.min(...y));};
    assert(aspect(26)>aspect(19)*1.32);
});
test('material stays local: off and reduced motion are quiet, manual orientation and breath remain available',()=>{
    assert.equal(Atlas.material(false),0);
    scope.window.app={musicResonance:{material:{energy:.6,pulse:.8}}};
    assert.equal(Atlas.material(true),0);assert(Atlas.material(false)>.6);
    const r=Object.assign(Object.create(Renderer.prototype),{manualYaw:0,manualPitch:0,reducedMotion:true});
    r.rotateManual(180,120);assert(r.manualYaw>.5&&r.manualPitch>.2);assert.equal(r.manualVelocityYaw,0);
    assert(Atlas.opening(.9,.6)-Atlas.opening(.1,.6)>.5);
    // Both renderers must fit portrait and landscape with the very same perspective.
    const recipe={form:.5,scale:.5,depth:.5};
    assert(Atlas.modelScale(.5,recipe)<Atlas.modelScale(1,recipe));
    assert.equal(Atlas.modelScale(2,recipe),Atlas.modelScale(1,recipe));
    assert(Atlas.modelScale(1,{...recipe,scale:1})>Atlas.modelScale(1,recipe));
    delete scope.window.app;
});
test('no-WebGL enters a reachable lab, and undo restores the actual corner assignment and XY',()=>{
    const a=Object.create(App.prototype);
    Object.assign(a,{infiniteViz:{available:false,projection:{},setActive(){}},viz:{setActive(){},setHybridMix(){}},visualRecipe:{seed:3},labPadCorners:{tl:14,tr:3,bl:19,br:14},currentX:.2,currentY:.7,threePadInitialized:true,visualHistoryStack:[],visualHistoryIndex:-1,
        updateXY(x,y){this.currentX=x;this.currentY=y;},updateLabMix(){},updateDropdownOptions(){},applyVisualRecipe(r){this.visualRecipe=r;},triggerVisualPulse(){}});
    a.setVisualEngine('three');assert.equal(a.visualEngine,'projection');
    a.rememberVisualRecipe();a.labPadCorners.tl=29;a.currentX=.9;a.visualRecipe={seed:4};a.rememberVisualRecipe();a.visualHistory(-1);
    assert.equal(a.labPadCorners.tl,14);assert.equal(a.currentX,.2);assert.equal(a.visualRecipe.seed,3);
});
test('a corner change and a centred pure preset can each be undone and redone through their real handlers',()=>{
    const a=Object.create(App.prototype);doc.querySelectorAll=()=>[];
    Object.assign(a,{visualEngine:'projection',visualRecipe:{seed:3},labPadCorners:{tl:14,tr:3,bl:19,br:14},currentX:.2,currentY:.7,visualHistoryStack:[],visualHistoryIndex:-1,
        updateXY(x,y){this.currentX=x;this.currentY=y;},updateThemeColor(){},setVisualEngine(){},resetVisualOrientation(){},updateDropdownOptions(){},
        applyVisualRecipe(r,remember){this.visualRecipe={...r};if(remember)this.rememberVisualRecipe();},triggerVisualPulse(){}});
    a.rememberVisualRecipe();a.updateCorner('br','29');a.loadPureSet(5,null);
    assert.equal(a.visualHistoryStack.length,3);a.visualHistory(-1);
    assert.deepEqual({...a.labPadCorners},{tl:14,tr:3,bl:19,br:29});assert.equal(a.currentX,.2);
    a.visualHistory(-1);assert.equal(a.labPadCorners.br,14);a.visualHistory(1);assert.equal(a.labPadCorners.br,29);
    a.visualHistory(1);assert.equal(a.currentX,.5);assert.equal(a.currentY,.5);assert.equal(a.labPadCorners.tl,5);
});
test('projection hides its stale solo when jumping directly to sub-threshold weight beside Classic',()=>{
    const r=Object.assign(Object.create(Renderer.prototype),{projection:{},particleLayers:[]}),values=[];
    const prev=doc.body.style;doc.body.style={setProperty:(name,value)=>values.push(value)};
    try { r.setFamilyMix([14,9,9,9],[1,0,0,0]);r.setFamilyMix([14,9,9,9],[.0005,.9995,0,0]);
        assert.deepEqual(values,['1','0']); }finally{doc.body.style=prev;}
});
test('a tiny move into a four-corner mix preserves the dominant projection mesh',()=>{
    const r=Object.create(Renderer.prototype),atlas=new Atlas(),corners=[19,14,23,27],t=.00001;
    const budget={level:3,begin:()=>true,pixelRatio:()=>1,finish(){}};
    // Omit only rasterisation: setFamilyMix, frame detail selection, geometry construction
    // and mesh caching run unchanged. The source mesh, not a coincidentally similar pixel, matters.
    atlas.project=()=>{};
    Object.assign(r,{projection:{},active:true,atlas,frameBudget:budget,canvas:{clientWidth:320,clientHeight:240},
        recipe:{seed:71,complexity:.9,response:.6,rotation:0},reducedMotion:true,lastFrame:0,breath:.5,shownBreath:.5,flowTime:0});
    const saved=scope.requestAnimationFrame;scope.requestAnimationFrame=()=>1;
    try {
        r.setFamilyMix(corners,[1,0,0,0]);r.animate(16);const original=atlas.layers.get(19);
        assert.equal(original.fine,true);
        r.setFamilyMix(corners,[(1-t)*(1-t),t*(1-t),t*(1-t),t*t]);r.animate(32);
        assert.equal(atlas.layers.size,4);
        assert(atlas.layers.get(19).data===original.data,'a corner weight changed the dominant mesh');
        budget.level=1;r.animate(48);
        assert.equal(atlas.layers.get(19),original,'a visible surface cannot jump to a different topology');
        r.recipe.seed++;r.animate(64);assert.equal(atlas.layers.get(19).fine,false,'new surfaces honour the measured budget');
        budget.level=3;r.recipe.complexity=.4;r.recipe.seed++;r.animate(80);
        assert.equal(atlas.layers.get(19).fine,false,'authored complexity still selects detail');
    } finally {scope.requestAnimationFrame=saved;}
});
test('an active lab migrates once after a loss, while Classic and detached restore keep the current engine',()=>{
    const target=new EventTarget(),r=Object.assign(Object.create(Renderer.prototype),{canvas:target,available:true,active:true,enableProjection(){this.canvas=new EventTarget();this.projection={};}});
    const app=Object.assign(Object.create(App.prototype),{visualEngine:'canvas',setVisualEngine(){this.visualEngine='projection';}});
    const win=new EventTarget(),oldwin=scope.window;scope.window=win;scope.CustomEvent=CustomEvent;
    try {app.listenForVisualFallback();r.listenForContextLoss();target.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));
        assert.equal(app.visualEngine,'canvas');app.visualEngine='three';target.dispatchEvent(new Event('webglcontextrestored'));assert.equal(app.visualEngine,'three');
        const fresh=new EventTarget();r.canvas=fresh;r.listenForContextLoss();fresh.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));assert.equal(app.visualEngine,'projection');
    } finally {scope.window=oldwin;}
});
test('music-off projection controls change surface paint, never the projected silhouette',()=>{
    scope.Path2D=class {constructor(){this.count=0;this.sum=0;}moveTo(x,y){this.count++;this.sum+=x+y;}lineTo(){}closePath(){}};
    const atlas=new Atlas(),recipe={seed:71,scale:.6,depth:.5,form:.5,colorVariance:.5,light:.65,atmosphere:.25,complexity:.45,chaos:.2,motion:.3};
    const ctx={fillRect(){},fill(path){this.log.push([this.fillStyle,path.count,Math.round(path.sum)]);}};
    const paint=(options,elapsed=0)=>{const r={...recipe,...options};atlas.sync([{family:23,weight:1}],r,false,null,null);ctx.log=[];
        atlas.project(ctx,400,300,0,0,.62,r,{r:160,g:92,b:70},{r:10,g:10,b:10},0,Atlas.advance(2,elapsed*1000,r.motion));
        return {log:JSON.stringify(ctx.log),points:Array.from(atlas.layers.get(23).screen)};};
    const before=paint({});
    for(const k of ['motion','chaos','atmosphere','complexity']){const after=paint({[k]:1});assert.notEqual(after.log,before.log,k);assert.deepEqual(after.points,before.points,k);}
    assert.equal(paint({motion:0},1).log,paint({motion:0},4).log);
    assert.notEqual(paint({motion:1},1).log,paint({motion:1},4).log);
    atlas.sync([{family:23,weight:.75},{family:22,weight:.25}],recipe,false,null,null);assert.equal(atlas.layers.get(23).lightwell,.25);
    atlas.sync([{family:23,weight:1}],recipe,false,null,null);assert.equal(atlas.layers.get(23).lightwell,0);
    atlas.sync([{family:22,weight:1}],recipe,false,null,null);assert.equal(atlas.layers.get(22).lightwell,0);
});
