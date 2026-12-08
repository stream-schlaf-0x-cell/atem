const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = html.slice(html.indexOf('    const safeStorage'), html.lastIndexOf("    document.addEventListener('DOMContentLoaded'"));
const context = {window: {devicePixelRatio: 2}, navigator: {hardwareConcurrency: 8}, console};
const subjects = vm.runInNewContext(script + '\n({BreathApp, InfiniteVisuals, budget: typeof AdaptiveFrameBudget === "undefined" ? null : AdaptiveFrameBudget})', context);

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
