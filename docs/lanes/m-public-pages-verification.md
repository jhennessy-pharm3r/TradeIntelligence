# M: Verify the public Pages deployment

Use `scripts/verify-demo.mjs` **after** the reviewed demo has been published. This is the inspected #9 verifier (exact source `67411b0ef7c343a8e2e1a55f5c5433d1b0165bf1`) brought into this branch with extra tests. The existing `scripts/verify_pages_stage.py` checks and copies a local staged directory **before** deployment. Neither a local staging pass nor a successful Pages job proves which files a visitor receives.

## Verify exact public bytes

1. Record the Pages run URL and the intended immutable stage commit, source commit, and exact demo release from the approved staging record. Recompute the manifest hash from that committed file, not from the live endpoint:

   ```sh
   git show <reviewed-stage-commit>:build-manifest.json | sha256sum
   ```

   Fetch only the exact reviewed commit into your Git checkout if it is not already available. Do not copy the live site's self-reported metadata into your expected pins.

2. Pass the three reviewed values to this read-only Node 24 command. It checks the exact [project Pages URL](https://jhennessy-pharm3r.github.io/TradeIntelligence/), with redirects disabled and no requests to other sites:

   ```sh
   node scripts/verify-demo.mjs \
     --source-commit <reviewed-source-commit> \
     --release <exact-demo-release-id> \
     --manifest-sha256 <reviewed-manifest-sha256>
   ```

   If an authorized system proxy is required, Node 24 supports `NODE_USE_ENV_PROXY=1`. Keep HTTPS verification enabled. Success exits zero and emits one JSON receipt: check time, source commit, release ID, deployment metadata and manifest hashes, and sizes and hashes of all **four** app assets (index, JS, CSS, release JSON). The site root must exactly serve that index, which must reference the pinned relative bundle assets; the release JSON must name the same release. `publishing-source-confirmed` is the only allowed optional request marker value, not proof of publication by itself.

3. On 404, redirect, old markers, missing/modified assets, unexpected type or invalid metadata, the script exits one with no success receipt. Keep the expected release unverified. Compare the actual deployment job and reviewed pins; rerun after the approved deployment is reachable. Do not adjust permissions or redeploy with this script. This is a four-asset positive check, not a crawl or a guarantee that unrelated files do not exist.

### Independently checked examples

| Snapshot | Stage | Source | Release | Manifest SHA-256 | Public check at 2026-12-01T21:46:26Z |
|---|---|---|---|---|---|
| First bounded demo | `51cace6c3f8f98bd8f058d3f4aab14f54e81753c` | `3ce989da9dd456fad9166d8b9d5f89568ed6b38f` | `integrated-2026-12-01-142fb2ff0651` | `37035168457739ec9336c7a05d562fcba788d62d611b357a6e950428a36d6c85` | Accepted. All four files and root matched. Observed marker hash `33b64617ca7949d88d181ad0e7005f7b5900352bf5804bd7637a9db7815d9f31`. |
| Queued cumulative demo | `7aa9e80c65f8ef61be4db489a305196f5f43501b` | `cfa643160c424330b6191f1c6f7c38d913765080` | `integrated-2026-12-01-0d645a07546f` | `17e5dc96ece8e913223495c3cd8e350fc14583fa971295b9121950cef44cd619` | Rejected at the stale marker, as expected; exit 1. |

The first stage lists the independent expected identity. The subsequently served marker includes the allowed request field. These are timestamped observations, not an ongoing live claim or an authorization to publish.

## Browser smoke after byte verification

Open the **same public project URL** in a fresh desktop browser and at a small phone width (320–390 CSS px). Use the reviewed artifact's scope to select checks; don't demand newer features of an older intended release. Record pass/fail/not present for each path, observed release ID and URL, browser/viewport, check time, and screenshots or observed errors. Use internal links; opening original source sites is not required.

| Path | Check |
|---|---|
| Executive brief `#/overview` | No load/validation error, observed release ID matches the receipt. Overview → evidence shows findings for the same search/country. If the source register is present, also verify its deduplicated sources. A no-match search is not evidence of absence. |
| Products `#/products?q=00801` | One exact catalogue finding opens locally and shows citation/role limitations. In versions with the catalogue reader, check page/edition facts in the app. Reload the record link; browser Back returns to the filtered list. |
| Organization / Trading Partners | Open Organization and check separately documented group or site evidence. On versions with the external-only taxonomy, a Stago group role must not be counted as an external partner. Do not mix old demo taxonomy with newer requirements. |
| Trade `#/trade` | Open one recorded FDA refusal and its source locator; no physical shipment/rate implication. Check the archive coverage and missing periods remain visible. When present, open the historical USITC reference separately and verify its Back link retains Trade filters; do not use a tariff code as a company/shipments match. |
| Regulatory exposure `#/regulation` | When the optional scenario is present, check that required facts start unset and unknown inputs do not yield company-specific compliance findings. On earlier scopes, check that unassessed topics are labeled and no assessment is fabricated. |
| Evidence library `#/evidence?q=00801` | Open a source-backed record by keyboard; verify focus, Back and filters, visible source/access limits, and no horizontal overflow at mobile width. |

The byte receipt and smoke checklist cover the deployed **bounded public demo**. They do not measure source completeness, approve a client-facing release, or replace approval and browser verification on later versions.

## Local checks

```sh
node --test tests/verify-demo.test.mjs
```

A controlled server may serve the expected files with `--allow-local --url http://127.0.0.1:<port>/TradeIntelligence/`. That result is clearly marked `local-fixture`. Tests check paths, redirects, MIME, fingerprints, asset size caps, root and release coherence, stale pins and CLI success/failure.
