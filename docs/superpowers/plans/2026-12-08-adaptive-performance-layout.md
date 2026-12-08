# Adaptive performance and layout

Baseline: live `2121400`. Preserve the 14 visual families, crossfades, brightness/color formulas, breathing presets and clocks (including 5 → 11), audio, controls and preview URLs. Scope is the live single-file app.

1. Reproduce cadence bias and excessive redraws. `tests/adaptive-rendering.test.cjs` replays 60/120 Hz and repeated long frames; `tests/adaptive.browser.cjs` measures real Chromium frame intervals at tablet and weak simulated settings.
2. Measure presented frames against a cadence aligned to the browser's frame clock. A shared budget implementation (independent state for active Canvas and WebGL) lowers resolution and detail on sustained overload, and restores them on repeated headroom. It must not learn from hidden time, switch renderers, reset seeds, or alter the pacer. Batch drawing-buffer changes with the next paint.
3. Keep unchanged Canvas sizes and RGB values idempotent; avoid repeatedly updating classic controls or repainting HTML during automatic mixing when the visible value is unchanged.
4. Prove the existing placements fail at narrow/short dimensions, then align session actions, timers, XY and dialogs to the available viewport and safe area. Keep desktop associations and all current actions. Reserve tappable areas, including keyboard access and a scrollable close button for short-view dialogs.
5. Run deterministic tests, browser layout and performance checks, and existing session/editor regressions. Confirm which GitHub branch serves the root, compare the released tree with the prior site, fast-forward publish only after the release gate, verify the live bytes.
