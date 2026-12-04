# C02 — Dutch filed organisation identity and exact LEI coverage

Source-only review, retrieved 2026-12-04 UTC. Four Dutch discovery rows in the frozen [eligibility ledger](../../lanes/b-c-h-organization-eligibility/ledger.json), not a Dutch corporate registry or facility census. The discovery labels are used only to choose literal selectors, not as proof of equivalence:

| Frozen row | Literal discovery label | Scoped result |
| --- | --- | --- |
| STAGO-014 | Synapse | No exact reusable legal-key witness admitted; one prior issuer directory observation remains separate. |
| STAGO-020 | Thrombinoscope B.V. | No exact reusable legal-key witness admitted. Prior [issuer acquisition wording and datelines](b-i-thrombinoscope-acquisition.md) remain context, not a dated legal-register or ownership result. |
| STAGO-021 | Synapse Research Institute | No exact reusable legal-key witness admitted. The alternate discovery label is not merged into STAGO-014. |
| STAGO-038 | Stago BNL B.V. | One independently obtained Dutch buyer-filed organisation identifier in a published notice. Not a verified trade-register join. |

**Denominator:** four discovery rows, one new buyer-filed organisation witness, zero verified primary-register joins and zero new canonical or runtime records. The other three rows are unverified within this bounded source check, not absent in the Dutch trade register. The frozen comparison was checked against the pinned ImportDemo original; no address from it was copied or used to look up an identity.

## STAGO-038: verified as filed, not a registry or operating determination

The Netherlands buyer **Leids Universitair Medisch Centrum (LUMC)** is separately identified as ORG-0001 in [TED 516330-2026, official XML](https://ted.europa.eu/en/notice/516330-2026/xml). ORG-0002 expressly identifies **Stago BNL B.V.** with organisation identifier **28057968** in **BT-501 / `efac:Company/cac:PartyLegalEntity/cbc:CompanyID`** and country code **NLD** in that party's notice record. The tenderer reference points to ORG-0002, not the buyer or the separately listed appeal-receiver touchpoint. The identifier element does not state an authority or scheme; its digits are recorded as filed and not upgraded to an authenticated KVK/name crosswalk. The buyer's identifier and all address, contact, person and technical content are omitted.

The XML gives issue date **2026-07-23+02:00**, and its publication extension gives **2026-07-27+02:00**, as supplied. The actual notice has type `veat` (see [TED eForms 1.13 code list](https://docs.ted.europa.eu/eforms/1.13/reference/code-lists/veat.html)): an ex ante transparency notice. The name and organisation ID support the identity as filed in this notice only, **not an awarded/completed contract**, direct Stago relationship, status of a registered office, actual operations, ownership, physical site, supply, delivery, shipment or FDA FEI. No notice product content is projected. This is not a Trading Partners observation. [TED field schema](https://docs.ted.europa.eu/eforms/latest/schema/all-in-one.html) explains the generic organisation identifier; [TED reuse rules](https://ted.europa.eu/en/legal-notice) generally permit both commercial and noncommercial reuse of published notices unless otherwise noted. No third-party images, personal information, attachments or full notice text are reproduced.

One ordinary exact request to the [CC BY 4.0 KVK Open Dataset Basic Business Data](https://developers.kvk.nl/nl/documentation/open-dataset-basis-bedrijfsgegevens-api) for the filed numeric value returned **HTTP 429** on 2026-12-04 UTC. No retry or alternate access path was used, no KVK record bytes were admitted, and no response interpretation beyond the observed HTTP status was made. Published HVDS documentation describes an exact eight-digit input, 1 request per minute per IP and omits some identity fields. A portal’s public availability is not proof of permission or a successful match. No paid KVK name/identity service was used.

## GLEIF coverage and replay

Four literal legal-name requests scoped to legal jurisdiction NL returned **zero hits** under the API's literal name filter and 2026-12-03T16:00:00Z Golden Copy vintage. The separate **ASML HOLDING N.V.** positive query returned one Dutch record with registration authority ID RA000463, establishing that the filter reaches Dutch records. It is a control only. These results are not a complete alias search, a count of Dutch entities, or evidence of no registered organisation or LEI. GLEIF data terms are [CC0](https://www.gleif.org/en/meta/lei-data-terms-of-use/). No previously captured GLEIF corporate fields were readmitted; no addresses or control company legal attributes are projected.

Two ordinary capture passes each returned one TED XML and five bounded GLEIF JSON responses: **12 HTTP 200 responses, six byte-identical pairs**, exclusive of the blocked KVK attempt. Originals are local only. The [machine receipt](../../lanes/c02-nl-stago-legal-cohort/receipt.json) pins exact SHA-256s, byte sizes, selectors, locators and date boundaries. Tests include wrong notice type, publication, name, registration identifier, scheme and role; changed LEI query outcomes need rereview.

```sh
lane=lanes/c02-nl-stago-legal-cohort
python -B "$lane/replay.py" "$CAPTURE_A"
python -B "$lane/replay.py" "$CAPTURE_B"
NL_STAGO_LEGAL_ORIGINALS="$CAPTURE_A:$CAPTURE_B" python -B -m unittest discover -s "$lane" -v
```

Both exact CLI replays and all five tests passed locally. Independent review and applicable release controls precede any app admission. Do not promote the three held leads or infer a verified registry join from a buyer statement.
