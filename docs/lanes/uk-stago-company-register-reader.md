# B/C/I: UK Companies House supporting evidence

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333753836) · branch `dot/uk-stago-company-register-reader` · base `5c341ebb49df1b5bebbf6157fded15fb2e3fa482` (landed source [#96](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/96)).

Open Organization → **View United Kingdom register evidence**, or `#/organization?country=GB`. As with the French reader, the entry carries the active search and lets the public evidence jurisdiction select the scoped panel. A literal search of selected register fields narrows this supporting view; no results is not evidence of absence.

One selected Companies House entity, DIAGNOSTICA STAGO UK LTD, number 05335357. The overview reports incorporation on 2005-01-18; the exact NEWINC index and page-1 certificate corroborate the date and certificate number 5335357 without the leading zero. SIC 71200 is a classification observed in the overview at capture, not part of a historical SIC finding, or a claim about what the company does. No status, legal authorization, subsidiary, ownership, trading partner, premises or FEI inference. No addresses, people, financials, citation of other PDF pages, full pages or raw scan/OCR text.

Three optional audit foldouts show source locations, original byte SHA-256, and both captures, and link only on explicit navigation. The projection attributes the selected facts to Companies House and does not claim source-document reuse rights. Supporting evidence is separate from canonical records, counts, exports, FDA facilities, and the France/Pakistan readers. No data, pin, workflow, stage, live or upstream change.

## Local verification

- Source receipt SHA-256 `bb982abaee5169022a78953cadf9911b5d138056d7f14fc1a3ae7b5c7c7861af`. Runtime allowlist SHA-256 `484e2bca3779a0d48877d1925c76d07a6a55354ff1e6454154ae8ae6bf1a3192`. Both exact original sets replayed, six Python each.
- The integrated replay preserves canonical `d12e977a850735201d11d27d7dafcea330d8b923f3fb9bfe5d5d922cd04fba35` (107 findings/37 sources/24 originals). 121 JS plus five F pins and eight F tests. Exact local four-asset manifest `b187d618866487feb2f497a139fbd3d1fbd45e363ad76ff475ab3fe45ef7c468`.
- All 113 production Chromium tests passed. Scoped coverage includes the Organization entry, offline keyboard and Back/Forward at 1440 and 320px, exact labeled facts and audit link, filter negatives, country and route separation, and disabled exports for a UK-only key. The deployed first bounded demo and the manual staged queue remain distinct from this preview. No new human acceptance or live proof.
