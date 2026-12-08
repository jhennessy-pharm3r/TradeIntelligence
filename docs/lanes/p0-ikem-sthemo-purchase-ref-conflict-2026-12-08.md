# IKEM sthemO 301 purchase contract and a catalogue-code conflict

Verified December 8, 2026 UTC. This receipt keeps an exact Czech purchasing obligation separate from a discrepancy in Stago's field notices. It does not resolve the global REF-to-model mapping or admit a runtime identity.

## Czech public contract

[Czech Register of Contracts, version 31927348](https://smlouvy.gov.cz/smlouva/31927348), native contract 29888888, source number IKEM/017301/2024/SVPO/01/01. The buyer is Institut klinické a experimentální medicíny (IKEM, organization ID 00023001); BIOMEDICA ČS, s.r.o. (46342907) is the seller. The register gives January 27, 2025 as the conclusion date and January 28, 2025 as the publication date. It reports CZK 1,950,000 excluding VAT. This is a contract amount, not a payment.

The [registered contract, PDF page 2](https://smlouvy.gov.cz/smlouva/soubor/38955444/BIOMEDICA_CS_KS_na_pristroj_dodavky_reagencii_a_spotrebniho_materialu_86-25.pdfREGISTR.pdf#page=2), specifies one sthemO 301 analyzer and names Diagnostica Stago S.A.S. as manufacturer. [Page 3](https://smlouvy.gov.cz/smlouva/soubor/38955444/BIOMEDICA_CS_KS_na_pristroj_dodavky_reagencii_a_spotrebniho_materialu_86-25.pdfREGISTR.pdf#page=3) gives CZK 2,359,500 including VAT. [Annex 1, PDF page 11](https://smlouvy.gov.cz/smlouva/soubor/38955444/BIOMEDICA_CS_KS_na_pristroj_dodavky_reagencii_a_spotrebniho_materialu_86-25.pdfREGISTR.pdf#page=11) identifies the offered analyzer as sthemO 301 and prints the catalogue string **DG-59018**. It does not give the analyzer's UDI-DI. This was a purchase contract for one device, not proof of delivery, installation, payment, shipment, import or current use. [The separate supplies contract](https://smlouvy.gov.cz/smlouva/31927352), native contract 29888892, reports CZK 11,500,000 excluding VAT; do not add that value to the analyzer contract or count it as another analyzer.

## Field notice cross-check and recommended hold

The Netherlands IGJ [published a February 20, 2026 Stago field notice on March 20](https://www.igj.nl/documenten/fsn-2026/03/20/diagnostica-stago-rc-25-0034-sthemo-301.-sthemo-201). Its [English attachment, PDF page 1](https://www.igj.nl/site/binaries/site-content/collections/documents/fsn-2026/03/20/diagnostica-stago-rc-25-0034-sthemo-301.-sthemo-201/fame-2602-00761-diagnostica-stago-rc-25-0034-sthemo-301-sthemo-201.pdf#page=1) and the [German-language copy hosted by Swissmedic, PDF page 1](https://fsca.swissmedic.ch/mep/api/publications/Vk_20260223_057/documents/0#page=1) have the same manufacturer reference RC-25-0034 and date. Both print the same rows:

| Model as printed by the manufacturer in RC-25-0034 | Code printed in the notices | UDI-DI printed in the notices |
| --- | --- | --- |
| sthemO 201 | 59018 | 03607450590326 |
| sthemO 301 | 59032 | 03607450590180 |

This shows the disputed pairing was not unique to the German translation. The two regulator-hosted copies share manufacturer provenance, so they are not two independent product-identity determinations. The Czech attachment instead prints sthemO 301 with DG-59018; it cannot confirm a global REF-to-UDI mapping. Retain exact literals and do not join products by number alone or assume the discrepancy represents a corrected or newer catalogue. A dated authoritative crosswalk or correction remains necessary. The separate reagent identifier in the notice is not an analyzer identifier. No customer, supplier, shipment, affected quantity or distribution is inferred from either safety publication.

The three original PDFs above were independently re-fetched with identical bytes. The first Czech transfer timed out and was discarded; two subsequent full copies matched. This source-only record does not republish the attachments, patient information, bank details, or contact fields.

| Original | SHA-256 |
| --- | --- |
| Czech purchase contract attachment | `f4e11ffaac7beb5195f6006cf0b00a7e7d478c780915e38b1ba39e2589202a35` |
| Netherlands English manufacturer notice | `85dc213c6aa053fc5a644bacfcc67550566c427577fce02f7be6481f450c6546` |
| Swiss German-language manufacturer notice | `d9f3b08682dd47f7c0e422d8535c4dcad4d7ff818ce6bbc09c0e2e2e925a6500` |
