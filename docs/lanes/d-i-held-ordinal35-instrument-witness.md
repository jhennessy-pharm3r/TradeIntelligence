# C04 / D/I — exact FDA instrument witness for discovery ordinal 35

**Source-only; no new admission.** This revisits only the earlier [ordinary-equipment scope hold](d-ordinary-equipment-cohort.md) at exact frozen ordinal 35. The other holds and the 17 already approved label pairs remain unchanged. Nothing in the application, canonical release, export, stage or deployment changed.

| Evidence | Result |
|---|---|
| Frozen ImportDemo comparator, 162 exact pairs | Ordinal 35 has DI `03607450589788` and public key `791154e7-f8f0-4a55-b811-bdbdeb55dc75`. Each identifier is unique in the snapshot and neither overlaps the existing approved pairs. |
| NLM exact DI and key selectors | Both freshly captured responses were 2,768 bytes and byte-identical to each other and to the prior accepted byte fingerprint for this held record. They report the filed model `58978`, catalogue number explicitly null, publication date 2016-09-15 and public version 4 dated 2022-09-16. The filed description is empty. The absence of a catalogue value is not resolved from the model. |
| FDA-hosted manufacturer device table | Exact `UDI-Device Identifier` field matches the same DI. The field labelled Device Model Number contains an instrument descriptor, not the AccessGUDID model ID. The separate FDA-reported Device Catalogue Number is `58978`. These are different source fields, not grounds to fill the NLM catalogue null or infer a REF. |
| FDA document locator and replay | MDR report key `6785114`, Device Sequence Number `19321672` in the two direct, byte-identical 42,946-byte HTML responses captured on December 3. Retain this exact response and locator; an older searchable rendering displayed a different sequence. This is not a finding about report evolution. |
| Scope result | The specific FDA-reported instrument descriptor is corroborated for the identical DI. Candidate remains source-only pending independent admission review; no assertion about authorization, product classification of other labels, regulatory outcome, causality, ownership, physical site, availability, or movement. |

The [source receipt](../../lanes/d-i-accessgudid-ordinal35/receipt.json) pins all four exact ordinary public responses. It uses the documented [AccessGUDID lookup API](https://accessgudid.nlm.nih.gov/resources/developers/v3/device_lookup_api) and the [FDA-hosted device metadata](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfmaude/detail.cfm?mdrfoi__id=6785114&pc=JPA). Source-level inspection is deliberately limited to exact device identity and administrative fields. The FDA page contains manufacturer-submitted information; hosting is not regulator verification of a submitted statement. This does not analyze the reported event. No report narratives, patient or contact fields, full UDI, source documents, GMDN terms/codes, D&B, technical detail, reagents, or materials are retained in the repository or used as a classifier. Only permitted factual metadata are retained. This audit uses publicly available National Library of Medicine (NLM), NIH/HHS data; NLM is not responsible for the project and does not endorse it. See [NLM terms](https://accessgudid.nlm.nih.gov/terms) and [FDA website policies](https://www.fda.gov/about-fda/about-website/website-policies).

## Offline replay

From this exact checkout, provide four private files named as pinned in the receipt. No HTTP access is initiated by the verifier. A changed publisher response fails the pinned replay and requires separate review, not substitution.

```sh
lane=lanes/d-i-accessgudid-ordinal35
PYTHONDONTWRITEBYTECODE=1 python "$lane/replay.py" \
  --originals "$PRIVATE_ORIGINALS" --upstream-checkout "$IMPORTDEMO_READ_ONLY"
PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s "$lane" -v
```

The optional real-source unit case accepts `STAGO_ORDINAL35_ORIGINALS` pointing to those four private files plus a local `legacy.json` obtained from the exact pinned upstream Git commit. The synthetic controls include a same-brand wrong DI, missing explicit DI despite a UDI-like field, duplicated administrative fields, noninstrument descriptor, source disagreement, filled catalogue null and changed original bytes.
