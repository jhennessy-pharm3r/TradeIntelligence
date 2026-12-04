# C04 — Ordinary FDA filing observations and existing directory rows

**Source-only original archive proof; no new products.** The [FDA selected U.S. equipment receipt](fda-exact-listing-cohort.md) and the [FR/DE ordinary cohort receipt](d-ordinary-equipment-cohort.md) already establish 23 reviewed FDA listing relationships. Separately, the [FDA archive parity audit](d05-fda-original-tuple-parity.md) reconciles the broader 386 directory keys. This supplement supplies exact source-record locators for the approved ordinary observations in both surfaces, without re-admitting or interpreting other listings, and without resolving either of the two broader label holds.

| Exact FDA establishment identifier | Reviewed listing relationships | Reviewed proprietary-name occurrences | Distinct matching existing directory tuple IDs |
| --- | ---: | ---: | ---: |
| 2245451 | 12 | 23 | 23 |
| 3001573851 | 7 | 7 | 7 |
| 3003943960 | 4 | 4 | 4 |
| **Selected total** | **23** | **34** | **34** |

**34/34** reviewed name occurrences have an exact existing tuple and prior exact archive parity; zero ambiguous or held among these 34. Each matched tuple has one selected ordinary listing relationship, consistent with its prior archive occurrence count. A listing relationship can have multiple approved name rows. The other **352** existing directory tuple rows are outside this audit, not absent, rejected or newly assessed. No new canonical or runtime row, physical unit, operating site, distinct commercial model, UDI, REF or manufacturer equivalence is claimed.

## Exact fields and reproducibility

Starting with the two approved ordinary populations, verify the four pinned FDA archive ZIP identities and member/CRC evidence. Read only the source fields needed at approved registration, listing, code and proprietary-name locators. Match the existing directory tuple by exact **FEI + original literal + JPA code + reported premarket-application field** (null stays null). The source relationship keys and locators are directly verified, not inferred from directory labels. Only the original **numeric FILE key** can have the publisher's literal decimal suffix removed; it is never used to rewrite a name. A repeated title, same code, conflicting application, multiple directory keys, or an existing held parity status is not an identity. FDA listing and application fields do not establish any approval, actual manufacturing, validity interval, trade, or device compatibility.

The [machine receipt](../../lanes/c04-ordinary-listing-proof-bridge/receipt.json) contains only exact existing identifiers, safe locators, archive digests and counts: no product name or application strings, raw source rows, materials, technical fields or contact details. Attribution: [U.S. FDA download inventory and layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) and [FDA website policies](https://www.fda.gov/about-fda/about-website/website-policies). Original archives remain outside Git; replay against the previously reviewed November 30, 2026 packaging vintage. This is a fresh local replay of retained originals, not a new original acquisition or current coverage check. No upstream, runtime, exports, workflows, release pins, or deployment changes.

```sh
lane=lanes/c04-ordinary-listing-proof-bridge
python -B "$lane/replay.py" "$FDA_ORIGINALS_A"
python -B "$lane/replay.py" "$FDA_ORIGINALS_B"
FDA_ORDINARY_PINNED_ARCHIVES="$FDA_ORIGINALS_A:$FDA_ORIGINALS_B" python -B -m unittest discover -s "$lane" -v
```
