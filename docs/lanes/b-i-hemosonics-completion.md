# B/I: HemoSonics acquisition completion statement

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7332790776) · source-only branch `dot/hemosonics-completion-statement-receipt`.

**One dated company statement.** On **May 30, 2017**, [HemoSonics’ own company news article](https://hemosonics.com/news/stago-group-acquires-hemosonics-llc/) published that **Stago Group** said it had completed the acquisition of **HemoSonics LLC**. Article 436's displayed date and opening dateline agree. That date is the reporting date, not an exact legal closing or effective date. This is an attributable historical completion statement, not a share register, signed transaction instrument or ownership chain. The source's group label does not establish the precise legal buying vehicle, ownership percentage, direct parent, current owner, facility, identifier or commercial role.

The [financial advisor's hosted news release, physical page 1](https://www.ferghanapartners.com/wp-content/uploads/2017/05/StagoGroupAcquiresHemoSonicsLLC.pdf#page=1) repeats the same date and reported completion. Its different dateline formatting is not a new event or a second independent legal closing confirmation. The [Stago press release, physical page 2](https://www.stago.com/sites/default/files/2023-07/Stago-ATO-Press-Release.pdf#page=2) supports only the **2017** milestone in its acquisition bullet. It is already the source for canonical `org-hemosonics`; nothing changes or redates that record. No new canonical finding or UI is admitted.

## Original provenance and replay

The [receipt](../../lanes/b-i-hemosonics-completion/receipt.json) records individual source locators, timestamps, byte lengths and SHA-256 values. Both original PDFs re-downloaded byte-identically; the company article rendered two different byte sequences, both pinned as separate exact captures. The same heading, displayed date and opening completion clause replayed from each. No general normalization or automatic acceptance of later render changes is permitted. No source images, logos, clinical/product or individual details, financial terms, addresses, or original document text are republished; only the attributed facts and locators are retained, without claiming document redistribution rights.

Save the public files from the receipt URLs into a private review folder as `hemosonics.html`, `advisor.pdf` and `stago.pdf`. Replay checks each original before reading only the scoped fields. Python 3.11+ and Poppler `pdftotext` are required.

```sh
python -B lanes/b-i-hemosonics-completion/replay.py --originals /path/to/three/exact/captures
python -B -m unittest discover -s lanes/b-i-hemosonics-completion -v
node --test tests/hemosonics-completion-statement-receipt.test.mjs
npm run validate
```

Coverage: three source items, four unique checked raw captures, one completion-statement observation, one participant corroboration and one prior year-only milestone, zero newly published findings. Tests reject changed raw bytes, a different entity or date, a forward-looking announcement and a shifted milestone. Exact legal closing or dated acquisition vehicle remains unknown; only separately reviewed primary transaction documentation could close that gap. No runtime, pins, stage, deployment or upstream changes.
