# P0 C02: Stago Italia identity, VAT and historical named administrative roles

**Source-only; zero app records admitted.** The same digits identify one corporate legal name in typed Italian tax namespaces. Separate publisher roles and dates are not additive evidence of operation or ownership.

| Original witness | Scope and exact finding |
| --- | --- |
| [European Commission VIES documented API](https://ec.europa.eu/assets/taxud/vow-information/swagger_publicVAT.yaml), exact country IT and VAT **11467381007** | Positive point-in-time validity; returned **STAGO ITALIA S.R.L. - UNIPERSONALE** on 4 December 2026 at 15:09:21.696 UTC. No requester identity, approximate matching, address or other returned fields projected. [VIES purpose and limits](https://europa.eu/youreurope/business/finance-and-tax/vat/check-vat-number-vies/index_en.htm) are distinct from corporate register status or an authorization. |
| [ISPRA, CIG 7452209D66 invited operator document, PDF page 59](https://www.isprambiente.gov.it/it/amministrazione-trasparente/bandi-di-gara-e-contratti/bandi/7452209D66/ELENCO%20OPERATORI%20INVITATI%20ALLA%20PROCEDURA.pdf/%40%40download/file/ELENCO%20OPERATORI%20INVITATI%20ALLA%20PROCEDURA.pdf#page=59) | **STAGO ITALIA S.R.L.** and **11467381007** twice on the one row: once as *Partita IVA*, once as *Codice Fiscale*. This administrative invitation is not a bid, award, order, delivery or evidence of regulator authorization. Exact list date not established: the separate procedure page timed out once and was not retried. |
| [Presidency of Council of Ministers, 2021 listed program, PDF page 439](https://www.informazioneeditoria.gov.it/media/3719/decreto-investimenti-pubblicitari_-elenco-ammessi-2021_07_04_2022-signed.pdf#page=439) | The full legal name appears with that number in the *Codice Fiscale* field. Publisher's admitted list and program year, not actual disbursement or additional VAT proof. |
| [Presidency of Council of Ministers, 2022 listed program, PDF page 303](https://www.informazioneeditoria.gov.it/media/4131/provvedimento-investimenti-pubblicitari_-elenco-ammessi-2022-signed.pdf#page=303) | A separate program-year list at the same fiscal/name grain. No payment, affiliation or date interval inference. |

Exact full-document scans cover 67, 468 and 327 PDF pages. In each document a name selector and numeric selector produce the same one page/line row. Two matching cells in the ISPRA row are two namespaces of one row, not two entities. Three documents come from two Italian authorities, separate from the Commission query. The public [issuer affiliate directory](https://www.stago.com/stago-group/stago-worldwide/worldwide-stago-affiliates/) explains why this was the scoped legal name, not who owns the entity or when.

Credit the authorities for the administrative fields, and distinguish factual projections from reuse of whole documents. No underlying paperwork, address, contacts, monetary values, unrelated parties, materials, products, manufacturing site, commercial approvals, ownership or trade claims are retained.

## Offline original replay

The [pinned receipt](../../lanes/c02-it-stago-vat-identity/receipt.json) uses five exact original body hashes and locators. A different body requires separate inspection. Standard Python and pdftotext only; no API calls or scraping in the replay.

```sh
lane=lanes/c02-it-stago-vat-identity
python -B "$lane/replay.py" "$ORIGINALS" | cmp - "$lane/receipt.json"
STAGO_IT_VAT_ORIGINALS="$ORIGINALS" python -B -m unittest discover -s "$lane" -v
```
