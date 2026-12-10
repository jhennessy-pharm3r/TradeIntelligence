# STA Compact Max and STA R Max: configuration identity across registers

The European Commission's December 9, 2026 EUDAMED extract contains 19 distinct primary device identifiers in two basic-identifier groups under Diagnostica Stago manufacturer SRN `FR-MF-000017089`: five for STA Compact Max (Compact Max 2 and 3), and 14 for STA R Max (R Max, R Max 2, R Max 3). The same EU trade name or basic identifier does not distinguish each option; keep the exact primary ID and reference.

Original AccessGUDID lookups of all 19 exact primary DIs returned six exact matches for both primary DI and EU reference/U.S. model: 58989, 58990, 59010, 59013, 59026 and 59027. Each is already an admitted U.S. label in the canonical app. The EU register's trade-name field calls 58989 and 58990 Compact Max 2 and 59010 and 59013 R Max 2, while their U.S. brand fields do not include the 2 suffix. As filed in the U.S., 58989, 59010 and 59027 say “with cap piercing option”; 58990, 59013 and 59026 do not say that in the brand field. Do not infer absence of that capability from a name. Preserve the two publishers’ roles and text as recorded.

The other 13 original U.S. responses returned 404 for these exact identifiers on December 10. This is not a conclusion about U.S. authorization, current distribution, technical compatibility, purchases or shipments. The browser includes only narrow administrative facts and source locators, not original records, hashes or audit responses. No new canonical findings or exports.

Replay with `python lanes/d-i-eudamed-sta-instruments-20261210/replay.py <pinned-EUDAMED.csv.gz> <directory-of-19-original-AccessGUDID-json-and-header-pairs>`.
