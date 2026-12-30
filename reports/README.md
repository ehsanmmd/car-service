# ServiceFlow engineering report

> These measurements cover Step 6 with the original schematic map. They predate the external Google Maps embed and do not describe its network cost.

## Loading the Persian service finder

The median initial transfer fell by **46%** at both viewport sizes. The largest visible content appeared 480 ms earlier on desktop and 88 ms earlier on mobile in these runs. Desktop first paint was 36 ms slower, and observed layout shift increased slightly. Three samples per viewport are enough to show a repeatable byte reduction but too few to establish general timing improvements.

| Finder metric | Mobile before | Mobile after | Desktop before | Desktop after |
|---|---:|---:|---:|---:|
| Transferred data, decimal kB | 539.1 | 291.1 | 551.5 | 299.3 |
| Requests | 36 | 24 | 41 | 25 |
| First contentful paint, ms | 696 | 608 | 620 | 656 |
| Largest contentful paint, ms | 696 | 608 | 1,384 | 904 |
| Layout shift sum | 0.027 | 0.028 | 0.055 | 0.056 |

Cards use 260 × 240 WebP thumbnails. The eight thumbnails total 74,112 bytes. Chromium still fetched all eight even with lazy loading, so the savings came from smaller files and lower background traffic. The finder no longer prefetches every linked center. The tradeoff is that opening a center can now require an extra network round trip. The app preloads the Persian font locally.

### Measurement method

The baseline is commit `b01385a`. Both builds ran in production mode on localhost in Chromium 156.0.8078.79. Each cell is the median of three fresh browser contexts at 390 × 900 or 1400 × 900 CSS pixels. Chromium network emulation used 100 ms latency, 2 Mbps downstream and 1 Mbps upstream with no CPU slowdown. Mobile here means a narrow viewport on the same host.

The script waits for load, font readiness and another 1.8 seconds. It sums navigation and resource timing transfer sizes, captures the latest LCP candidate and adds layout shifts without recent input during that interval. The shift sum is a short lab observation, not a field CLS percentile. This test does not measure interaction latency, deployment infrastructure, actual handset performance or repeat visits.

[Raw baseline](before.json) · [Raw optimized results](after.json)

## Accessibility

The initial axe-core 4.14.1 scan reported contrast and visible-label mismatches. The updated teal meets the contrast checks, map pins include their visible prices in their accessible names, and day buttons announce the visible abbreviation and date. A keyboard skip link moves focus to the main content. Focus outlines and reduced-motion preferences are supported.

The second scan reported **zero violations in 13 scans**. These cover the finder, filters, calendar, vehicle dialog, invalid contact form and empty booking history at each width, plus the mobile map. The script applies the WCAG A and AA tags listed in [accessibility.mjs](../accessibility.mjs). Keyboard tests exercise the skip link, time selection and dialog dismissal. Automated checks cannot establish WCAG conformance. Screen-reader testing with Persian speech and testing on real phones remain open.

[Baseline scan](axe-before.txt) · [Updated scan](axe-after.txt)

## Connectivity and booking integrity

The last known availability remains visible when connectivity drops. A warning identifies stale results and offers a manual retry. Background requests pause offline and on hidden tabs. Failed refreshes use increasing delays capped at 32 seconds, checked on the four-second polling interval. The browser requests fresh data on reconnection.

The browser tests verified three cases against an isolated SQLite database.

1. Search still filtered the loaded directory offline. The warning cleared after reconnection.
2. A desktop submission failed before reaching the API. The review kept the entered details and an explicit retry produced one reservation.
3. A mobile submission reached SQLite but its response was dropped. A refresh matched the owner's saved appointment by center, service, day and time and recovered the receipt. The owner had exactly one booking.

Offline use requires an already loaded page. The app cannot guarantee a slot without server confirmation. Receipt recovery depends on the same browser session. The separate database test also confirmed that four competing processes produced exactly one active reservation.

## Reproduce

Use Node 24 and a local Chromium installation. Set CHROME if Chromium is outside /usr/bin/chromium. Run the following from the project root.

```sh
npm ci
npm run build
SERVICEFLOW_DB="$(mktemp -d)/test.sqlite" npm start
```

In a second terminal, run each command separately so the checks do not compete for CPU. Measure before creating test records.

```sh
npm run measure
npm run audit:a11y
npm test
```

The measurement command writes reports/current.json. To repeat the baseline, run the same measurement script against a production server built from the baseline commit.
