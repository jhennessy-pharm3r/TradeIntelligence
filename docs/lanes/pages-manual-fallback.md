# Draft GitHub Pages manual fallback

The owner already selected branch publication, but direct deployment receipt requests continued returning HTTP 404. This is a proposed alternative, not a settings change or a published URL. It checks out the exact reviewed public-demo staging commit, verifies deployment metadata and every file against the pinned manifest, packages only the allowlisted static assets, and publishes only when manually dispatched from this repository’s default branch. It has no push, PR, or schedule deployment trigger and does not create a remote site by itself. No feature branch, secret, private data, or implementation fixture is packaged.

## Owner decision and operation
1. If branch publication still fails, review this workflow and choose whether to use it instead. Only after review and owner approval, integrate the workflow on the default branch and set **Settings → Pages → Source → GitHub Actions**. Do not change repository security settings, environment protections, or DNS to run this alternative.
2. From Actions, manually run **Publish reviewed public demo** on `main`. Job history contains the packaging and deployment decisions. The workflow does not auto-enable Pages.
3. A successful deploy job is not the end-to-end check. Independently verify the live exact release and manifest hashes and exercise the real Products, Trade and Regulation links before announcing a URL. Follow the [M public Pages verification runbook](m-public-pages-verification.md) for the independent four-asset receipt and browser smoke checklist.

Pins: staging `e2ce231c308c64c39e542b80e3ac415fe1cc685a`; source `3ce989da9dd456fad9166d8b9d5f89568ed6b38f`; public demo `integrated-2026-12-01-142fb2ff0651`; manifest SHA-256 `37035168457739ec9336c7a05d562fcba788d62d611b357a6e950428a36d6c85`. This first fallback is intentionally pinned, with no operator-provided arbitrary branch input. A later pilot must update the reviewed stage/source/release/hash pins together.

## Second bounded public demo candidate

- Exact evidence/application source: `c09eed0dec166d159f85eac573c93b95a3c82f00` ([PR #21](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/21), independently approved; [Quality run 46737425047](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/46737425047)).
- Release: `integrated-2026-12-01-944bd78fdbbc`; data SHA-256 `36d0f667e4fb2beaedc013a1774fb6d1389d74c6fe2c553d9395dce70fd49d3c`; build manifest SHA-256 `f838d9b0354b63762d99f18a4b510f22b873d31ffc643fd417787fd63ec264c4`.
- Immutable staged commit: `09a0a778fb00b5c90e234008182148a3cc6a832a`. Four allowlisted app assets plus three packaging files. Rebuilt the exact source and independently reconciled all staged Git object hashes. This is a candidate, not a public deployment receipt.
- After integration review, dispatch **Publish reviewed public demo** on `main`, then verify the deployed hashes and browser smoke paths for Organization, Trading Partners, legacy links and the in-app catalogue source reader. Do not change Pages settings or add automatic triggers.

## Cumulative next public demo candidate

- Candidate source `cfa643160c424330b6191f1c6f7c38d913765080`, data release `integrated-2026-12-01-0d645a07546f`, staged commit `7aa9e80c65f8ef61be4db489a305196f5f43501b`, manifest SHA-256 `17e5dc96ece8e913223495c3cd8e350fc14583fa971295b9121950cef44cd619`.
- Exact integrated replay checks, public release validation, rule pins and units, 28 production Chromium checks, and four-asset packaging succeeded on the source checkout. Scope: 96 findings from 28 sources, including 57 catalogue observations across 30 exact REFs, 8 independently verified FDA decisions, and separated historical USITC reference and FDA refusal charge source views.
- This candidate supersedes the earlier **queued** build for the next manual dispatch. The earlier stage remains immutable and reviewable. Do not claim the candidate is live until a successful dispatch and independently verified public hashes and browser checks.

## Exact December 2 cumulative review candidate

- Source `762ee280fb446efbd590cfbd63ec069cce2e9ad2`; seven-file archive `82a1fcc363ddbef4e7ecdcbdd30955ee14c4756d`; release `integrated-2026-12-01-d16077fff5d9`; manifest `cdff7a87678429c4bf0587afbc84c478e7aeb122d89f838ec1db94154bf3da61`; deployment marker SHA-256 `de458cf05a536ab10558a780a6704f0386a198d179cb685a89115ca03aae910c`.
- The source rebuild and actual staged archive independently matched all four application assets. Integrated replay and 93 JS, 67 Python parser, 5 staging, 8 FDA engine, and 68 Chromium tests passed. The actual staged package passed local 320px keyboard/detail/Back and offline checks at `/TradeIntelligence/`, including Brazil, Canada, Pakistan and Tcoag name history. See [master receipt](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331705869).
- When this pin update is independently reviewed and merged, the next manual `main` dispatch uses only this archive. The previous queued stage remains immutable. This does not dispatch, change settings, configure automatically, deploy or verify the public demo. After a manual run, verify the exact new live source, release, manifest, marker, asset bytes and representative routes.
