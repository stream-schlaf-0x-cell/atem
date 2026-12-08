const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8');
const doc={getElementById:()=>({style:{},classList:{toggle(){}},setAttribute(){}}),body:{classList:{toggle(){}},style:{setProperty(){}}}};
const scope={window:{},document:doc,navigator:{},performance,console};
const {families,geometry,Atlas,App,Renderer}=vm.runInNewContext(html.slice(html.indexOf('    const safeStorage'),html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"))+
    '\n({families:VISUAL_FAMILIES,geometry:typeof atlasGeometry==="function"&&atlasGeometry,Atlas:typeof SpatialAtlas==="function"&&SpatialAtlas,App:BreathApp,Renderer:InfiniteVisuals})',scope);
const ids='tidal-glass thermal ember-sail strata twin-galaxies vortex-ring field-lines eclipse lightwell dust-dune prism caustics mobius-silk chladni-plate folded-star quasicrystal'.split(' ');
test('the atlas appends bilingual stable IDs',()=>{
    assert.deepEqual(Array.from(families.slice(14),f=>f.id),ids);
    for(const f of families.slice(14)) assert(f.name&&f.en);
});
test('every seed produces finite distinctive three-dimensional breathing surfaces even at low detail',()=>{
    assert.ok(geometry,'no shared world-space atlas yet');
    const signatures=new Set();
    for(let i=14;i<30;i++){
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
    assert.equal(signatures.size,16);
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
