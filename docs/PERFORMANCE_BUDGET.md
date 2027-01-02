# Performance budget

| Measurement | Limit |
|---|---|
| Largest Contentful Paint | 2.5 s |
| Cumulative Layout Shift | 0.1 |
| Interaction to Next Paint, field data, 75th percentile | 200 ms |
| JavaScript on Home, compressed | 150 KiB |
| JavaScript on reading pages, compressed | 100 KiB |
| Home, all responses in the first five seconds | 1 MiB |

One KiB is 1,024 bytes. Count inline scripts in the JavaScript figure.

## Current size

Measured on 2 January 2027 on the Cloudflare build at 1280 by 800, without scrolling. Text is counted at gzip level 9. Content came from the test fixtures, so real project photos are not included.

| Page | JavaScript files | CSS | Fonts | All responses |
|---|---:|---:|---:|---:|
| Home | 20.1 KiB | 37.5 KiB | 187.1 KiB | 299 KiB |
| Work | 20.1 KiB | 37.5 KiB | 187.1 KiB | 257 KiB |
| Publications | 20.1 KiB | 37.5 KiB | 187.1 KiB | 264 KiB |
| Contact | 25.1 KiB | 37.5 KiB | 187.1 KiB | 270 KiB |

Each page also carries about 4 KiB of inline script. The three fonts are the largest part. All routes share one stylesheet.

## Not enforced

The [gate](QUALITY_GATES.md) checks that the first screen appears soon after load and that a slow feed does not hold a page. It does not measure LCP, CLS, INP or transfer size. Before a release that adds media, fonts or scripts, measure a Preview with 4x CPU slowdown, 1.6 Mbps down and 150 ms round trip, then check field data after the release.

Earlier tables in this file measured the design prototype, not this site. They remain in Git history.
