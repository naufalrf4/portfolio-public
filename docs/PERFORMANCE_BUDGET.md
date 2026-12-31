# Performance acceptance

## AR-07 connected preview

[Twenty connected browser runs](archive-evidence/ar07/performance.json) on 30 December 2026, five per route and viewport. Values are medians except for the slowest LCP.

| View | LCP | Slowest LCP | CLS | JavaScript | Total bodies |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home at 1440 × 900 | 2,148 ms | 2,316 ms | 0.000009 | 58,382 B | 532,849 B |
| Publications at 1440 × 900 | 1,456 ms | 1,824 ms | 0.000009 | 58,382 B | 330,751 B |
| Home at 390 × 844 | 972 ms | 1,396 ms | 0.000060 | 58,382 B | 516,230 B |
| Publications at 390 × 844 | 624 ms | 1,984 ms | 0.000060 | 58,382 B | 330,751 B |

The browser used DPR 2, no artificial throttling and no interactions. The [measurement script](../prototype/archive/tests/metrics.js) counts `encodedBodySize` for the initial document and requests begun in the first five seconds. Exclude the measurement script and HTTP headers. The preview server applies gzip level 9 to eligible text. Local responses revalidate or use no-store. The upstream service may cache public reads. One KiB is 1,024 bytes. Other browser review work ran concurrently, so local latency varied.

Collect buffered LCP after 5.1 seconds and use the maximum initial CLS session window with one-second gaps, excluding shifts after recent input. The current local sample stays within the numerical LCP, CLS, JavaScript and initial transfer targets. Homepage JavaScript grew by 3,186 bytes from AR-06. A 1280 × 800 project selector sample measured 69 frame intervals, median 33 ms, p95 50 ms and maximum 83 ms. That observation concerns this browser session only. The review uses no WebGL or model payload. Field interaction latency, cold deployment performance, actual device behavior and production asset budgets are open. Measure the real deployment build again before release.

## AR-06 connected preview

[Browser measurements](archive-evidence/ar06/performance.json) for the [candidate](AR06_REVIEW.md) on 30 December 2026. Each row uses five fresh navigations without input. The table gives medians and the slowest LCP observed in each group.

| View | LCP | Slowest LCP | CLS | JavaScript | Total bodies |
|---|---:|---:|---:|---:|---:|
| Home at 1440 × 900 | 1,040 ms | 1,652 ms | 0.000010 | 55,196 B | 518,945 B |
| Publications at 1440 × 900 | 528 ms | 880 ms | 0.000010 | 55,196 B | 315,332 B |
| Home at 390 × 844 | 720 ms | 1,492 ms | 0.000065 | 55,196 B | 502,326 B |
| Publications at 390 × 844 | 724 ms | 788 ms | 0.000065 | 55,196 B | 315,332 B |

The [measurement module](../prototype/archive/tests/metrics.js) collects browser response bodies starting in the first five seconds using encodedBodySize. Every request counts, including the navigation, fonts, images, CSS, modules and data. Exclude only the measurement module and HTTP headers. The loopback Node preview uses level 9 gzip for text. Static resources revalidate and the read API uses no-store. Upstream response latency and caching can vary. Avatar handles have been replaced with ordinals in the saved trace.

T3 Chromium ran at DPR 2 with no artificial throttling. The final buffered LCP candidate is read after 5.1 seconds. CLS uses the largest five-second session window with one-second gaps, excluding recent input. The results meet the numerical LCP, CLS, JavaScript and Home delivery targets in this local sample. Neither field INP nor deployment performance can be inferred. The portable bundle contains the entire archive and is excluded. See the production protocol below.

## AR-05 measurements

[Raw timings, bytes by file and baseline shifts](archive-evidence/p1/performance.json) from the [browser measurement](../prototype/archive/tests/metrics.js) on 30 December 2026. Each row contains five fresh navigations to the connected Node preview on loopback. Values are medians. The preview server applies `no-store` and gzip level 9 for eligible text responses. Chromium ran at DPR 2 without network or CPU emulation. The upstream public catalogue was live.

| View | LCP | CLS | JavaScript | Total |
|---|---:|---:|---:|---:|
| Home at 390 × 844 | 1,040 ms | 0.000065 | 47,491 B | 458,851 B |
| Home at 1440 × 900 | 1,012 ms | 0.000010 | 47,491 B | 458,851 B |
| MonevHub at 390 × 844 | 744 ms | 0.000065 | 47,491 B | 572,391 B |
| MonevHub at 1440 × 900 | 736 ms | 0.000010 | 47,491 B | 572,391 B |

Home initially displaced the entire main landmark by the header height. Reserving the actual responsive header and taking the loading indicator out of flow reduced median CLS from 0.073525 on mobile and 0.057639 on desktop. The small residual shifts are consistent with the loading label changing fonts. The three fonts contribute 191,640 bytes. Keep them local and consider route-level subsetting only with a verified character inventory.

The browser sums `encodedBodySize` for the navigation and every same-origin resource starting in the first five seconds. Repeated requests count again. The measurement module is excluded. LCP uses the last buffered candidate at the 5.1 s observation point. CLS uses the largest session window excluding shifts after recent input. Total excludes HTTP headers. Test scripts, the offline anthology and manual downloads stay outside the ordinary navigation. The server makes public reads independently. Those upstream response bodies are represented by their filtered browser payloads.

## Production release criteria

| Measurement | Limit |
|---|---|
| LCP | 2.5 s |
| CLS | 0.1 |
| Field INP | 200 ms at p75 |
| Initial Home JavaScript | 150 KiB |
| Initial editorial JavaScript | 100 KiB |
| Initial Home response bodies | 1 MiB |
| Optional 3D transfer | 2 MiB |
| WebGL scene frames while hidden | 0 |

Use 1024 bytes per KiB. In production count inline code in the script budget and once inside the document cost. Count hydration, automatic media, CSS, fonts, data and chunks. Measure actual compressed bodies for five seconds after load without input. Use a network trace for unavailable cross-origin sizes. Compare per-file gzip estimates separately. Do not mix transport and source bytes. Include decoders, renderer, model, textures and environment in deferred cost. P1 uses SVG and CSS perspective. It has no WebGL scene or model transfer.

The local readings are diagnostic. Production approval still requires both Astro builds, a Pages preview, a physical phone and five cold navigations per route and size with 4× CPU slowdown, 1.6 Mbps down and 150 ms RTT. Measure tasks and interactions separately. Field INP needs a sufficient real-user sample. Validate motion, consent boundaries, view visibility and context loss for any future renderer.
