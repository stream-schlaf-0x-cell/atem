const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process'),crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const baseline=cp.execFileSync('git',['show','a760d04:index.html'],{encoding:'utf8',maxBuffer:4000000});
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const block=(html,begin,end)=>html.slice(html.indexOf(begin),html.indexOf(end));
function subjects(html=source) {
    const context={window:{devicePixelRatio:1},navigator:{hardwareConcurrency:8},console,location:{search:''},URLSearchParams};
    vm.createContext(context);
    const main=html.slice(html.indexOf('    const safeStorage'),html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"));
    vm.runInContext(main+'\nthis.subjects={SeededRandom,BreathApp,BreathVisuals,InfiniteVisuals,VISUAL_FAMILIES};',context);
    return {...context.subjects,context};
}
test('inline scripts parse and element IDs remain unique',()=>{
    for(const item of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(item[1]);
    const ids=[...source.slice(0,source.indexOf('    <script>')).matchAll(/\bid="([^"]+)"/g)].map(item=>item[1]);
    assert.equal(new Set(ids).size,ids.length);
});
test('authored shapes, shaders, palette formulas and family ranges still match the original look',()=>{
    const current=subjects(), prior=subjects(baseline);
    assert.deepEqual(JSON.parse(JSON.stringify(current.VISUAL_FAMILIES.slice(0,14))),JSON.parse(JSON.stringify(prior.VISUAL_FAMILIES)));
    assert.equal(hash(block(source,'    const THREE_FAMILY_COUNT','    class SpatialAtlas')),hash(block(baseline,'    const THREE_FAMILY_COUNT','    class InfiniteVisuals')));
    for (const [renderer,methods] of [['InfiniteVisuals',['buildParticles','buildNebula','buildCore','buildRings','reseed','setColor']],
            ['BreathVisuals',['renderCircle','renderRipple','renderLuma','renderLeere','renderAura','refreshColorPalette']]]) {
        for (const method of methods) {
            // Allow only the continuous phase clock and the near-zero XY highlight envelope.
            const authored=current[renderer].prototype[method].toString()
                .replaceAll('uniform vec2 uMotionTime;uniform float', 'uniform float')
                .replace('uniform vec2 uMotionTime; uniform float', 'uniform float')
                .replace('float travel=(0.025*uFlowTime+uMotionTime.y*0.96)*energy;', 'float speed=(0.025+kinetic*0.96)*energy;')
                .replace('float travel,float arms','float speed,float arms').replace('breathe,travel,arms','breathe,speed,arms')
                .replaceAll('travel','uFlowTime*speed')
                .replaceAll(/\(uFlowTime\*(0\.\d+)\+uMotionTime\.y\*(\d\.\d+)\)/g,'uFlowTime*($1+kinetic*$2)')
                .replace('(uFlowTime+uMotionTime.x)*0.07','uFlowTime*(0.07+uMotion*0.07)')
                .replace('uResponse, uLayerWeight;', 'uResponse;')
                .replace('*smoothstep(0.0,0.12,uLayerWeight)', '')
                .replace(/this\.visualTime \* (0\.\d+) \+ this\.randomnessTime \* (0\.\d+)/g,'this.visualTime * ($1 + this.randomness * $2)');
            assert.equal(authored,prior[renderer].prototype[method].toString(),renderer+'.'+method);
        }
    }
    const scripts=html=>[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(item=>item[1]);
    assert.equal(hash(scripts(source)[0]),hash(scripts(baseline)[0]));
});
test('the curated recipe generator is unchanged from the previous live version',()=>{
    assert.equal(hash(subjects().BreathApp.prototype.beautifulVisualRecipe.toString()),hash(subjects(baseline).BreathApp.prototype.beautifulVisualRecipe.toString()));
});
test('the audio controller remains exactly the previous live version',()=>{
    assert.equal(hash(block(source,'    class GentleAudio','    const quotes')),hash(block(baseline,'    class GentleAudio','    const quotes')));
});
test('with beat linking off the original scheduler keeps asymmetric phases, holds and absolute boundaries',async()=>{
    const config={inTime:4,holdFullTime:7,outTime:8,holdEmptyTime:2};
    const {BreathApp,context}=subjects();
    context.document={getElementById:id=>({value:config[id],classList:{remove(){}}})};
    const a=Object.create(BreathApp.prototype),calls=[],signal={aborted:false};
    a.isRunning=true; a.musicResonance={pace:{active:false},linkedHalf(){throw Error('unexpected link');}};
    a.phase=async(_,dur,startV,endV,col,s,start)=>{calls.push([dur,startV,endV,start]);if(calls.length===4)s.aborted=true;return start+dur*1000;};
    await a.loop(signal,5000);
    assert.deepEqual(calls,[[4,0,1,5000],[7,1,1,9000],[8,1,0,16000],[2,0,0,24000]]);
});
test('adding the optional modes does not replace the original start controls',()=>{
    const prior=cp.execFileSync('git',['show','de0c8c3:index.html'],{encoding:'utf8',maxBuffer:4000000});
    const currentApp=subjects().BreathApp.prototype, priorApp=subjects(prior).BreathApp.prototype;
    for (const method of ['loadPreset','setDuration','getBreathCycleDuration']) {
        assert.equal(currentApp[method].toString(),priorApp[method].toString(),method);
    }
    // Exempt only the translated UI write: all timing, generator and absolute-boundary logic remains guarded.
    const normalizeUI=method=>method.toString().replace(/say\((instruction|document\.getElementById\('instruction'\)), ([^;]+)\);/g,'$1.innerText = $2;').replace(/ +$/gm,'');
    assert.equal(normalizeUI(currentApp.phase),normalizeUI(priorApp.phase));
    assert.equal(normalizeUI(currentApp.syncAudioAndPacer).replace(' || this.slowingSession',''),normalizeUI(priorApp.syncAudioAndPacer));
    const menu=html=>block(html,'    <div id="ui-container">',html.includes('    <div id="session-hud">') ? '    <div id="session-hud">' : '    <button id="tap-float">')
        .replace(/        <details id="slowing-settings">[\s\S]*?<\/details>\n/,'')
        .replace(/^ *<p id="slowing-(?:message|sounds)".*<\/p>\n/gm,'')
        .replace(/^ *<button (?:type="button" id="open-music-settings"|id="music-mic-badge")[^\n]*\n/gm,'')
        .replace(/^ *<option value="audio\/(?:accede_atem_track-5_5|altus_session3)\.mp3">[^\n]*\n/gm,'')
        .replace(/ data-fixed-breath/g,'');
    assert.equal(menu(source),menu(prior));
    const originalEditor=html=>block(html,'    <div id="xy-pad-window">','    <div id="info-overlay"')
        .replace('35 Formen · ein gemeinsamer Editor','14 Formen · ein gemeinsamer Editor')
        .replace(/<div class="lab-section-caption"><label for="family-group">Formen<\/label><select id="family-group"[^>]*>[^\n]*?<\/select><\/div>/,'<div class="lab-section-caption" aria-hidden="true">Formen</div>');
    assert.equal(originalEditor(source),originalEditor(prior));
});
test('startup uses the curated generator across all 35 families and enables both drives',()=>{
    const {BreathApp}=subjects(),seen=new Set();
    assert.equal(typeof BreathApp.prototype.initializeVisualExperience,'function');
    for(let i=0;i<1000;i++) {
        const app=Object.create(BreathApp.prototype);
        Object.assign(app,{visualRecipe:{family:0},selectedVisualOption:0,visualTargets:new Set(),colorDriftActive:false,
            nextVisualSeed:()=>i+1,
            randomizeVisualLab(family){this.generated=this.beautifulVisualRecipe(this.nextVisualSeed(),family,false);},
            toggleDrift(value){this.visualDrive=value;},toggleColorDrift(){this.colorDriftActive=!this.colorDriftActive;}});
        app.initializeVisualExperience();seen.add(app.generated.selectedFamily);
        assert.equal(app.visualDrive,true);assert.equal(app.colorDriftActive,true);
        assert(app.generated.light>=.42 && app.generated.light<=.94);
    }
    assert.equal(seen.size,35);
});
test('study links pin their material, and only the four-way mix starts a slow XY orbit',()=>{
    const {BreathApp,context}=subjects();
    context.document={getElementById:()=>({})};
    for (const [slug,expected] of [['seide',14],['strom',15],['glas',30],['tiefsee',31],['polarlicht',32],['interferenz',33],['sternennebel',34],['mix',[30,31,32,34]]]){
        context.location.search='?studie='+slug;
        const app=Object.assign(Object.create(BreathApp.prototype),{
            nextVisualSeed(){throw new Error('random study seed')},updateThemeColor(){},buildFamilySelector(){},
            applyVisualRecipe(r){this.visualRecipe=r},updateXY(x,y){this.x=x;this.y=y;},setVisualEngine(){},
            toggleDrift(v){this.drive=v},updateDropdownOptions(){},rememberVisualRecipe(){}
        });
        app.initializeVisualExperience();
        const mix=Array.isArray(expected);
        assert.deepEqual(Object.values(app.labPadCorners),mix?expected:Array(4).fill(expected));
        assert.equal(!!app.drive,mix);
        assert.equal(app.y,.5);assert.equal(app.x,mix ? .82 : .5);
        const first=app.visualRecipe;app.initializeVisualExperience();assert.deepEqual(app.visualRecipe,first);
    }
});
test('the public random button routes to the extended library, not the old six-mode path',()=>{
    const {BreathApp,context}=subjects();
    context.document={getElementById:()=>({value:'',innerText:''}),querySelectorAll:()=>[],querySelector:()=>null};
    const app=Object.create(BreathApp.prototype);
    Object.assign(app,{padCorners:{},nextVisualSeed:()=>1,updateThemeColor(){},updateXY(){},updateDropdownOptions(){},
        selectVisualFamily(family){this.selected=family;},randomizeVisualLab(){this.fullRandom=true;}});
    app.randomizeVisuals(false);assert.equal(app.selected,21);
    app.randomizeVisuals();assert.equal(app.fullRandom,true);
});
