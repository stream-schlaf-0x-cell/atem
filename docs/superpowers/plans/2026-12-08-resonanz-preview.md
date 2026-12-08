# Resonanz experimental preview implementation plan

> **For agentic workers:** Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver an opt-in experimental branch with a playable 30-family breathing atlas, local music response, optional phase-aware breath linking and plain German/English.

**Architecture:** Add bounded, seeded spatial motifs to the existing single-file scene and shared four-corner mixer. Keep signal analysis, tempo consent and UI language separate from the breathing clock. Preserve the existing live branch.

**Tech stack:** existing inline JavaScript, Web Audio, Three.js and Canvas2D, Node tests and browser regressions. No new runtime or build dependency.

**Spec:** [Atem · Resonanz: Masterplan](../specs/2026-12-08-atem-resonanz.md).

## Global constraints

- Normal start, original singing bowl, reverse mode, 5 → 11 slowdown, existing IDs and look must survive. No autoplay, automatic microphone request, data transmission, account or live-site change.
- Only the experimental branch may be pushed. No change to production source, DNS, Pages configuration or existing online previews. No unlicensed new assets.
- Off means no new audio capture/analysis. Optional coupling must never compete with fixed compositions, holds, asymmetric rhythms or the slowdown session.
- Measure frame intervals; do not call emulation a physical iPad test. Do not silently drop a family when lowering detail.

## Review focus

Focus cases: four equal or duplicated corners; no WebGL/low detail; microphone permission arriving after stop; a stable beat with an initial phase offset, disappearing or doubling; locale changing during a cycle without restarting it.

### Task 1: Spatial atlas

**Files:** `index.html`, `tests/resonanz-visuals.test.cjs`; visual assertions only in `tests/ui-polish.test.cjs` where the 14-only assumption is intentionally superseded.

- [ ] Derive tests for stable original 0–13 IDs, 16 appended unique families, four weighted corners including duplicates, seeded distinctive geometry, usable breath scale, selection/undo, reduced motion and a no-WebGL route; witness a missing-feature failure.
- [ ] Implement the 16 forms in the spec in order (stable IDs): `tidal-glass`, `thermal`, `ember-sail`, `strata`, `twin-galaxies`, `vortex-ring`, `field-lines`, `eclipse`, `lightwell`, `dust-dune`, `prism`, `caustics`, `mobius-silk`, `chladni-plate`, `folded-star`, `quasicrystal`. Metadata includes `id`, `name` (German) and `en` for the English name. Retain the single HTML, editor, genuine 3D world coordinates/manual rotation, global controls and gradual blending. Read at most `window.app?.musicResonance?.material` (an object with normalised `energy` and `pulse`; absent/off means zero) for subtle local surface effects, no geometry rescaling to a beat. Keep old frames identical at music-off.
- [ ] Provide cheaper sampling/fewer facets for low budgets and an honest projection of the same form without WebGL. Group the new family choices in the editor without extending the starting menu. Replace only invalid byte/14-count tests by equally strong checks for original definitions/shaders/determinism; do not waive regressions.
- [ ] Verify deterministic tests, browser solo and four-corner renders, a manual rotation and an endpoint crossfade. Commit separately.

### Task 2: Local musical response and voluntary pacing

**Files:** `index.html`, `tests/resonanz-music.test.cjs`, music-specific browser fixtures/tests. Keep older WebAudio methods and scheduler behavior identical when off.

- [ ] Prove the detector/tempo contracts using synthetic pulses (60/96/120), silence, nonperiodic energy, and beat/sample rate variations; no false lock from a single transient. Include offset convergence and no capture leaking after cancellation.
- [ ] Implement an opt-in local listener for app music/local files and explicit microphone consent. Expose read-only normalised `app.musicResonance.material.energy/pulse`; no recording, upload or microphone-to-speaker route. Separate sources from UI volume/cue synthesis. Stop tracks/analysis on end, pause, hidden and late permission; no restart without user action. Keep tapping independent.
- [ ] Offer separate visual response and breath sync only for free symmetric rhythm, explicit consent to displayed ±1 s corridor, BPM-derived multi-beat half close to user choice, phase adjustment once per whole cycle at most 0.25 s per half, hold last pace on loss. Keep existing protected sessions unchanged. Give controls stable IDs and short localisable UI text, expose current state for labels on language change.
- [ ] Verify with Web Audio/browser exercises and regression suite, preserving protection of older composers and ramps. Commit separately.

### Task 3: English, calm entry and public readiness

**Files:** `index.html`, `tests/resonanz-language.test.cjs`, browser tests; `docs/` if asset rights remain unverified.

- [ ] Test explicit local language > browser preference > EN fallback, including English startup, live switching, missing storage, all 30 names and screen-reader labels.
- [ ] Put “Deutsch / English” in Info/settings, not ahead of Begin. Localise static and dynamic UI, errors, timers, editor and music controls; do not translate artist/work titles or reset a session, seed or drive. Use the short bilingual Info and reversed-direction copy from the spec; keep the single HTML. No observer iterating the entire document on each frame.
- [ ] Avoid third-party font calls; preserve typography with properly licensed local assets if available or existing local/system fallbacks. For this branch deliver only cleared audio by default; unverified recordings are not new preview features. Distinguish testing a free local app from promising audited offline installation or public release.
- [ ] Verify short/tall, keyboard, reduced motion and a full DE/EN round trip while running. Commit separately.

### Task 4: Integrated preview and delivery

**Files:** integration/browser tests, release notes and run instructions. No mutation to the Pages source branch.

- [ ] Verify the original tests alongside integration cases on available browser engines; compare frame intervals for identical scenes and generate a deterministic contact sheet with genuinely distinct silhouettes. Test fallback separately and validate both language states and musical controls from the UI.
- [ ] Resolve review findings and test reported edge cases. Verify the SHA and remote ref of the new branch; provide a trustworthy link or exact first-party instructions to run its single HTML. Do not present an untested preview domain, rights clearance or hardware result as verified.
