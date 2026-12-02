# E/I – FDA source documents for the fixed instrument decision cohort

[Master issue #1 scope](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7344916783) · [Standing handoff](../../DOT_HANDOFF.md) · Base `b8c3144138a5546fd4013e9b111db27c00cd4796`. This is one reusable document-reader batch on all eight fixed canonical JPA instrument decision rows, not new registrations or an expansion of the decision denominator.

## Source, provenance and disposition

Verified all eight exact FDA register records by ordinary public access on 2026-12-02. Each expected FDA Review row must point to the exact official attachment path for that same K-number. Downloaded seven reviewer originals from those links (HTTP 200 via HTTPS); verified the first physical page's administrative heading, exact PDF page count and SHA-256. This cohort contains two FDA instrument decision summaries, four ODE review memoranda, and one OIR decision memorandum. FDA groups the different document types under one link label; the app identifies the actual type, not an assumed clearance letter or an additional decision. Archive decision date and document date are separate; the audit does not assign a document date. FDA review PDFs and register/archival observations are evidence from the same regulator, not independent sources.

| FDA key | Linked review file disposition | Original identity check |
| --- | --- | --- |
| K082248 | Instrument decision summary | FDA register link and printed number |
| K082675 | ODE review memorandum | Exact FDA register attachment; no printed-number claim |
| K093001 | ODE review memorandum | Exact FDA register attachment; no printed-number claim |
| K093167 | ODE review memorandum | Exact FDA register attachment; no printed-number claim |
| K130090 | ODE review memorandum | Exact FDA register attachment; no printed-number claim |
| K151867 | OIR decision memorandum | Exact FDA register attachment; no printed-number claim |
| K212183 | No separate FDA Review PDF link in observed record | Existing [distinct historical letter audit](d-e-i-k212183-letter-reader.md) remains, not counted among seven |
| K253658 | Instrument decision summary | FDA register link and printed number |

Counts are eight registers checked, seven review links accepted, seven original PDFs verified, zero rejected within this selection, one review link not present, and zero new canonical decisions or registrations. The full [fixed receipt](../../lanes/e-i-fda-instrument-docs/receipt.json) documents both register/PDF byte SHA-256s, source URLs and precise heading locator; the [runtime projection](../../lanes/e-i-fda-instrument-docs/runtime.json) omits register bytes/hash, report URLs, source wording and non-admitted content. No moving source is fetched by the application, and no PDFs are bundled. The exact FDA register link is already visible as an optional audit path in the decision drawer.

**Publication boundary:** The [FDA website policy](https://www.fda.gov/about-fda/about-website/website-policies) describes reuse of FDA-authored site content subject to exceptions. Only normalized bibliographic facts of agency-labelled, agency-authored administrative pages are used here. FDA hosting is not proof of reuse permission for applicant attachments. No applicant submissions, PDF excerpts or graphics, case stories, methods or technical parameters are read into the projection or served. No result supports current authorization, product availability, company risk, formulation, generic material inference, commercial REF/UDI, site or shipment.

## Integration and independent replay

The reusable reader appears only in the exact Products decision detail, after matching the canonical claim and pinned source archive. Search, browser Back/Forward, US jurisdiction guard and official K boundary are preserved; the panel is not a separate finding and no release/export files change. K212183 continues through the earlier exact letter reader unchanged.

Save the eight original register responses using the exact URLs in the FDA decision policy, and the seven PDFs named in the receipt, as `<K>.html` and `<K>.pdf` outside the repository. Doc replay needs Python and Poppler. It compares exact fingerprints from the receipt and a scoped metadata projection; treat a changed source as a new vintage to review, not an automatic replacement.

```sh
python -B lanes/e-i-fda-instrument-docs/replay.py --originals <temporary-source-directory>
python -B -m unittest discover -s lanes/e-i-fda-instrument-docs -v
npm run validate && npm test && npm run build
npx playwright test tests/fda-instrument-documents.spec.ts tests/fda-k212183-letter.spec.ts --workers=1
```

Receipt SHA-256 `99cf79181e3c929f0e6cce9adc89780089cb22149a1091c5130d80c92ae1f97e`; runtime metadata SHA-256 `90fcda75dab7a35cb77c2d5d994330fdc4f55d81ae8b08c29f22c64f1d9dd687`. No changes to main, settings, upstream sources, Pages, or final client release.
