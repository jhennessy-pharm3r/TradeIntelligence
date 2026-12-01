# Draft GitHub Pages manual fallback

The owner already selected branch publication, but direct deployment receipt requests continued returning HTTP 404. This is a proposed alternative, not a settings change or a published URL. It checks out the exact reviewed public-demo staging commit, verifies deployment metadata and every file against the pinned manifest, packages only the allowlisted static assets, and publishes only when manually dispatched from this repository’s default branch. It has no push, PR, or schedule deployment trigger and does not create a remote site by itself. No feature branch, secret, private data, or implementation fixture is packaged.

## Owner decision and operation
1. If branch publication still fails, review this workflow and choose whether to use it instead. Only after review and owner approval, integrate the workflow on the default branch and set **Settings → Pages → Source → GitHub Actions**. Do not change repository security settings, environment protections, or DNS to run this alternative.
2. From Actions, manually run **Publish reviewed public demo** on `main`. Job history contains the packaging and deployment decisions. The workflow does not auto-enable Pages.
3. A successful deploy job is not the end-to-end check. Independently verify the live exact release and manifest hashes and exercise the real Products, Trade and Regulation links before announcing a URL. The verifier in M draft #9 provides a separate public endpoint check.

Pins: staging `e2ce231c308c64c39e542b80e3ac415fe1cc685a`; source `3ce989da9dd456fad9166d8b9d5f89568ed6b38f`; public demo `integrated-2026-12-01-142fb2ff0651`; manifest SHA-256 `37035168457739ec9336c7a05d562fcba788d62d611b357a6e950428a36d6c85`. This first fallback is intentionally pinned, with no operator-provided arbitrary branch input. A later pilot must update the reviewed stage/source/release/hash pins together.
