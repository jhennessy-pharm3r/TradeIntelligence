# A/I: Executive cohort answers and drilldowns

The six executive cards answer the question with a reproducible evidence cohort instead of excerpts from an arbitrary first record. They keep their existing filtered destination links and the existing canonical counters/exports.

| Card | Evidence grain used |
| --- | --- |
| Organization | Distinct exact establishment IDs with a reviewed FDA filed address matching the same Organization search/jurisdiction. This is a supplementary cohort, not a legal-entity or operating-site count. When there are no exact IDs but matching canonical findings, show those separately as findings. |
| Products & materials | Deduplicated exact catalogue REF strings across matching source editions, not unique devices or evidence of sale, authorization or formulation. Other matching records are counted as their published evidence grain, not silently promoted to the catalogue. |
| Global trade | Published FDA refusal lines only. Archive receipt counts, national market figures, shipment volumes, routes and rates are not included. |
| Trading partners | Admitted evidence explicitly typed as a verified external role. Role observations alone, subsidiaries, and an empty evidence view do not establish trading partner status or absence. |
| Regulatory exposure | Published regulatory evidence remains distinct from separate hypothetical references and may not speak to legal applicability to a company or transaction. |
| Evidence library | Distinct contributing public sources, counted after the same filter set; no supplementary-source double-counting. |

Validation: pure cohort tests on the immutable release and production-browser desktop/320px tests exercise keyboard navigation to the exact FDA row, browser Back, a scoped non-match and no extra requests. Reorder tests ensure the answers do not depend on claim order. Existing six-question regressions continue to test every drilldown. This is not the human 60-second acceptance run or a deployment receipt.
