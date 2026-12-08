const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const window = {devicePixelRatio:1};
const sandbox = {window, navigator:{hardwareConcurrency:4}, console, performance, setTimeout, clearTimeout, setInterval, clearInterval};
const code = html.slice(html.indexOf('    const safeStorage'), html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"));
const api = vm.runInNewContext(code + '\n(typeof ResonancePulse === "undefined" ? {} : {ResonancePulse, ResonancePace, MusicResonance})', sandbox);
function pulse() { assert.ok(api.ResonancePulse, 'missing local beat tracker'); return new api.ResonancePulse(); }
function music(p, bpm, hz, duration, offset=.19) {
    let prev=-1;
    for(let i=0;i<duration*hz;i++) {
        const t=i/hz, n=Math.floor((t-offset)*bpm/60), attack=n>=0 && n!==prev;
        p.sample(t, attack?.58:.028, attack?.32:.001); prev=n;
    }
}
test('time-stamped attacks lock to known tempos, not the display rate or a fixed submultiple',()=>{
    for(const bpm of [60,96,120]) for(const hz of [29,47]) {
        const p=pulse(); music(p,bpm,hz,12);
        assert.ok(p.locked); assert.ok(Math.abs(60/p.period-bpm)<2.1, 'estimated '+60/p.period+' for '+bpm);
        const off=Math.abs((((p.anchor-.19+p.period/2)%p.period+p.period)%p.period)-p.period/2);
        assert.ok(off<.065, 'phase tied to actual attacks');
    }
});
test('quiet, constant ambient and a single strike never invent a tempo; an old lock expires',()=>{
    const p=pulse();
    for(let i=0;i<350;i++) p.sample(i/30,.17+(i===80?.24:0),i===80?.4:.001);
    assert.equal(p.locked,false);
    const q=pulse();music(q,96,32,12);
    for(let i=0;i<180;i++) q.sample(12+i/32,0,0);
    assert.equal(q.locked,false); assert.ok(q.material.energy<.1); assert.ok(q.material.pulse<.04);
});
test('a repeating 96 BPM beat draws offset breath boundaries into phase within the consent corridor',()=>{
    assert.ok(api.ResonancePace, 'missing opt-in coupling');
    const pace=new api.ResonancePace(), beat={locked:true,period:.625,anchor:.25};
    assert.equal(pace.next(beat,0),null,'no action before consent');
    const offer=pace.offer(5,beat); assert.equal(offer.half,5);assert.equal(offer.beats,8);
    assert.equal(offer.min,4);assert.equal(offer.max,6);
    pace.enable(5,offer);let now=0, prev=5;
    for(let i=0;i<12;i++){
        const h=pace.next(beat,now);assert.ok(Math.abs(h-prev)<=.250001 && h>=4 && h<=6);prev=h;now+=2*h;
    }
    const err=Math.abs(((now-.25+.3125)%.625)-.3125);assert.ok(err<.025,'phase error '+err);
    assert.equal(pace.next({locked:false},now),prev,'hold last accepted duration at dropout');
    pace.disable();assert.equal(pace.next(beat,now),null);
});
test('named compositions, manual holds, asymmetry and slowdown are not eligible for breath sync',()=>{
    assert.ok(api.ResonancePace); const allowed=api.ResonancePace.eligible;
    const free={sound:'blob:local',inhale:5,exhale:5,full:0,empty:0,slowing:false};
    assert.ok(allowed(free)); assert.ok(allowed({...free,sound:'none'}));
    for(const change of [{slowing:true},{full:1},{empty:1},{exhale:6},{sound:'audio/yrrpheus_coherence.mp3'},
        {sound:'audio/yrrpheus_coherence 5.5.mp3'},{sound:'audio/accede_atem_track-5_5.mp3'}]) assert.equal(allowed({...free,...change}),false);
});
test('a consent corridor uses the closest admissible whole beat even at the 2 second boundary',()=>{
    const p=new api.ResonancePace(),offer=p.offer(2,{period:.9,locked:true});
    assert.ok(offer);assert.equal(offer.beats,3);assert.ok(Math.abs(offer.half-2.7)<1e-10);
});
test('material levels cannot be overwritten by a renderer',()=>{
    const m=new api.MusicResonance({});
    assert.equal(Reflect.set(m.material,'energy',9),false);assert.equal(Reflect.set(m,'material',{}),false);
    assert.equal(m.material.energy,0);
});
test('irregular attacks do not keep a lock; missing attacks retain a pulse and real half-time can settle',()=>{
    const p=pulse(),gaps=[.28,.97,.51,1.33,.75,.36,1.19,.43,.85],hits=[.23];
    for(let i=0;i<38;i++)hits.push(hits.at(-1)+gaps[i%gaps.length]);
    let k=0;
    for(let i=0;i<29*32;i++){const t=i/32,hit=k<hits.length&&hits[k]<=t;if(hit)k++;p.sample(t,hit?.48:.03,hit?.34:.001);}
    assert.equal(p.locked,false);
    const q=pulse();let prev=-1;
    for(let i=0;i<28*40;i++){
        const t=i/40, beat=t<14?Math.floor(t/.5):28+Math.floor(t-14),hit=beat!==prev && !(t<14 && beat%5===3);
        prev=beat;q.sample(t,hit?.55:.03,hit?.31:.001);
        if(i===13*40)assert.ok(q.locked&&Math.abs(q.period-.5)<.018);
    }
    assert.ok(q.locked&&Math.abs(q.period-1)<.025,'should resolve sustained 60 BPM');
});
