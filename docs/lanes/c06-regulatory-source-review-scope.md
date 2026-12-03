# C06/F/I — jurisdiction-scoped source reviews and register export parity

Base 05b66f45da51859bcba28fedc151f962f0f0564d; independent of #310 historical investigation and #312 consolidated metrics. No new data, original-source rights decisions, legal findings or external requests.

- Source updates uses the selected source jurisdiction, omits undated rows, orders by descending project review date and stable source ID, shows up to six. It does not represent regulatory effective dates or legal-change events. Other overview filter dimensions do not apply to this list and this is stated.
- Source register exports retain the existing selected source IDs, metadata, dataset version and unknown nulls. Both formats add the already-reviewed immutable receipt_url field; CSV uses the same Unicode-aware formula escaping as evidence and investigation exports. No free-text analyst filter or extra record field exported. Unknown receipt paths fail closed.
- New unit tests and 320/1440 offline browser checks verify scoping, date ties, matching selected export IDs/receipt links, Unicode formula defense and no outbound requests.
- Acceptance: exact push/PR Quality, artifact inspection and genuine independent review/explicit owner authorization, then integrated main and normal release-first verification. No live change from this branch alone.
