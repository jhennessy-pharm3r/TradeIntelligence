# D1 — Owner-approved integrated client design and first evidence-network increment

Owner accepted the six-workspace global mockup and specifically requested simple explanations, detailed underlying records, drill-through and explanation of relevant connections. See [client design baseline](../../STAGO_CLIENT_DESIGN.md). This is an incremental application change, not a rewrite.

D1 adds a read-only Product 360 category network to Overview and unfiltered Products; category node totals, edges and selected record connections derive from the existing admitted graph. Client can select a record type, search/paginate its records, select a record, inspect the documented meaning/limit of each link, select the related record and open existing source readers or matching Product 360 dossiers. Existing source-country scope and overview query are respected. No data is admitted and no maps/providers or public payload scope changed. Historical reagent material evidence remains available via Regulatory exposure and is not silently merged into the existing Product 360 graph.

Separate branch from reviewed DSRV #455 integration. Product360.tsx intentionally untouched while #458 is active. D1 model/browser regression tests added; connector-runtime fixture check only, native CI, independent review, visual QA, merge and verified deployment pending. Keep the master issue updated and reconcile this lane with current NEXT_PHASE_STATUS.md before subsequent work.

Next: validate exact PR head and stage/serve through existing gates; then implement D2–D6 in [STAGO_CLIENT_DESIGN.md](../../STAGO_CLIENT_DESIGN.md), while maintaining P0 data coverage and existing release queue. The full approved mockup is not yet implemented.
