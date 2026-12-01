# C: Exact FDA facility-address records

The [pinned ImportDemo ledger](https://github.com/jhennessy-pharm3r/ImportDemo/blob/d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf/data/stago/facility_registry.json) identifies nine candidate FEIs only. No seed names, addresses, roles or ownership were used as evidence. We downloaded the [official FDA Registration ZIP](https://www.accessdata.fda.gov/premarket/ftparea/Registration.zip) twice and replayed both copies. Both were 2,094,568 bytes, SHA-256 `6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd`. The [FDA file layout](https://www.fda.gov/medical-devices/medical-device-establishment-registration-device-registration-and-listing/establishment-registration-and-medical-device-listing-files-download) advertises a weekly refresh. The only member, `Registration.txt`, is 5,340,701 bytes with CRC32 `d854d109` and an unzoned member packaging date of November 30, 2026.

We consumed all 45,129 logical data records: 29,225 FDA address-type `F` and 15,904 `U`. Seven unique facility-address rows matched exact requested FEIs; four same-FEI agent address rows were excluded. The [openFDA registration API](https://open.fda.gov/apis/device/registrationlisting/) corroborated the seven as-filed names, separate identifiers, address fields and source expiry year in a separate exact-FEI query per candidate; the two searches that returned no row are scoped to this snapshot.

| Exact FEI | FDA registration number | FDA establishment name as filed | Country |
| --- | --- | --- | --- |
| 2245451 | 2245451 | DIAGNOSTICA STAGO, INC. | US |
| 3001573851 | 8043723 | Diagnostica Stago - Gennevilliers | FR |
| 3003565434 | 9710666 | Diagnostica Stago - Taverny | FR |
| 3003943960 | 3003943960 | TCOAG DEUTSCHLAND GMBH | DE |
| 3004737529 | 3004737529 | DSRV, INC. | US |
| 3008386529 | 3008386529 | TCOAG IRELAND LIMITED | IE |
| 3014240198 | 3014240198 | HemoSonics, LLC (SC) | US |

**Unresolved:** 3002806856 and 3009022753. Absence in these dated sources does not establish inactive or unregistered status. Do not attribute the admitted Ireland registration on FEI 3008386529 to FEI 3009022753 or the separate refusal on that latter FEI. The FEI is a facility identifier, not a corporate legal entity identifier. An as-filed establishment name, separate registration number, and business address do not establish corporate status, ownership, site opening/closure, role, shipment, approval or clearance. The expiry field is year-only (2027 for all seven); it is not a registration, inspection, start or validity-verification date. ZIP date means packaging only. No raw bytes, nested agent/owner/address fields, role flags or personal contacts are published.

## Replay

```sh
curl -fL https://www.accessdata.fda.gov/premarket/ftparea/Registration.zip -o /tmp/fda-registration.zip
python -B lanes/c-fda-identity/replay.py --upstream <ImportDemo local checkout> --archive /tmp/fda-registration.zip
python -B -m unittest discover -s lanes/c-fda-identity -v
```

A changed ZIP digest is a new vintage and fails this historical replay. The optional `--cross-check-live` also replays all nine first-party FDA queries and requires the exact reported response digests. Original and API bytes are mutable; maintain an authorized local original for reproducibility. This increment does not change app data or runtime, Pages, or an approval gate.
