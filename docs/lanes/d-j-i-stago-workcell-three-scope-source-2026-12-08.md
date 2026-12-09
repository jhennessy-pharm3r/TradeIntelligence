# STA Workcell Max: separate California, France and Brazil source evidence

## California: design preapprovals for six component supports

[HCAI's official program and index](https://hcai.ca.gov/facilities/building-safety/preapproval-programs/opm/#opm-list-by-certification-number) list six records for STA Workcell Max in the 2022 code cycle. The six published covers name Diagnostica Stago, Inc. as manufacturer and EASE LLC as the applicant, July 29, 2024. The approvals concern component supports and attachments, not medical-device market authorization, equipment delivery, installation, an FDA decision, or whole-system certification. The applicant role does not establish an equipment supplier, distributor or trading partner.

| HCAI cover | Filed model description | Original PDF SHA-256 |
| --- | --- | --- |
| [OPM-0726](https://hcai.ca.gov/document/OPM-0726/#page=1) | Long Track | `f269d886a1d42cde69173c972ce5f2db81744b9d83beb70af2bb74891a56c02c` |
| [OPM-0727](https://hcai.ca.gov/document/OPM-0727/#page=1) | Short Track | `ad4e57a837a770115a28c159c5c2fea5a4b64e88989f3260305f96a7388f1e36` |
| [OPM-0728](https://hcai.ca.gov/document/OPM-0728/#page=1) | Transfer Module | `a994d5cda72ac91587b75de7ec1402854ce96dda9f96cb5b5ae70063e5b8e14b` |
| [OPM-0729](https://hcai.ca.gov/document/OPM-0729/#page=1) | Dispatcher | `f96a4bac4c7fd44e76b8bc332e0a9d018bff594c8bc6d6f6c725d7b2da60f5be` |
| [OPM-0730](https://hcai.ca.gov/document/OPM-0730/#page=1) | Output Module | `b82e9e9eae9520bc7469fe880531e65a5874ea6e7786833691a57905f1f0f0ad` |
| [OPM-0731](https://hcai.ca.gov/document/OPM-0731/#page=1) | Loading Module | `5d2fd0570ad740ae36d31ed7ee136c5ff5685548e989ec380e0e22d027be661f` |

The numbered ordering references in [Stago's global catalogue, printed p. 8 / PDF p. 10](https://www.stago.com/sites/default/files/2024-06/Stago-catalogue-2024-English-version.pdf#page=10) are **not** printed on the reviewed covers. The catalogue distinguishes standard and stand-alone Dispatcher variants and also lists a centrifuge; neither the variant nor an additional HCAI record follows. Keep the HCAI descriptions and catalogue ordering references separate. No exact REF-to-approval edge, present-day engineering suitability or project applicability is inferred.

## France: operator-described lab workflow, and separate accreditation evidence

The staff interview in [Spectra Diagnostic, December 2025–January 2026, printed pp. 6–7 on PDF p. 1](https://www.stago.fr/media/217/#page=1) is hosted by Stago and describes the Hauts du Chazal technical platform of Laboratoires de Proximité Associés in Besançon. The lab reports **one Workcell Max connected to two STA R Max analyzers**. The interview describes sthemO connection as future, not installed. Treat the configuration as lab-reported in industry-sponsored material; no serial, delivery, installation date, commercial terms, or current operation is verified by it.

The [independent Cofrac scope 8-3436 v12, PDF pp. 18–19](https://tools.cofrac.fr/annexes/pdet0/8-3436_pds.pdf#page=18) identifies the same technical site and prints **STAR MAX 3 STAGO** under several hemostasis methods with a June 25, 2025 method change. It does not name Workcell, count analyzers or identify the interview's exact analyzer SKU. Keep the site-level accreditation scope and the interview's configuration as two distinct observations.

## Brazil: do not use the catalogue string as the notification key

[Stago Brazil's December 2025 catalogue, printed p. 8 / PDF p. 10](https://www.stago-br.com/sites/stago_br/files/2025-12/CATALOGO%202024_rev5_Dezembro2025.pdf#page=10) continues to show the Workcell and renders the Anvisa line as **814576000331**. Do not correct the extra digit by assumption or treat the catalogue as current authorization. [Separate historical decision #584](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/584) pins AnvisaLegis **81457600031** as the exact company-requested cancellation published September 15, 2025 and retains original-regime uncertainty. No replacement identifier, current availability, recall or shipment follows.

## Capture receipt and rights boundary

Two ordinary direct captures of each PDF matched byte-for-byte on December 8, 2026 UTC: six HCAI covers above; global catalogue `e498639526bd79ea5fd3285b030ea8353657f8764cccc21af951102f96756953`; French interview `25df1b3f9807a4c368a095aa2f2d374544019ce6567bcb43280022951d468fd7`; Cofrac `330d5a29f9e85a5eea67feb1ba29d1544056e7bf6f08f51ddaf61d289e5087d7`; Brazil catalogue `110f4b3991101bb25eabb4504c943adbb525e55ab24de095466eff1a59dfc863`. Source-only attributed facts and locators. No PDF, logo, image, contact detail, approval drawing, article prose or registry content is redistributed. The supporting Product 360/Regulatory reader does not change canonical data or exports. Replay with the original public PDFs using `python -B lanes/workcell-three-scopes-20261208/replay.py CAPTURE_DIRECTORY` (Poppler; Tesseract for the image-only catalogue line).
