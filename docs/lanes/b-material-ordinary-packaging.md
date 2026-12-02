# B: Public ordinary packaging examples, separate from product evidence

Five source-documented generic forms of ordinary solid packaging from Defra's [Recyclability assessment methodology: assessing materials](https://www.gov.uk/government/publications/recycling-assessment-methodology-materials-and-outputs/recycling-assessment-methodology-assessing-materials). The examples are not observations about a specific item, product, company, manufacturing process or market. **No Stago REF, family, product/material edge or assessment is admitted.**

| Material | Generic published packaging example | Exact document locator |
|---|---|---|
| Corrugated cardboard | Shipping packaging | Paper and board → Classification |
| Polyethylene terephthalate (PET) | Packaging bottles | Plastic (rigids) → Reprocessing, named bottle category only |
| Glass | Bottles and jars | Glass → Classification |
| Aluminium | Food tins | Aluminium → Classification |
| Steel | Food tins | Steel → Classification |

“Food tins” is deliberately shared by two rows. An item name is not evidence of the material of a given container. PET names a material category, not a grade, formula, mixture or chemical/identifier crosswalk. The publication's visible update, **2025-09-04**, is the document date only, not a legal effective date, item manufacturing date or capture date. The guide concerns assessment, but **no assessment outcome, threshold, rule, method, transport/market instruction or product-specific consequence is extracted**. The packaging shapes are source examples, not market permissions or safety determinations.

## Provenance, reuse and held checks

Attribution: Department for Environment, Food & Rural Affairs, *Recyclability assessment methodology: assessing materials*, visible update 4 September 2025. Adapted factual examples only, with precise official section anchors. The exact publication independently contains an [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/) licence statement, with exceptions where stated. The National Archives terms are officially indexed; the first direct terminology/licence-page request returned HTTP 403 and was not retried. No raw licence or publication bytes, images, marks or third-party material are redistributed. No endorsement is implied.

- Two ordinary publisher requests on 2026-12-02 UTC returned HTTP 200 HTML. The **199,129** original bytes were identical in both captures, SHA-256 `ba91d8d3cbfe284e27d2a917a3c8c3fbd0ff33e14c358cc049c5eb5ee1c0c5b3`. The official release remains mutable; replay uses only the two retained bodies.
- The UK scout selected five eligible generic examples and all five have local typed witnesses; zero selected UK examples were held, zero product-specific associations verified, zero assessments.
- The legacy Vietnam hardware-index observations are separate and do not supply a class, identity or product join in this lane. No original SDS/IFU, supplier material, manufacturing detail, procedural instructions or acquisition data was consulted or projected.

## Replay

The JSON is a supporting public-example reference only, not canonical evidence or a rule source. A future workspace can distinguish documented generic examples, unknown exact associations, and explicit not-assessed scenarios without promoting them. Original captures stay outside the repository.

```sh
lane=lanes/b-material-ordinary-packaging
python -B "$lane/replay.py" "$PACKAGING_ORIGINALS"
PACKAGING_ORIGINALS="$PACKAGING_ORIGINALS" python -B -m unittest discover -s "$lane" -v
```

No app, release, workflow, source access policy, staging or Pages change.
