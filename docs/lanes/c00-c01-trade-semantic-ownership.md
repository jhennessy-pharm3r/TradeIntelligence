# C00/C01 — Trade data ownership and metric reconciliation

The [Trade semantic owner registry](../audits/trade-semantic-owner-registry.json) extends the [C00 static inventory](c00-c01-shared-metrics-inventory.md). It adds reviewable domain ownership, primary view, concrete runtime consumers, row/observation grain, date and filter semantics, null policy, and SHA-256 pins for a bounded Trade-facing tranche. Static imports prove code reachability; the selected secondary consumers and route ownership are semantic assignments, not a claim that every route renders a module's data. The canonical release is a shared physical artifact; the registry owns one **Trade-purpose** projection over its existing Trade claims, not ownership of other claim topics.

| Scope | Owning surface | Noninterchangeable measures |
|---|---|---|
| Selected Stago FDA-history aggregate | Trade historical workspace | 4,094 groups, 10 manufacturer FEIs, 13,239 archive-scoped line occurrences by weight; not unique shipments or dated ownership |
| FDA receipt inventory | Trade source coverage | Current 131 publisher months, 128 upstream whole-ZIP-receipt months, prior pinned 130 listed months; July 2021, March 2025 and November 2026 remain unknown |
| Canonical and original/refusal report cohorts | Canonical Trade register and two Trade source readers | 2 canonical claims, 4 bounded original refusal replay groups, 120 separately scoped Germany report windows. None is a substitute for complete national refusal coverage |
| Global FDA market and separate NDC registry | Market and Registry | 82,875 market groups / 291,602 weighted archive lines; 30,433 selected NDC products. No cross-join or Stago historical count |
| Tariff and historical USITC | Tariffs and Historical Tariff Reference | 149 dated catalogue entries and 470 edition/code observations, not payable duty or product classification |
| US FT900, Eurostat, Statistics Canada CIMT | Distinct Trade national readers | 21 as-issued Census releases, 10 EU observations, 96 Canadian monthly slots (95 non-null). The unobserved November 2024 France-origin HS 901811 slot and its annual value stay null; do not aggregate these country or series contexts together |

## Verification

From the repository, with existing Node dependencies installed:

```sh
node scripts/validate-trade-semantic-registry.mjs
node --test tests/trade-semantic-registry.test.mjs
# Optional: point to the dist of an already-built exact runtime; neither command makes network requests.
node scripts/validate-trade-semantic-registry.mjs --generated-dir /path/to/dist
TRADE_REGISTRY_BUILT_DIR=/path/to/dist node --test tests/trade-semantic-registry.test.mjs
```

The static command checks **17 tracked inputs / 15 metric receipts**, plus path/producer/consumer bindings for five generated inputs. Without a local build those five content digests and three totals are explicitly pending, not accepted or zero. The full offline replay against the existing local combined build `10c1c832752c009295cae682ba253b6c9ae7a2e6` checks **22 projection digests, 12 semantic datasets and 18 metric receipts**. That replay verifies generated data files against their registry and deployment-manifest hashes, then checks the market index's shard digest, period, weighted source totals and exact group keys. It is not a new deployment or external source replay.

Review required when changing a projection or adding a dataset: verify the governing source/edition/receipt, check route and direct consumer ownership, regenerate the local build if needed, rerun the appropriate validation mode, and update both the hash and affected metric receipt with review evidence. A projection hash authenticates its bytes against a reviewed pin, not the publisher, original raw bytes, or row truth. No app route, data, workflows, or release request changed.

**Out of scope:** complete full-repo semantic lineage, row-level source inventory, source rights and replay decisions, underlying raw FDA registration/entry/filer linkage, physical shipments, source/report-vintage dedup beyond tested scoped keys, facility or organization and Atlas cartography ownership, product/material and corporate cohorts, regulatory rule sources, comprehensive evidence and citation governance. No cross-source fact is promoted or deleted. This is groundwork for incremental canonical and reader consolidation, not completion of C00/C01.
