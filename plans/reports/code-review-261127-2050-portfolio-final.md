# Code Review: Portfolio (final pre-ship pass)

Date: 2026-11-27 · Reviewer: code-reviewer · Mode: read-only (no edits)

## Scope
- Files: engine.ts, scroll-sync.ts, quality.ts, three-utils.ts, map/map-scene.ts (+ chart-canvas size, camera-path, table-props.setShadows), sea/water.ts, sea/sea-scene.ts, post/grade-pass.ts, CinematicStage.tsx, FilmOverlay.astro, SceneSection.astro, LanguageSwitch.astro, BaseLayout.astro, pages (index, [lang], 404, dev/[scene]), global.css (canvas rules), i18n/ui.ts, capture-posters.mjs, Dockerfile, .dockerignore, deploy/*.conf, .gitlab-ci.yml, playwright.config.ts, vitest.config.ts, tests/e2e/*, astro.config.mjs, lighthouserc.json
- LOC reviewed: ~2,300
- Not inspected: `dist/` and `node_modules/` (blocked by a tool hook), so I did not check the built HTML or Astro 7's CSP config schema.
- Taken as given, as the caller asked: astro check, eslint, prettier, vitest 42, Playwright 25, Lighthouse mobile scores.

## Overall Assessment
The code is well built: the island loads lazily, the fallbacks work, the async mount is guarded against cancellation, nginx runs non-root and cache headers are split correctly. No critical defects. The main risks are runtime reliability and performance on desktop GPUs, which current tests and Lighthouse (mobile only) do not cover:
1. Nothing handles WebGL context loss.
2. The quality probe only measures the cheapest scene.
3. There is heavy per-frame CPU and paint work: the chart texture is re-uploaded and the DOM film overlay repaints every frame.
4. Ops: the nginx base image is EOL and the deploy has no health gate or rollback.
5. The pure scroll/quality logic has no unit tests.

---

## High

### H1. WebGL context loss is not handled: background goes blank and posters stay hidden
- **Where:** `src/components/CinematicStage.tsx:48-70`, `src/cinematic/engine.ts:84`
- **Evidence:** There are no `webglcontextlost`/`webglcontextrestored` listeners anywhere (grep). After the first frame, `cinematic-on` is set (`CinematicStage.tsx:52`), which sets `.scene-poster { opacity: 0 }` (`SceneSection.astro:152`). On context loss (GPU reset, driver update, macOS dGPU/iGPU switch, Chrome evicting the oldest context), three's `render()` early-returns but `onFrame` keeps firing. The canvas stays transparent and black and the class is never removed, so the site loses all imagery until reload. `powerPreference: 'high-performance'` (`engine.ts:84`) makes GPU switches on dual-GPU laptops more likely.
- **Fix:** In `mountEngine`, add `canvas.addEventListener('webglcontextlost', onLost)`. `onLost` should call `event.preventDefault()`, stop the engine and remove `ACTIVE_CLASS` so the posters come back. On `webglcontextrestored`, either dispose and remount, or keep posters for the session. Ignore the event fired by `forceContextLoss()` during `dispose()` (set a `disposing` flag first). Consider `powerPreference: 'default'` for a background effect.

### H2. The quality probe only measures the sea intro; the expensive map phase (about 77% of the timeline) is never checked
- **Where:** `src/cinematic/quality.ts:41-54`, `src/components/CinematicStage.tsx:46-49`
- **Evidence:** `QualityProbe.sample` measures 10 warm-up frames + 2 s right after `start()`, then sets `done = true` for good. Mounting at the top runs `playIntro()`, so the probe sees only `SeaScene`, before t reaches `T_MAP0 = 9.2`. The map phase (`T_MAP0..T_MAP1` = 9.2..79) adds:
  - a 2048×1152 2D canvas redraw plus a full `texImage2D` upload every moving frame (M1)
  - shadow-mapped lamp
  - `backdrop-filter: blur` over 74% of the viewport (`FilmOverlay.astro:57-69`, enabled when `cam.k > 0.35`)

  A mid-range iGPU that passes the sea probe at ≥45 fps can then jank through most of the page with no downgrade. The probe also never runs again after a `visibilitychange` restart.
- **Fix:** Make the probe run per phase, or keep it running as a rolling window (for example, an EMA of dt over 2 s, downgrading after N consecutive slow windows), with hysteresis and at most 2 steps. At minimum, reset the probe the first time `inMap` turns true. Add a unit test for the downgrade path (see M6).

---

## Medium

### M1. The map chart is re-rasterised and fully uploaded on every frame while t moves
- **Where:** `src/cinematic/map/map-scene.ts:148-155`, `src/cinematic/map/chart-canvas.ts:40-41`
- **Evidence:** `changed = t !== L.t || cam.x !== ...`. t changes on every frame while scrolling and during the exponential settle: `SMOOTH_RATE = 5` and `SETTLE_EPSILON = 0.001` (`engine.ts:52-54`) give about 1.4 s after each scroll stop. Each change re-runs `ChartCanvas.draw` (673 LOC of Canvas2D) and sets `needsUpdate`, which uploads 2048×1152×4 ≈ 9.4 MB to the GPU every frame. It also allocates a new `lastChart` object each redraw (line 154).
- **Fix:** Pick one or more:
  - Throttle redraws to about 30 Hz while moving.
  - Quantise the `t`/`cam` comparison (for example, skip if |Δt| < 0.01 and |Δcam| below 1 texel).
  - Split static layers (paper, frame, rose, coastlines) into a cached base canvas and redraw only dynamic ink (route, ship wake), uploading with `texSubImage2D` through `renderer.copyTextureToTexture` or a smaller dynamic overlay texture.

  Mutate `lastChart` in place instead of allocating.

### M2. FilmOverlay forces full-viewport repaints on every frame, even when nothing changes visually
- **Where:** `src/components/FilmOverlay.astro:257-259, 274-288`
- **Evidence:**
  - `grain.style.backgroundPosition` gets a new random value every frame (line 277) on a full-screen layer with `mix-blend-mode: overlay`, so there is a paint every frame for the whole session.
  - The `--sx/--sy/--ra` custom properties (lines 257-259) feed two `repeating-conic-gradient`s plus a `mask-image` on a full-screen `mix-blend-mode: screen` layer, so `--ra` (time-based) forces a re-raster every frame while the sun is visible. That covers the landing view.
  - The other writes (bars `transform`, dof `display`, opacities) are unconditional.
  - There are no layout reads, so no layout thrash, but main-thread style and paint cost lands on the same frames as the WebGL work, and none of it is captured by the probe (H2).
- **Fix:**
  - Preferred: move grain, vignette and flare ghosts into `grade-pass.ts`, where they cost almost nothing on the GPU.
  - Otherwise: animate grain with `transform: translate()` on an oversized layer (compositor-only) at about 24 fps, and drive ray rotation with `transform: rotate()` on a pre-rasterised layer instead of `--ra`.
  - Cache the last written string per property and skip identical writes.

### M3. The render loop runs at full refresh rate while the page is idle
- **Where:** `src/cinematic/engine.ts:150-158`
- **Evidence:** The loop never throttles. Every frame in the sea scenes renders the scene twice (the `Water` mirror pass, 512² RT) plus bloom mips; the map scene redraws the chart every 0.25 s while idle (`IDLE_REDRAW`). The loop stops only when `document.hidden`. A recruiter leaving the CV visible in a window keeps a laptop GPU busy at 60-144 Hz indefinitely, which drains the battery and spins up fans. The only throttle anywhere is the one-time quality probe.
- **Fix:** When `|target - t| < SETTLE_EPSILON` and there has been no scroll for N seconds, drop to about 30 fps (skip alternate rAFs), or pause after a longer idle and resume on scroll/pointer. Also pause when the canvas is irrelevant (`matchMedia('(min-width: 768px)')` stops matching). This weighs cost and battery against ambience; the visual loss at 30 fps for waves is negligible.

### M4. The runtime base image `nginx:1.27-alpine` is EOL and not digest-pinned
- **Where:** `Dockerfile:15` (also `Dockerfile:4`, `node:22-alpine`, and `.gitlab-ci.yml:18,62,63,80` use floating tags)
- **Evidence:** nginx 1.27 was the 2024-25 mainline and was superseded by 1.28 stable and 1.29 mainline in 2025. As of 2026-11 the 1.27 tag gets no security rebuilds, and this is the only internet-facing component.
- **Fix:** Use a supported stable tag (`nginx:1.28-alpine` or the current stable) pinned by `@sha256:` digest, with Renovate/Dependabot bumping it. Pin `node:22-alpine` the same way. Optionally add a `trivy image` scan job before push.

### M5. The deploy causes downtime, has no health gate or rollback, and leaves registry creds on the VPS
- **Where:** `.gitlab-ci.yml:95-96`
- **Evidence:**
  - `docker rm -f $CONTAINER_NAME || true && docker run -d ...` kills the running site before the new one is proven healthy, and the job never checks `HEALTHCHECK` status. A bad image (for example, a non-root nginx startup failure) means an outage until someone re-runs an older pipeline by hand.
  - `docker login` writes a (short-lived) job token into the VPS `~/.docker/config.json` and never logs out.
  - The container runs without hardening flags.
- **Fix:**
  - Pull the image, then `docker run -d --name ${CONTAINER_NAME}-next ...` on an alternate port, or rename the old container first.
  - Poll `docker inspect -f '{{.State.Health.Status}}'` until `healthy` (with a timeout), then swap the reverse-proxy upstream or stop the old container. On failure, keep or restore the old container and `exit 1`.
  - Run `docker logout $CI_REGISTRY` after the pull.
  - Add `--read-only --tmpfs /tmp --cap-drop=ALL --security-opt=no-new-privileges --pids-limit=100 --memory=128m`. The nginx.conf already writes only to `/tmp`, so `--read-only` fits.

### M6. Test gaps: core pure logic has no unit tests; nginx headers, CSP and the WebGL path are not exercised in CI
- **Where:** `vitest.config.ts` (includes `tests/unit/**`, but `tests/unit/` does not exist), `.gitlab-ci.yml` (no e2e or Lighthouse job), `playwright.config.ts:28` (tests run against `astro preview`, not nginx)
- **Evidence:**
  - All 42 vitest tests are in `tests/content/cv-facts.test.ts`.
  - The following are untested, although each is pure and easy to cover: `ScrollTimeline.timeAt/measure` (anchor clamping, collapsed spans, end anchor reaching `T_END`), `QualityProbe` (warm-up, downgrade once, last tier), `CinematicEngine.advance` intro and smoothing, `fitFov`, `sceneRangeOf` monotonicity.
  - The CSP and security headers in `deploy/security-headers.conf` are never sent by `astro preview`, so a CSP that blocks hydration, the grain `data:` image or a future chunk would ship green.
  - The Playwright suite runs locally only.
- **Fix:**
  - Add `tests/unit/scroll-sync.test.ts` (jsdom or a stubbed `getBoundingClientRect`), `quality.test.ts` and `timeline.test.ts`.
  - Add a CI `e2e` job on `mcr.microsoft.com/playwright:v1.65.1-noble`.
  - Add a container smoke job: `docker run` the built image, `curl -I` to assert CSP, HSTS, `Cache-Control` per location and 404 status, and run one Playwright spec against `:8080` that fails on `page.on('console')` CSP violations and on `pageerror`.
  - Wire `lighthouserc.json` into CI, or delete it.

---

## Low

### L1. The resize handler is not coalesced and reallocates every post render target on each event
- **Where:** `src/components/CinematicStage.tsx:58-62,68`, `src/cinematic/engine.ts:134-148`
- **Evidence:** Each `resize` event runs `composer.setSize`, which reallocates RTs for the composer, the bloom mips (about 10 RTs) and the render pass, and also runs `timeline.measure()`, which reads `getBoundingClientRect` for every section. Window drags fire 30-60 events a second.
- **Fix:** Coalesce with `requestAnimationFrame` (one pending flag), or debounce about 100 ms for `engine.resize` while calling `sync()` immediately. Also consider a `ResizeObserver` on `document.body` so `measure()` re-runs when content height changes without a window resize.

### L2. The WebGL2 feature probe leaks a throwaway context
- **Where:** `src/components/CinematicStage.tsx:17-23`
- **Evidence:** `getContext('webgl2')` creates a full GPU context that lives until GC. Chrome caps live contexts at about 16 and evicts the oldest, which can lose the real engine context and trigger H1.
- **Fix:** `const gl = canvas.getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl;`

### L3. A malformed URL hash throws in LanguageSwitch
- **Where:** `src/components/LanguageSwitch.astro:48`
- **Evidence:** `decodeURIComponent(location.hash.slice(1))` throws `URIError` on input like `#%E0%A4%A`. The id is also not checked against existing sections before being copied into the other-locale link.
- **Fix:** Wrap the call in try/catch, or accept the id only if `document.getElementById(id)?.hasAttribute('data-scene-section')`. Encode it back with `encodeURIComponent` when building the href.

### L4. Label-in-name mismatch on the language switch (WCAG 2.5.3)
- **Where:** `src/components/LanguageSwitch.astro:19-23`, `src/i18n/ui.ts:34-35,55-56`
- **Evidence:** The visible text is `EN`/`VI`, while `aria-label` replaces it with "Switch to English" / "Chuyển sang tiếng Việt". Speech-control users who say "click EN" get no match. Lighthouse and axe do not flag this by default.
- **Fix:** Drop `aria-label` and add visually hidden text: `<span aria-hidden="true">EN</span><span class="sr-only">Switch to English</span>`, or make the label start with the visible text ("EN, Switch to English").

### L5. `dispose()` makes the canvas permanently unusable
- **Where:** `src/cinematic/engine.ts:216`, `src/components/CinematicStage.tsx:85-106`
- **Evidence:** `forceContextLoss()` leaves the same `<canvas>` holding a lost context. Any remount on that element would create a renderer on a dead context: a dev HMR effect re-run, React StrictMode, or a future `labels` prop change.
- **Fix:** Key the canvas so React replaces the element on remount, or render a fresh canvas inside `mountEngine` and append and remove it there.

### L6. Quality tiers are incomplete and duplicated
- **Where:** `src/cinematic/engine.ts:36-41`, `src/cinematic/quality.ts:4-8`, `src/cinematic/sea/water.ts:215-216`, `src/cinematic/map/table-props.ts:108-109`
- **Evidence:**
  - `DEFAULT_RENDER_SETTINGS` duplicates `QUALITY_TIERS[0]`, which breaks the "no duplicated constants" rule.
  - The `water.ts` comment says the reflection size "can be lowered at low tiers", but `RenderSettings` has no such field, so the mirror pass (a second full scene render) runs at 512² on every tier.
  - The lowest tier sets `lamp.castShadow = false` but keeps `renderer.shadowMap.enabled = true`.
- **Fix:** Define `DEFAULT_RENDER_SETTINGS = QUALITY_TIERS[0]` in one place. Add `reflectionSize` (or skip the mirror and fade to a sky-colour reflection) to the lowest tier. Toggle `renderer.shadowMap.enabled` with `shadows`.

### L7. Poster capture duplicates timeline constants
- **Where:** `scripts/capture-posters.mjs:23-34`
- **Evidence:** The literal `t` values (`4.6` = `T_HERO`, plus the chapter midpoints) are hand-copied from `timeline.ts` and `scene-ranges.ts`. They drift silently if `ARR`/`DEP` change, leaving posters that no longer match the 3D frame.
- **Fix:** Use a midpoint convention, for example `POSTER_T[id] ?? (from + to) / 2`. Expose it through a dev-only JSON endpoint or `/dev/stage/?section=<id>` that resolves `t` from `SCENE_RANGES` in the browser.

### L8. Build-context hygiene
- **Where:** `.dockerignore`, `.gitlab-ci.yml:59-69`
- **Evidence:** `.claude/`, `.lighthouseci/`, `.npm/` (the CI cache dir) and `README.md` are not ignored, so `COPY . .` (`Dockerfile:11`) invalidates the build-layer cache whenever those change. `docker-image` `needs: build-site` but rebuilds `dist` inside Docker, so the same build runs twice.
- **Fix:** Add `.claude`, `.lighthouseci`, `.npm` and `*.md` to `.dockerignore`. Either drop the `build-site` artifact dependency, or make the runtime stage `COPY dist/` from the CI artifact. The latter is faster but couples the image to CI.

### L9. CSP relies on `script-src 'unsafe-inline'`
- **Where:** `deploy/security-headers.conf:4-9`
- **Evidence:** The comment says hashes are impractical, but the inline scripts (the astro-island bootstrap and `no-js`→`js`) are deterministic per build. Real XSS risk is low because the site is static with no user input, so this is defence-in-depth only.
- **Fix:** Use Astro's built-in CSP hash generation (`security.csp` in recent Astro majors; I could not check the installed 7.4.13 schema because node_modules was blocked), or hash the scripts at build time and template them into the nginx snippet. Then remove `'unsafe-inline'` from `script-src`.

### L10. The motion and viewport gates are checked only once
- **Where:** `src/components/CinematicStage.tsx:15,87`, `src/pages/[lang]/index.astro:31`
- **Evidence:** If the user turns on reduced motion after the engine starts, nothing happens. `client:media` only gates hydration, so shrinking the window below 768 px keeps the engine rendering behind the narrow layout.
- **Fix:** Subscribe to `matchMedia('(prefers-reduced-motion: reduce)')` and `(min-width: 768px)` change events. On mismatch, stop the engine and remove `ACTIVE_CLASS`; on match, start again.

### L11. An exception in `renderFrame` repeats on every frame
- **Where:** `src/cinematic/engine.ts:153-156`
- **Evidence:** `requestAnimationFrame(loop)` is scheduled before `renderFrame`, so a throw re-fires every frame (console flood, frozen canvas) and the page never falls back to posters.
- **Fix:** Wrap `renderFrame` in try/catch inside `loop`. On error, call `stop()`, remove `ACTIVE_CLASS` via a callback, and log once.

---

## Edge Cases Found During Scouting
- **Scroll mapping is correct for the current layout.** The last section (`contact`, `size="long"`, min-height 240svh ≥ vh/2) gives a contact anchor below `maxScroll`, so `T_END` is reachable. If a future layout makes the last section shorter than 0.5 vh, the contact anchor clamps to `maxScroll` and `timeAt` returns `T_MAP1` (79) at the bottom, so the 79→90 ending never plays. Worth a unit test (M6).
- **NaN:** `clamp` (`math.ts:3`) passes NaN through (`Math.min(b, Math.max(a, NaN))` = NaN). It is safe today because `scroll-sync.ts:31` filters non-finite values, but `setTime` has no guard if a caller passes `Number(query.get('t'))`-style input. The dev page uses `|| 0`, which is fine.
- **Hash jump with smoothing:** a jump traverses the intermediate timeline, including both cut dips, for about 1.4 s and drives M1's per-frame chart uploads. This is intended (`HEADING_SNAP_GAP`), but it amplifies M1.
- **Dev page:** `/dev/[scene].astro` returns `[]` in PROD, so it is not shipped. I confirmed this from source, not from `dist/` (blocked).
- **Unmount race:** `cancelled` is checked after the dynamic imports and again after the promise chain, so `mountEngine` is correctly guarded.

## Positive Observations (for risk calibration only)
- Non-root nginx with all temp paths moved to `/tmp`, `server_tokens off`, `add_header ... always` repeated per location (the correct workaround for add_header not inheriting), relative redirects behind the proxy, and a `/healthz` endpoint.
- CI: protected variables, `known_hosts` pinned (no `StrictHostKeyChecking=no`), job token passed over stdin, manual deploy limited to the default branch.

## Recommended Actions (priority order)
1. H1: context-loss handler that restores posters (plus L2 and L11; together about 30 LOC).
2. H2 + M1: phase-aware or rolling quality probe, and stop the full chart texture upload on every frame.
3. M4 + M5: supported, digest-pinned nginx image; health-gated deploy with rollback; container hardening flags.
4. M6: unit tests for `scroll-sync`, `quality` and the timeline, plus a container smoke test that checks headers and CSP; run e2e in CI.
5. M2 + M3: move grain and flare to the GPU or onto compositor-only properties, and throttle the loop when idle.
6. Low items as they come up.

## Metrics
- Type coverage: strict TS, astro check 0 errors (caller-verified). Non-null assertions are used on indexed access (`QUALITY_TIERS[this.tier]!`, `uniforms.exposure!`) and are acceptable.
- Test coverage: 0 unit tests on `src/cinematic/**`; content facts only.
- Linting issues: 0 (caller-verified).

## Verified vs Assumed
- **Verified by reading the source:** all file:line citations above; there are no `webglcontextlost` listeners and no `tests/unit` directory; chart texture is 2048×1152; probe timing logic.
- **Assumed, not checked:** nginx 1.27 EOL status (from the nginx release cadence; I did not query a registry), Astro 7 CSP config key name, Chrome's context-eviction limit, and the non-root container start in practice (no `docker run` performed). I did not inspect `dist/`.

## Unresolved Questions
1. Is the VPS reverse proxy the TLS terminator, and does every subdomain of the domain serve HTTPS? `Strict-Transport-Security ... includeSubDomains` (`security-headers.conf:10`) will break any HTTP-only subdomain.
2. Has the image ever been run non-root end to end (`docker run` then a `/vi/` 200)? The nginx image entrypoint scripts try to write to `/etc/nginx/conf.d` and only log warnings; I could not confirm a clean start.
3. Is a 30 fps idle cap or an idle pause acceptable for the art direction (M3)?

Findings: critical=0 high=2 medium=6 low=11 new=19
Status: DONE_WITH_CONCERNS
Summary: No critical defects. The two high items are the missing WebGL context-loss handling, which leaves posters hidden behind a blank canvas, and a quality probe that never measures the map phase. Ops and test gaps (EOL nginx, a deploy with no health gate, no unit tests on the scroll and quality logic, CSP never tested) should be fixed before relying on production.
