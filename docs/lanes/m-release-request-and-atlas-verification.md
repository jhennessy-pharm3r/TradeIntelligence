# Explicit public-demo release requests and Atlas verification

The public demonstration can now be staged and published through a reviewed commit to `release-requests/public-demo.json`. The original manually dispatched, immutable-stage Pages workflow is retained as an independent rollback path. The new workflow uses the existing github-pages environment and its approvals; it does not change repository or account security settings.

## Current immutable candidate

- Runtime source: `1c04f86abef8c40fbca571f18e513f14a5dc6baa` (main).
- Exact [Quality run 47148038670](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47148038670): validation and build succeeded, 310 model tests, 350 Chromium tests, 5 Firefox facility/recall, 4 headed Firefox Atlas and 2 Firefox failure/fallback tests passed.
- [Staging run 47148458909](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47148458909): independently rebuilt artifact manifest SHA-256 `88f6274a9971f45936247ab83e2267205ea7e40bfabd1934606a51e83ff506c4`, exactly matching the Quality logs; artifact 15746603539 ZIP SHA-256 `50fd8eed44c3b989527a33b001ae0216fbc77ec11a1cfbdc63bb9a8f5196280f`.
- Deployment request commit `d0d371032f38c474a43c40b0f09167d9809c08c0`; [publication workflow 47149096743](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/47149096743) started. Do not describe the candidate as deployed until the actual deploy, public hashes and live Atlas browser gates pass.

## Release contract

The request has four fields: mode (stage or deploy), source_commit (40 hexadecimal digits, ancestor of the request commit), quality_run (positive integer identifying successful main push Quality for that source), and manifest_sha256 (null for stage, exact 64-character reviewed manifest digest for deploy). Only an explicit request-path commit or manual dispatch starts this workflow. No ordinary runtime push publishes automatically.

The package job has read-only contents and Actions permissions. It reproduces exact evidence inputs, validates the release, tests and builds the pinned runtime, checks the fixed public asset allowlist, all manifest hashes and byte counts, and the evidence release ID. Deploy mode must match the independently recorded manifest digest. The Pages job retains the existing environment and minimal pages/id-token permissions; normal HTTPS verification compares the served marker, manifest, index and every approved asset. No secret, source artifact, or private record is included in the public package.

The separate read-only browser smoke script checks one ordinary session against the real OpenFreeMap provider, including global and French address views, street zoom and mobile screenshots, settled vector features, no unexpected outbound origin or request metadata, and the exact two source-backed civic addresses. The staging/publishing pipeline performs a production-preview check; after publishing it verifies the live site in a clean browser. Synthetic fixture tests are distinct from actual provider checks. The OpenStreetMap-derived tile service remains external and mutable; there is no global offline street-map claim.

## Scope

The integrated candidate adds the map failure/readiness and viewport fixes, regulatory-source catalogue expansion (#280), Regulatory Exposure workbench (#283), and publisher/archive receipt calendar (#275). It adds no canonical claims, no independently admitted shipment lines and no product-specific regulatory determination. Historical archive line admission, source reuse, additional materials and physical-device/manual usability acceptance remain distinct gates. The master issue remains open.
