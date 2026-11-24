# BinSight: build plan (Arbiter Hacks V1, Theme: Rethinking Waste)

**Deadline:** Sun Dec 20, 2026, 9:00 PM PST (Mon Dec 21, 12:00 AM ET). Submit to the **Theme track only**.
**Required:** a public repo, a 2–3 minute demo video (YouTube/Vimeo), a written description, and the Theme paragraph (the specific waste problem and how we'd measure success).

## Rubric → what we built for it
- **Impact on waste (35%).** Targets recycling *contamination* at the point of disposal, measured with audit-based before/after contamination rates, wrong-bin catches, kg kept out of recycling, CO₂e and battery hazards.
- **Technical execution (25%).** On-device zero-shot vision (MobileCLIP-S0 via Transformers.js, fp16, WebGPU/WASM) with prompt-ensembled text embeddings precomputed offline, a full TrashNet benchmark, rule packs, Postgres-backed audits and interventions, a PDF sign generator, and tests.
- **Feasibility (20%).** No hardware and no app install. It works on every existing bin with a printed QR code, costs nothing per scan, keeps photos private, and gives facilities the numbers their reports use.
- **Presentation (20%).** A demo video that follows a coffee cup from scan to sign to before/after proof.

## Done
- [x] Catalog of 37 items + 4 rule packs (US, US without compost, NYC, SF)
- [x] On-device classifier + confirm-when-unsure UX + text search fallback
- [x] Bin QR pages that catch wrong-bin items and log them
- [x] Audit tool (tap counts + photo ID), contamination by count and weight
- [x] Smart sign PDF aimed at each bin's top contaminants + intervention log
- [x] Impact dashboard (before/after, weekly chart, per-bin table, live feed, method note)
- [x] TrashNet zero-shot benchmark: 78.7% material, 83.5% right-bin
- [x] Demo site with simulated history (labeled)
- [x] Vitest unit tests

## Next
- Fine-tune a linear head on the confirmations people log (active learning)
- Multi-item detection for whole-bin photos (OWL-ViT / YOLO-World on the device)
- More city rule packs from open municipal data; Spanish UI
- Export for STARS / AASHE campus sustainability reporting
