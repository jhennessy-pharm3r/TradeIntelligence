# M: Verify a served public-demo deployment

**Status:** verifier implemented for review; public endpoint not yet verified. At the December 1, 2026 check, the exact staged files verified through a loopback fixture and the live endpoint failed with HTTP 404 on deployment metadata. This lane does not publish, merge, change repository settings or certify client release.

## Obtain independent pins

Use the **reviewed staging commit**, not live Pages metadata or a moving branch, as the comparison point. For staged commit `51cace6c3f8f98bd8f058d3f4aab14f54e81753c`, independently document:

| Pin | Expected value |
|---|---|
| Channel | `public-demo` |
| Application source commit | `3ce989da9dd456fad9166d8b9d5f89568ed6b38f` |
| Demo build ID | `integrated-2026-12-01-142fb2ff0651` |
| Manifest SHA-256 | `37035168457739ec9336c7a05d562fcba788d62d611b357a6e950428a36d6c85` |

The manifest pin can be independently confirmed with `git show <reviewed-pages-stage-commit>:build-manifest.json | sha256sum` from a checkout that knows that commit. Record the full staging commit from GitHub. Obtain the source commit and release ID from the staging review; do not use the live site's self-reported values as inputs.

## Verify the live endpoint

After the owner has configured Pages and GitHub reports deployment, run with Node 24:

```sh
node scripts/verify-demo.mjs \
  --source-commit 3ce989da9dd456fad9166d8b9d5f89568ed6b38f \
  --release integrated-2026-12-01-142fb2ff0651 \
  --manifest-sha256 37035168457739ec9336c7a05d562fcba788d62d611b357a6e950428a36d6c85
```

The optional deployment request marker is accepted only with the reviewed value `publishing-source-confirmed`. That marker is not proof of publication. Other additions to the metadata schema are rejected. Success prints one JSON receipt with observed URL, timestamp, scoped channel, source commit, release ID, manifest/metadata hashes, and the four asset digests and byte lengths. The check requires status 200, acceptable MIME, no redirects, exact source/release/manifest pin agreement, four allowlisted asset paths, correct file hashes and byte lengths, a matching site root, and HTML and release-JSON coherence. If your runtime needs a configured proxy, Node 24 supports `NODE_USE_ENV_PROXY=1`; do not disable certificate verification.

Any mismatch, 404, HTTP redirect, missing file or incomplete response exits nonzero. A Pages workflow success alone is not deployment verification. A successful live receipt verifies only the bounded public-demo artifact. It does not verify your browser sessions, absent server files, underlying claims, production completeness or authorization to publish a client release. Keep the GitHub Pages run link and a fresh desktop/mobile click-through result with the receipt.

## Next if the endpoint fails

For 404, verify the owner-selected deployment source (Deploy from a branch; `gh-pages`; `/(root)`) and confirm the latest Pages build corresponds to the reviewed staging commit. Do not alter settings or publish from this script. For old or inconsistent hashes, compare observed build metadata with the pinned staged artifact and GitHub Pages run before retesting; do not accept stale cached content as a successful activation. Keep the rollout status unverified until a live receipt succeeds.

## Local rehearsal

```sh
node --test tests/verify-demo.test.mjs
```

A controlled local server may serve the exact staged public files at a matching path. Use the same pins, adding `--allow-local --url http://127.0.0.1:<port>/TradeIntelligence/`. The receipt then explicitly says `local-fixture`, not `public-demo`. Tests cover exact success, missing pins, wrong channel/commit/ID or deployment request metadata, path traversal prevention, HTTP 404 and redirects, altered manifest, corrupt assets, wrong MIME, mismatched site root, release mismatch and mismatched HTML references.
