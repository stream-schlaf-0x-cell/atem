const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium, firefox, webkit} = require('playwright');

const root = path.resolve(__dirname, '..');
const origin = 'https://atem-slow-test.invalid';
const url = process.env.ATEM_TEST_URL || origin + '/';
const engine = process.env.ATEM_ENGINE || 'chromium';

(async () => {
    const local = !process.env.ATEM_TEST_URL;
    const browser = await {chromium, firefox, webkit}[engine].launch(engine === 'chromium'
        ? {channel: 'chrome', args: ['--use-angle=swiftshader', '--disable-gpu-compositing', '--enable-unsafe-swiftshader']}
        : {});
    try {
        const page = await browser.newPage({viewport: {width: 390, height: 844}, hasTouch: true,locale:'de-DE'});
        page.setDefaultTimeout(5000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        if (local) await page.route(origin + '/**', async route => {
            const name = decodeURIComponent(new URL(route.request().url()).pathname);
            if (name === '/') return route.fulfill({ path: path.join(root, 'index.html'), contentType: 'text/html; charset=utf-8' });
            if (name.endsWith('.mp3')) {
                return route.fulfill({ path: path.join(root, name), contentType: 'audio/mpeg' });
            }
            return route.abort();
        });
        await page.addInitScript(() => {
            window.bowlStarts = [];
            const original = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (when, ...rest) {
                if (this.buffer?.duration > .2 && !this.loop) {
                    window.bowlStarts.push({when, early: when - app.audio.ctx.currentTime, phase: this.detune.value === 0 ? 'in' : 'out'});
                }
                return original.call(this, when, ...rest);
            };
        });
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.waitForFunction(() => window.app);
        const start = page.locator('#startBtn');
        const summary = page.locator('#slowing-settings summary');
        const stop = page.locator('#stop-float');
        const sound = page.locator('#soundSelect');
        const status = () => page.evaluate(() => app.slowingSession?.status || 'idle');
        const waitStatus = state => page.waitForFunction(state => (app.slowingSession?.status || 'idle') === state, state);

        assert.equal(await page.locator('#slowing-settings').getAttribute('open'), null);
        assert.equal(await sound.inputValue(), 'bowl-mp3');
        assert.equal(await page.locator('#inTime').inputValue(), '5.5');
        assert.equal(await page.locator('#outTime').inputValue(), '5.5');
        await sound.selectOption('none');
        await start.click();
        await page.waitForFunction(() => app.isRunning && document.querySelector('#tap-float').classList.contains('visible'));
        assert.equal(await status(), 'idle');
        await stop.click();
        console.log('PASS normal Start and fixed-rhythm controls');

        await summary.focus();
        await summary.press('Space');
        await page.locator('#slowing-start').waitFor();
        assert.equal(await status(), 'idle');
        await start.click();
        await waitStatus('running');
        const defaultHalves = await page.evaluate(() => {
            const phases = app.slowingSession.clock.plan.phases;
            return [phases[0].half, phases[1].half, phases.at(-2).half, phases.at(-1).half];
        });
        assert.deepEqual(defaultHalves, [5, 5, 11, 11], 'The unedited ramp begins at 5:5 and ends at 11:11');
        await stop.click();
        await waitStatus('idle');
        assert.equal(await page.locator('#slowing-transition').inputValue(), '20');
        assert.equal(await page.locator('#slowing-dwell').inputValue(), '5');
        // Native <details> queues its toggle event; wait for its dependent controls.
        await page.locator('#duration-scroll').waitFor({state: 'hidden'});
        await page.locator('#uploadBtn').waitFor({state: 'hidden'});
        for (const [width, height] of [[320, 240], [844, 390], [390, 844], [1024, 768]]) {
            await page.setViewportSize({width, height});
            await page.locator('#ui-container').evaluate(el => el.scrollTop = el.scrollHeight);
            const hit = await start.evaluate(el => {
                const r = el.getBoundingClientRect();
                const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
                return { top:r.top, bottom:r.bottom, target:at?.id, hit:r.top >= 0 && r.bottom <= innerHeight && at === el,
                    drawer:getComputedStyle(el.closest('#ui-container')).transform };
            });
            assert(hit.hit, 'Beginnen stays in view with the disclosure open: ' + width + '×' + height + ' ' + JSON.stringify(hit));
            if (process.env.ATEM_QA_DIR && width === 390) {
                fs.mkdirSync(process.env.ATEM_QA_DIR, {recursive: true});
                await page.screenshot({path: path.join(process.env.ATEM_QA_DIR, 'atemverlangsamung-mobile.png')});
            }
        }
        await page.locator('#slowing-start').fill('5.5');
        await page.locator('#slowing-target').fill('5');
        await start.click();
        assert.match(await page.locator('#slowing-message').innerText(), /Zieltempo/);
        await page.locator('#slowing-target').fill('8');
        await page.locator('#slowing-transition').fill('15');
        await page.locator('#slowing-dwell').fill('1');
        await sound.selectOption('audio/yrrpheus_coherence.mp3');
        await start.click();
        assert.match(await page.locator('#slowing-message').innerText(), /Original/);
        assert.equal(await sound.inputValue(), 'audio/yrrpheus_coherence.mp3');
        assert.equal(await status(), 'idle');

        await sound.selectOption('bowl-mp3');
        if (local) {
            // Hold the first request before the network, so it remains cancellable by a UI click.
            await page.evaluate(() => {
                const fetchAudio = window.fetch;
                window.heldBowl = 'ready';
                window.fetch = function (url, options) {
                    if (window.heldBowl !== 'ready' || !String(url).includes('tibetan-singing-bowl')) return fetchAudio.call(this, url, options);
                    window.heldBowl = 'pending';
                    return new Promise((resolve, reject) => {
                        options?.signal?.addEventListener('abort', () => {
                            window.heldBowl = 'aborted';
                            reject(new DOMException('Aborted', 'AbortError'));
                        }, {once: true});
                    });
                };
            });
            await start.click({noWaitAfter: true});
            await waitStatus('loading');
            await page.waitForFunction(() => window.heldBowl === 'pending');
            await start.click();
            await waitStatus('idle');
            assert.equal(await page.evaluate(() => window.heldBowl), 'aborted');
            assert.equal(await page.evaluate(() => app.isRunning || bowlStarts.length > 0), false);
        }
        await page.evaluate(() => {
            app.msPerBeat = 500;
            app.startMetronome();
        });
        await start.click();
        await waitStatus('running');
        assert(await page.locator('#ui-container').evaluate(el => el.hasAttribute('inert')));
        assert.equal(await page.evaluate(() => document.activeElement.id), 'stop-float');
        assert.equal(await page.evaluate(() => app.metronomeTimeout), null);
        assert(!await page.locator('#tap-float').isVisible() || !await page.locator('#tap-float').evaluate(el => el.classList.contains('visible')));
        assert.equal(await page.evaluate(() => app.slowingSession.clock.plan.phases[0].half), 5.5);
        await page.waitForFunction(() => app.slowingSession.clock.elapsed > .3);
        assert.equal(await page.locator('#instruction').innerText(), 'Einatmen');
        const first = await page.evaluate(() => bowlStarts[0]);
        assert(first.early > .04 && first.phase === 'in', JSON.stringify(first));
        await page.evaluate(() => app.audio.ctx.suspend());
        await waitStatus('paused');
        assert.equal(await page.locator('#breath-timer').getAttribute('data-phase'), null);
        const paused = await page.evaluate(() => app.slowingSession.clock.elapsed);
        await page.waitForTimeout(360);
        assert.equal(await page.evaluate(() => app.slowingSession.clock.elapsed), paused);
        await page.locator('#slowing-resume').click();
        await waitStatus('running');
        await page.waitForFunction(paused => app.slowingSession.clock.elapsed > paused + .1, paused);
        assert.equal(await page.evaluate(() => bowlStarts.length), 1, 'resuming mid-phase must not replay the cue');
        await page.waitForFunction(() => bowlStarts.length > 1, null, {timeout: 7500});
        await page.waitForFunction(() => document.getElementById('instruction').textContent === 'Ausatmen');
        const second = await page.evaluate(() => ({cue: bowlStarts[1], expected: app.slowingSession.clock.origin + 5.5}));
        assert.equal(second.cue.phase, 'out');
        assert(Math.abs(second.cue.when - second.expected) < .001 && second.cue.early > .02, JSON.stringify(second));
        await page.evaluate(() => window.dispatchEvent(new Event('pagehide')));
        await waitStatus('paused');
        await stop.click();
        await waitStatus('idle');

        await sound.selectOption('water');
        await start.click();
        await waitStatus('running');
        await page.waitForFunction(() => app.slowingSession.clock.elapsed > .15);
        assert.equal(await page.evaluate(() => app.slowingSession.sources.size), 1);
        await stop.click();
        await waitStatus('idle');

        await sound.selectOption('none');
        await start.click();
        await waitStatus('running');
        // Jump the silent clock to just before the planned finish to test the real end path.
        await page.evaluate(() => {
            const clock = app.slowingSession.clock;
            clock.origin = performance.now() / 1000 - clock.plan.duration + .5;
        });
        await page.waitForFunction(() => document.getElementById('instruction').textContent === 'Ausatmen');
        await waitStatus('idle');
        assert(await page.locator('#summary-modal').evaluate(el => el.classList.contains('visible')));
        await page.locator('#summary-modal button').click();

        await summary.click();
        await page.locator('#duration-scroll').waitFor({state: 'visible'});
        await page.locator('#uploadBtn').waitFor({state: 'visible'});
        assert.deepEqual(errors, []);
        console.log('PASS optional ramp, responsive controls, audio cancellation, scheduled cue, deliberate resume, water and full-cycle finish (' + engine + ')');
    } finally { await browser.close(); }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
