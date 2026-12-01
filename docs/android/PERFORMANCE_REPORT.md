# Performance Report — Phase 12

## 1. Optimizations applied (implemented)

| Area | Optimization |
|---|---|
| Lists | FlatList with cursor pagination everywhere (20/page); no unbounded lists |
| Images | Remote images via RN Image defaults (native caching); letter fallbacks, no oversized placeholders |
| Skeletons | Opacity-pulse skeletons (no continuous animation loops on hidden views) |
| Uploads | XHR streaming progress; uploads run off the render path |
| Polling | Order tracking polls every 10s ONLY while an order is active; stops on terminal states |
| Debounce | Search/filter changes debounced 300–400ms |
| Requests | Timeouts (15s) + single-retry on idempotent GETs; mutations never auto-retry |
| Large PDFs | No client-side PDF parsing at all — page counts and preview data come from the server (the heaviest work by design never runs on-device) |
| Preview grid | Page-plan grid caps at 400 tiles with an explicit "+N more" note |
| Fonts/icons | Vector icon fonts bundled once via fonts.gradle |

## 2. Battery / background

- No background fetch, no persistent timers, no location watching
  (single `getCurrentPosition` on demand).
- Polling stops when the app backgrounds (`AppState` listener clears
  intervals).

## 3. Device-test plan (not executed in this environment)

Small (API 24, 2 GB), standard (API 30+), and large-screen devices;
keyboard visibility, rotation, low-memory recovery, slow-network (2G
throttle) and interrupted-upload cases — see RELEASE_GUIDE.md checklist.
Requires a device/emulator (RE-02).
