# Regulatory investigation queue and exact REF readiness handoff

Base: b5404ad0d4658d4e09f227fa95e9d549d60de44f. Scope: existing public regulatory source metadata and existing indexed accessory observations only. No new source acquisition, rights decision, canonical findings, material-to-rule assessment or network traffic.

The executive family/jurisdiction/coverage/P0 filter now yields an auditable JSON queue with the same visible source rows in the same order, fixed catalogue version and date, immutable receipt URL, source scope/rights/gaps, and explicit not-assessed status. Invalid filter tokens fail closed; no analyst free text, product inputs or implied obligations. Empty cohorts cannot download. The material panel routes exact REF to the existing filtered Products readiness register, leaving component selection to the analyst (no inferred association). Matrix and KPI scope are explained separately; P0 checkbox dimensions constrained.

Verification: added model tests for exact row reconciliation, unknown filters, empty cohort and receipt pin; responsive browser tests cover filtered JSON, zero-match disabled state, exact REF drill-through and no selection/export before component selection. Hosted Quality and independent review required. No change to canonical dataset or Pages pins.
