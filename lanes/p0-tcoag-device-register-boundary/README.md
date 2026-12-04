# P0 — Tcoag ordinary instruments: U.S.–Canada crosswalk boundary

Scope: previously verified original-source receipts for **four** U.S. AccessGUDID primary-DI × public record-key pairs and **two** Canadian MDALL parent-licence × device-ID pairs where company **131868** is filed on the parent licence. Both regulator capture dates are December 2, 2026 UTC. The separate Irish CRO record **482053** is legal-identity context only: no receipt supplies a shared authority identifier across the three source roles. Their matching name strings do not prove that cross-register join or a parent/subsidiary relationship.

| Direction | Bounded result |
|---|---|
| U.S. → Canada or catalogue | Four U.S. pairs retain **explicit null** catalogue-number fields. Printed brand or version/model is not a catalogue REF. No exact Canadian product key or catalogue REF match is verified. |
| Canada → U.S. or catalogue | Two exact Canadian device records have source-local internal IDs. Their parent licence is an administrative grouping, not a DI, REF or exact commercial identity. No U.S. key or catalogue REF match is verified. |
| Name-only discovery | The two related Destiny-name leads remain **held**, each involving a different U.S. pair and a different Canadian pair. The other six of eight candidate combinations have no tested name lead. None establishes instrument, model, variant, product, group, facility or trade identity. |

US device publication date and CA device addition, recorded removal and parent first issue dates are distinct source fields, not a current status or authorization statement. No product features, compositions, manufacturing details, contacts or originals are redistributed. The receipt is a **bounded reverse-link gap**, not a full Tcoag portfolio or a replay/counting claim for all outstanding catalogue candidates. Do not fill the gaps without new, independent evidence of the typed crosswalk.

## Rights, attribution and replay

Attribution: [U.S. NLM AccessGUDID / FDA GUDID](https://accessgudid.nlm.nih.gov/terms), [Health Canada — Medical Devices Active Licence Listing](https://open.canada.ca/data/en/dataset/c801a084-210b-4cd2-8513-26a00b66eb6f) (contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada)), and the [Irish Companies Registration Office](../../docs/lanes/b-i-ie-tcoag-cro-history.md) for separate open-data company identification. The exact upstream replay and rights for each component remain in [Tcoag equipment](../../docs/lanes/d-i-accessgudid-tcoag-equipment.md), [U.S. Destiny MAX record](../d-i-accessgudid-destiny/receipt.json), [MDALL](../../docs/lanes/d-j-ca-mdall-other-equipment.md), and [CRO](../../docs/lanes/b-i-ie-tcoag-cro-history.md). Not endorsed by any source publisher. This audit reads only those pinned, reviewed receipts; no new downloads, app, canonical data, or exports.

    lane=lanes/p0-tcoag-device-register-boundary
    python -B "$lane/replay.py" | cmp - "$lane/receipt.json"
    python -B -m unittest discover -s "$lane" -v
