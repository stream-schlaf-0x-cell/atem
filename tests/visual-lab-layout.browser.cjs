// Exercise the local single-file app in an isolated browser without publishing it.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const base = 'https://atem-layout-test.invalid/';

(async () => {
    const browser = await chromium.launch({
        headless: true, channel: 'chrome',
        args: process.env.ATEM_SOFTWARE_GL === '1'
            ? ['--use-angle=swiftshader', '--disable-gpu-compositing', '--enable-unsafe-swiftshader'] : []
    });
    try {
        const cases = [
            { width: 1024, height: 768 }, { width: 390, height: 844 },
            { width: 1440, height: 900 }, { width: 844, height: 390 },
            { width: 320, height: 480 }, { width: 375, height: 667, large: true },
            { width: 320, height: 480, large: true }
        ];
        for (const viewport of cases) {
            const context = await browser.newContext({ viewport: {width: viewport.width, height: viewport.height}, reducedMotion: 'reduce', locale:'de-DE' });
            await context.route('**/*', route => route.request().url() === base
                ? route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }) : route.abort());
            const page = await context.newPage();
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            await page.goto(base, {waitUntil: 'domcontentloaded'});
            await page.waitForFunction(() => window.app && app.visualRecipe);
            if (viewport.large) await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
            await page.locator('#desktop-viz-toggle').click();
            await page.locator('#family-selector button').first().waitFor();
            if (process.env.ATEM_QA_DIR) {
                fs.mkdirSync(process.env.ATEM_QA_DIR, {recursive: true});
                await page.screenshot({path: path.join(process.env.ATEM_QA_DIR, `basic-${viewport.width}${viewport.large ? '-large' : ''}.png`)});
            }
            const basic = await page.locator('#three-controls > .lab-slider-grid').first().locator('input').evaluateAll(inputs => inputs.map(input => Math.round(input.getBoundingClientRect().width)));
            assert.equal(basic.length, 3);
            assert(basic.every(width => width >= 100), `Three basic sliders need usable width: ${viewport.width} ${basic}`);
            for(let group=0;group<6;group++){
                await page.locator('#family-group').selectOption(String(group));
                const clipped = await page.locator('#family-selector button').evaluateAll(buttons => buttons.filter(button => button.scrollWidth > button.clientWidth + 1).map(button => button.textContent));
                assert.deepEqual(clipped, [], `Form names must not be truncated at ${viewport.width} (group ${group})`);
            }
            await page.locator('#family-group').selectOption('0');
            const seed = await page.locator('#seed-display').evaluate(output => {
                const saved = output.value, client = output.clientWidth;
                let scroll = 0, clippedHeight = false, text = '';
                for (const digit of '0123456789ABCDEF') {
                    output.value = digit.repeat(8);
                    if (output.scrollWidth > scroll) { scroll = output.scrollWidth; text = output.value; }
                    clippedHeight ||= output.scrollHeight > output.clientHeight + 1;
                }
                output.value = saved;
                return {client, scroll, clippedHeight, text};
            });
            assert(seed.scroll <= seed.client + 1, `Muster-ID must remain readable at ${viewport.width}: ${JSON.stringify(seed)}`);
            assert(!seed.clippedHeight, `A wrapped Muster-ID must not be vertically clipped: ${viewport.width} ${JSON.stringify(seed)}`);
            const chips = await page.locator('#family-selector button').evaluateAll(buttons => buttons.map(button => Math.round(button.getBoundingClientRect().width)));
            assert(Math.max(...chips) <= Math.min(...chips) * 1.5, `The last form row should not stretch disproportionately: ${viewport.width} ${chips}`);
            const footerGap = await page.locator('#xy-pad-container > .btn').evaluate(button => button.getBoundingClientRect().top - button.previousElementSibling.getBoundingClientRect().bottom);
            assert(footerGap >= 6, `The close button needs visible separation from scrolling controls: ${viewport.width} ${footerGap}`);
            if (viewport.width === 390 && viewport.height === 844) {
                const summary = await page.locator('#advanced-visuals > summary').evaluate(node => {
                    const rect = node.getBoundingClientRect(), container = node.closest('.visual-editor-content') || node.closest('#xy-pad-container');
                    return {top: rect.top, bottom: rect.bottom, visibleBottom: container.getBoundingClientRect().bottom};
                });
                assert(summary.bottom <= summary.visibleBottom, `The advanced section should be discoverable on a typical phone: ${JSON.stringify(summary)}`);
            }
            if (!viewport.large && (viewport.width === 1024 || viewport.width === 390)) {
                const driftBefore = await page.evaluate(() => app.evolveActive);
                await page.locator('#lab-drift-btn').click();
                assert.notEqual(await page.evaluate(() => app.evolveActive), driftBefore, 'Visual-Drive remains operable');
                await page.locator('#lab-drift-btn').click();
                assert.equal(await page.evaluate(() => app.evolveActive), driftBefore);
                await page.locator('#family-selector button').filter({hasText: /^Kathedrale$/}).click();
                assert.equal(await page.evaluate(() => app.labPadCorners.tl), 5, 'Form selection still changes the original mixture');
                const previousSeed = await page.evaluate(() => app.visualRecipe.seed);
                await page.locator('#mutate-visual').click();
                assert.notEqual(await page.evaluate(() => app.visualRecipe.seed), previousSeed, 'Mutieren still changes the visual seed');
            }
            await page.locator('#advanced-visuals > summary').click();
            const slider = page.locator('#lab-color-drift');
            await slider.evaluate(input => input.scrollIntoView({block: 'end', inline: 'nearest', behavior: 'instant'}));
            const hit = await slider.evaluate(input => {
                const rect = input.getBoundingClientRect();
                const atCenter = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
                const scrollArea = input.closest('.visual-editor-content') || input.closest('#xy-pad-container');
                return { hit: atCenter === input || input.contains(atCenter), top: rect.top, bottom: rect.bottom, spaceBelow: scrollArea.getBoundingClientRect().bottom - rect.bottom, element: atCenter && (atCenter.id || atCenter.className || atCenter.tagName) };
            });
            assert(hit.hit, `An advanced slider must remain reachable above Schließen: ${viewport.width} ${JSON.stringify(hit)}`);
            assert(hit.spaceBelow >= 8, `The slider thumb needs breathing room above the footer: ${viewport.width} ${JSON.stringify(hit)}`);
            await slider.focus();
            await slider.press('End');
            assert.equal(await page.evaluate(() => app.colorDriftCycles), 12, 'Keyboard input still changes the original drift control');
            const target = page.locator('#target-family');
            await target.click();
            assert.equal(await page.evaluate(() => app.visualTargets.has('family')), false, 'Mutation targets remain operable');
            if (process.env.ATEM_QA_DIR) await page.screenshot({path: path.join(process.env.ATEM_QA_DIR, `advanced-${viewport.width}${viewport.large ? '-large' : ''}.png`)});
            assert.deepEqual(errors, []);
            console.log(`PASS visual menu ${viewport.width}×${viewport.height}${viewport.large ? ' (200% text)' : ''}`);
            await context.close();
        }
    } finally { await browser.close(); }
})().catch(error => { console.error(error.stack); process.exitCode = 1; });
