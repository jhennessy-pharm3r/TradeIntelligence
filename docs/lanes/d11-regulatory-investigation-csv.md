# Regulatory investigation spreadsheet handoff — 2026-12-03

Branch: dot/regulatory-investigation-csv-20261203; base 762dd7993dc8a74849909dea9ff41cf45915530d.

Adds CSV to the existing Regulatory Exposure source investigation list. Both exports derive from the same validated filter (source jurisdiction, family, coverage, P0). CSV uses the established evidence spreadsheet-cell guard, fixed column ordering, UTF-8 BOM, CRLF, null as blank, and semicolon-joined family labels/IDs. The row includes release/register version, filter context, row count, explicitly not-assessed applicability, source grain, original locator, immutable receipt URL, effective dates (unknown stays blank), reuse scope, gap, priority and next review. No source slices or canonical claims are added. Source priority describes research only, not legal exposure.

Added regression assertions in existing unit and 320/1440 browser suites: exact scope and receipt parity with JSON, invalid/empty filters, formula-injection protection, disabled empty downloads. Hosted exact-head Quality and independent Codex review required; no deployment request changes. Next: inspect logs and review, correct actual defects, integrate on green combined tree, and stage only with the existing release process.
