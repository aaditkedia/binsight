# BinSight

**Stop recycling contamination at the bin.** BinSight puts a QR code on every bin. One phone photo tells a person which bin an item goes in under *local* rules, and the AI runs entirely on their phone. Every scan and every bin audit then feeds a dashboard that shows a building which mistakes to fix, prints a smart sign aimed at exactly those mistakes, and proves with before/after audits whether the contamination rate dropped.

**Live:** https://binsight-virid.vercel.app · demo dashboard: https://binsight-virid.vercel.app/s/demo-wiley?k=demo

Built for **Arbiter Hacks V1, Theme Track: Rethinking Waste**.

## What it does

| | |
|---|---|
| **Scan at the bin** (`/b/:bin`) | The person snaps a photo and MobileCLIP-S0 runs on the device through Transformers.js (WebGPU or WASM, fp16, about 23 MB, cached after the first load). The item is matched to one of 37 waste items, then mapped to a bin with the site's rule pack. If the item is about to go in the wrong bin, BinSight says so and names the right bin nearby. Uncertain results ask the person to confirm, and that confirmation is logged. |
| **Rule packs** | US single-stream + compost, US single-stream (no compost), NYC DSNY (paper is separate; no compostable plastics), San Francisco Recology (coffee cups go to compost). |
| **Bin audits** (`/s/:site?tab=audit`) | Staff tap-count the items they find, or identify each one by photo. The audit is scored for contamination by count and by estimated weight. |
| **Smart signs** (`?tab=bins`) | BinSight generates a printable PDF sign aimed at *that bin's* top contaminants, with the bin's QR code. "I posted it" logs an intervention. |
| **Impact dashboard** (`?tab=impact`) | Contamination before vs after the first intervention, a weekly trend with intervention markers, wrong-bin items caught at the bin, kg kept out of recycling and compost, CO₂e avoided (rounded EPA WARM factors), batteries stopped, and a yearly projection. |
| **Model page** (`/model`) | A zero-shot benchmark on the full TrashNet dataset (2,527 photos), with a confusion matrix. |

## Model results (reproducible: `npm run eval`)

Zero-shot (no training on TrashNet) on all 2,527 TrashNet photos:
- **78.7%** 6-class material accuracy (cardboard 89%, plastic 83%, metal 84%, glass 77%, paper 71%, trash 58%)
- **83.5%** right-bin accuracy (recycling vs landfill under the US pack)
- About 50 ms per photo on a laptop CPU (Node); about 300 ms in headless Chrome using WASM

## Stack

React 19 + TypeScript + Vite · Transformers.js + MobileCLIP-S0 (on-device) · Vercel serverless function (`api/rpc.ts`) · Neon Postgres + Drizzle ORM · jsPDF + qrcode · Vitest

## Run it

```bash
npm install
cp .env.example .env.local        # add a Neon DATABASE_URL
npx drizzle-kit migrate
npx tsx scripts/seed-demo.ts      # optional: demo site with simulated history
npm run build && npx tsx scripts/serve.ts   # or deploy to Vercel
npm test
npm run embed                     # regenerate label embeddings after editing src/shared/catalog.ts
npm run eval -- ../data/dataset-resized   # TrashNet benchmark
```

Before running `embed` or `eval`, bundle the shared modules: `npx esbuild src/shared/catalog.ts --format=esm --outfile=scripts/.catalog.mjs` (and the same for `zeroshot.ts`).

## Honest notes

- The demo site **Wiley Dining Court** has *simulated* audit and scan history (`scripts/seed-demo.ts`) so judges can explore a six-week before/after. It is labeled as demo data in the UI. Scans made on it are real and added live.
- Weights use typical item masses, and CO₂e uses rounded EPA WARM factors. These are estimates of the trend, not a certified waste audit.
- No paid AI APIs are used, and photos never leave the device.

MIT © 2026 Aadit Kedia
