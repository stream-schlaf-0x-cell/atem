const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const context = {window: {devicePixelRatio: 1}, navigator: {hardwareConcurrency: 8}, console};
const script = html.slice(html.indexOf('    const safeStorage'), html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"));
function timing() {
    return vm.runInNewContext(script + '\n({makeSlowingBreathPlan, slowingBreathAt, SlowingBreathClock})', {...context});
}
const near = (a, b) => assert(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);

test('default ramp is smooth, 1:1 and stays for five full minutes at the target', () => {
    const {makeSlowingBreathPlan, slowingBreathAt} = timing();
    const plan = makeSlowingBreathPlan(5, 11, 20, 5);
    const {phases, targetAt, duration} = plan;
    assert.equal(phases[0].half, 5);
    assert(targetAt >= 1200 && targetAt < 1222);
    near(duration - targetAt, 308); // 14 complete 22-second cycles, at least five minutes.
    let previousHalf = 5;
    for (let i = 0; i < phases.length; i += 2) {
        const inhale = phases[i], exhale = phases[i+1];
        assert.equal(inhale.phase, 'in');
        assert.equal(exhale.phase, 'out');
        near(inhale.half, exhale.half);
        near(exhale.at, inhale.at + inhale.half);
        assert(inhale.half >= previousHalf && inhale.half <= 11);
        assert(inhale.half - previousHalf < .14);
        if (exhale.at < targetAt) assert(exhale.half < 11);
        if (inhale.at >= targetAt) assert.equal(inhale.half, 11);
        previousHalf = inhale.half;
        const middle = slowingBreathAt(plan, inhale.at + inhale.half / 2);
        near(middle.value, .5);
        near(slowingBreathAt(plan, exhale.at).value, 1);
        if (i + 2 < phases.length) {
            near(phases[i+2].at, exhale.at + exhale.half);
            near(slowingBreathAt(plan, phases[i+2].at).value, 0);
        }
    }
    near(duration, phases.at(-1).at + 11);
    assert.equal(slowingBreathAt(plan, duration), null);
});

test('custom transition and hold lengths are validated and rounded only at whole breaths', () => {
    const {makeSlowingBreathPlan} = timing();
    for (const invalid of [[3, 10, 20, 5], [4, 12.5, 20, 5], [8, 8, 20, 5],
        [8, 6, 20, 5], [4.1, 10, 20, 5], [5.5, 8, 0, 5], [4, 10, 61, 5],
        [4, 10, 20, 0], [4, 10, 20, 31], [4, 10, 5.2, 5], [NaN, 10, 20, 5]]) {
        assert.equal(makeSlowingBreathPlan(...invalid), null, JSON.stringify(invalid));
    }
    const plan = makeSlowingBreathPlan(5.5, 8, 15, 1);
    assert.equal(plan.phases[0].half, 5.5);
    assert(plan.targetAt >= 900 && plan.targetAt < 916);
    near(plan.duration - plan.targetAt, 64);
    assert.equal(plan.phases.at(-1).phase, 'out');
});

test('a bowl is queued once at every exact boundary before it is rendered', () => {
    const {makeSlowingBreathPlan, SlowingBreathClock} = timing();
    const plan = makeSlowingBreathPlan(4, 10, 20, 5);
    const clock = new SlowingBreathClock(plan);
    clock.resume(2, .12);
    const scheduled = [];
    for (let i = 0; i <= (plan.duration + 1) * 25; i++) {
        const now = 2 + i / 25;
        const cues = clock.takeCues(now, .24);
        assert(cues, 'a visible scheduler with ordinary jitter never misses a cue');
        scheduled.push(...cues);
        clock.advance(now);
    }
    assert.equal(scheduled.length, plan.phases.length);
    for (let i = 0; i < scheduled.length; i++) {
        near(scheduled[i].when, 2.12 + plan.phases[i].at);
        assert.equal(scheduled[i].phase, plan.phases[i].phase);
    }
    near(clock.elapsed, plan.duration);
});

test('an overdue cue is never emitted and an interruption does not advance the active clock', () => {
    const {makeSlowingBreathPlan, SlowingBreathClock} = timing();
    const clock = new SlowingBreathClock(makeSlowingBreathPlan(4, 10, 20, 5));
    clock.resume(10, .12);
    assert.equal(clock.takeCues(10, .24).length, 1);
    clock.advance(10.12);
    clock.advance(13.7);
    near(clock.elapsed, 3.58);
    assert.equal(clock.takeCues(14.5, .24), null);
    clock.pause();
    clock.advance(900);
    near(clock.elapsed, 3.58);
    clock.resume(900, .12);
    assert.equal(clock.takeCues(900, .24).length, 0);
    const resumed = clock.takeCues(900.42, .24);
    assert.equal(resumed.length, 1);
    assert.equal(resumed[0].phase, 'out');
    near(resumed[0].when, 900.54);
    clock.advance(900.42);
    near(clock.elapsed, 3.88);
});
