# HemoSonics ownership as reported in March 2021

**Source-only.** This audit documents a dated corporate relationship without adding an Organization edge, a new entity, or any public demo data.

| Record | Verified evidence | What it does not establish |
| --- | --- | --- |
| [U.S. Supreme Court docket 20-853](https://www.supremecourt.gov/search.aspx?filename=/docket/docketfiles/html/public/20-853.html), filed March 19, 2021; [HemoSonics response, printed p. ii / PDF p. 3](https://www.supremecourt.gov/DocketPDF/20/20-853/172469/20210319162116867_No.%2020-583%20-%20HemoSonics%20Response%20in%20Support%20of%20Petition.pdf#page=3) | HemoSonics LLC told the Court it was wholly owned under Stago International. The docket and brief cover both say 20-853 despite the filename. | This is a party's disclosure, not a court ruling, a direct-parent identification, a closing date, or a current ownership check. |
| [Official USPTO Gazette, February 16, 2021](https://www.uspto.gov/web/offices/com/sol/og/2021/week07/TOC.htm), IPR2021-00293, request dated December 14, 2020 | The petitioner side names HemoSonics LLC, Holding US POC, Inc., Holding POC (France), Stago International (France), Holding Groupe Diagnostic (France), and Stago Healthcare SAS (France). | Listing or ordering on the petitioner side is not evidence of ownership order, equity percentages, or current affiliation. |

Do not combine this with the [2017 acquisition announcement](b-i-hemosonics-completion.md) as one source or one event. It adds a March 2021 company disclosure, not an investor register or later-period evidence. The public originals contain other content not needed here; this audit publishes only the source links, locators, narrow facts, and byte digests.

The [receipt](../../lanes/b-i-hemosonics-historical-ownership-20261211/receipt.json) pins two identical PDF captures, two identical Gazette captures, and two docket captures with different wrapper bytes but the same filing date and link. No source files are republished. Replay accepts only the six original captures with the recorded hashes and needs Poppler's `pdftotext` for the cover and disclosure pages:
```sh
python3 lanes/b-i-hemosonics-historical-ownership-20261211/replay.py <capture-directory>
HEMOSONICS_CAPTURE_DIR=<capture-directory> python3 lanes/b-i-hemosonics-historical-ownership-20261211/test_replay.py
```
