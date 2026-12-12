const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process'),crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const baseline=cp.execFileSync('git',['show','a760d04:index.html'],{encoding:'utf8',maxBuffer:4000000});
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
const block=(html,begin,end)=>html.slice(html.indexOf(begin),html.indexOf(end));
function subjects(html=source) {
    const context={window:{devicePixelRatio:1},navigator:{hardwareConcurrency:8},console};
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
    assert.equal(hash(block(source,'    const VISUAL_FAMILIES','    class InfiniteVisuals')),hash(block(baseline,'    const VISUAL_FAMILIES','    class InfiniteVisuals')));
    const current=subjects(), prior=subjects(baseline);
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
test('adding the optional ramp does not replace the fixed scheduler or original start controls',()=>{
    const prior=cp.execFileSync('git',['show','de0c8c3:index.html'],{encoding:'utf8',maxBuffer:4000000});
    const currentApp=subjects().BreathApp.prototype, priorApp=subjects(prior).BreathApp.prototype;
    for (const method of ['loop','phase','loadPreset','setDuration','updateInfoPanel','getBreathCycleDuration']) {
        assert.equal(currentApp[method].toString(),priorApp[method].toString(),method);
    }
    assert.equal(currentApp.syncAudioAndPacer.toString().replace(' || this.slowingSession',''),priorApp.syncAudioAndPacer.toString());
    const menu=html=>block(html,'    <div id="ui-container">',html.includes('    <div id="session-hud">') ? '    <div id="session-hud">' : '    <button id="tap-float">')
        .replace(/        <details id="slowing-settings">[\s\S]*?<\/details>\n/,'')
        .replace(/^ *<p id="slowing-(?:message|sounds)".*<\/p>\n/gm,'')
        .replace(/ data-fixed-breath/g,'');
    assert.equal(menu(source),menu(prior));
    assert.equal(block(source,'    <div id="xy-pad-window">','    <script>'),block(prior,'    <div id="xy-pad-window">','    <script>'));
});
test('startup uses the existing curated generator across all fourteen families and enables both drives',()=>{
    const {BreathApp}=subjects(),seen=new Set();
    assert.equal(typeof BreathApp.prototype.initializeVisualExperience,'function');
    for(let i=0;i<1000;i++) {
        const app=Object.create(BreathApp.prototype);
        Object.assign(app,{visualRecipe:{family:0},selectedVisualOption:0,visualTargets:new Set(),colorDriftActive:false,
            nextVisualSeed:()=>crypto.randomBytes(4).readUInt32LE(0)||1,
            randomizeVisualLab(family){this.generated=this.beautifulVisualRecipe(this.nextVisualSeed(),family,false);},
            toggleDrift(value){this.visualDrive=value;},toggleColorDrift(){this.colorDriftActive=!this.colorDriftActive;}});
        app.initializeVisualExperience();seen.add(app.generated.selectedFamily);
        assert.equal(app.visualDrive,true);assert.equal(app.colorDriftActive,true);
        assert(app.generated.light>=.42 && app.generated.light<=.94);
    }
    assert.equal(seen.size,14);
});
test('the public random button routes to all fourteen existing families, not the old six-mode path',()=>{
    const {BreathApp,context}=subjects();
    context.document={getElementById:()=>({value:'',innerText:''}),querySelectorAll:()=>[],querySelector:()=>null};
    const app=Object.create(BreathApp.prototype);
    Object.assign(app,{padCorners:{},nextVisualSeed:()=>1,updateThemeColor(){},updateXY(){},updateDropdownOptions(){},
        selectVisualFamily(family){this.selected=family;},randomizeVisualLab(){this.fullRandom=true;}});
    app.randomizeVisuals(false);assert.equal(app.selected,8);
    app.randomizeVisuals();assert.equal(app.fullRandom,true);
});
