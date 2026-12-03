# C04 — exact ordinal 25 ST art instrument label review

One previously unapproved exact ordinary-equipment candidate in the frozen 162-pair discovery comparator. This is a source-only check and hold disposition, not an admitted label, a cohort-wide classification, or a release. This receipt does not revise the separately corroborated ordinal 35.

| Source | Verified result |
| --- | --- |
| Frozen ImportDemo comparator | Ordinal 25 carries primary DI `03607450582307` and public key `9f0d0195-cd64-41d6-b391-425a3da26565`. Both identifiers are unique in the 162-pair comparator, distinct from the 17 historical reader pairs and from the separately reviewed ordinal 35. |
| [NLM by exact DI](https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=03607450582307) and [by exact key](https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key=9f0d0195-cd64-41d6-b391-425a3da26565) | Both exact requests returned 2,705 identical bytes. The filing states ST art®, model `58230`, labeler `DIAGNOSTICA STAGO`, publication 2016-09-15, public version 3 dated 2018-07-06. The model does not fill the explicitly null catalogue field; the filed description is also explicitly null. |
| [Exact public NLM record](https://accessgudid.nlm.nih.gov/devices/03607450582307) | Exact DI record heading and the linked FDA product-code table match the structured API association: GKP, an instrument class. This is a second publisher surface of the same data, not an independent device filing. |
| [FDA GKP classification](https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPCD/classification.cfm?ID=GKP) | Independently confirms the generic code's title and class. This is a generic code-level record. It does not supply this DI or identify the exact 58230 model. |
| Disposition | Exact label verified; held for independently evidenced ordinary-equipment scope. No separate original containing an explicit instrument descriptor tied to this DI or uniquely matching model was established. No expectation of completeness, negative conclusion about what the device is, or unsupported cross-source join. |

[Machine receipt](../../lanes/d-i-accessgudid-ordinal25/receipt.json) pins the four HTTP 200 source captures, exact content hashes, URLs and retrieval datetime. Only attributed public administrative fields are retained; raw records, proprietary taxonomy, technical content, personnel fields, broader listing rows and confidential data are not reproduced. Source notes: [NLM AccessGUDID terms](https://accessgudid.nlm.nih.gov/terms), [FDA website policies](https://www.fda.gov/about-fda/about-website/website-policies). Neither publisher endorses this project. The generic classification is evidence context, not a legal, authorization, supply, site, commercial status, trade or product-equivalence conclusion.

## Reproduce the bounded result offline

Place the four original responses named as pinned in the receipt in a private directory, and use a read-only local copy of the frozen ImportDemo Git object. No network is used by replay. A live publisher response with changed bytes requires separate review before replacing the historical pin.

```sh
lane=lanes/d-i-accessgudid-ordinal25
python -B "$lane/replay.py" --originals "$PRIVATE_ORIGINALS" \
  --upstream-checkout "$IMPORTDEMO_READ_ONLY"
python -B -m unittest discover -s "$lane" -v
```

The optional original-byte test accepts `STAGO_ORDINAL25_ORIGINALS` pointing to that directory with the same pinned comparator saved as `legacy.json`. Synthetic tests reject another DI with the same caption, duplicate codes, metadata drift and an inferred catalogue value. No app or release entry was added.
