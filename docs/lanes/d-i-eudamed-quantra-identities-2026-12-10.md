# Quantra analyzer, viewer and accessories in EUDAMED

The European Commission's December 9, 2026 extract contains five HemoSonics LLC rows under manufacturer SRN `US-MF-000034476` and basic identifier `08500037610001CX`. All five primary identifiers are distinct. The only analyzer in this grouping is HS-001. The other rows identify a cleaning cartridge, desktop viewer, accessory kit and printer kit, not four more analyzers. The group is registry reporting, not tested compatibility.

The NLM AccessGUDID original for `10850003761043` matches the EUDAMED KT-0012 cleaning cartridge by exact primary DI and model. The U.S. record distinguishes the unit-of-use identifier; it is not the primary DI and is not used in this match. Four other exact EU identifiers returned the documented 404 no-record response from the U.S. API on December 10; that is not a market or authorization determination. Separately checked U.S. QPlus analyzer HS-002 and viewer KT-0039 are different primary identifiers and models from EU HS-001 and KT-0016. Each original U.S. comparator matches the existing pinned AccessGUDID source.

The Product 360 comparison shows selected public administrative identifiers and exact named source rows, but does not publish original files, technical content, contact information, or the whole registry. It does not change canonical findings, downloads, jurisdiction counts or classifications.

Reproduce with `python lanes/d-i-eudamed-quantra-20261210/replay.py <pinned-EUDAMED.csv.gz> <directory-with-seven-original-US-json-and-header-pairs>`. Each U.S. file pair comes from the ordinary AccessGUDID API exact DI lookup.
