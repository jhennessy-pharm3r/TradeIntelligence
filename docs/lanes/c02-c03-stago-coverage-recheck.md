# C02/C03/C04 — Stago coverage recheck

Owner requests maximum available imports/products/facilities across Stago and all subsidiaries. Branch uses fixed machine baseline from main 9c80463a, covering 41 roster leads, 10 known and 30 candidate FEIs. Sourced additional predecessor/business/brand query leads from issuer milestones (https://www.stago.com/stago-group/key-figures/), issuer manufacturing/R&D/affiliate lists and group sites. Life Diagnostics/Octapharma diagnostics and Trinity Biotech coagulation were scoped business transactions, not blanket group affiliation; Albio/MediServ historical names and ambiguous Synapse/Qualiris/sthemO/sthemE are candidate query terms, not legal identities. Recheck all 40 FEIs and roster name leads against ordinary FDA weekly original master plus registration-listing, PCD, proprietary names and roles where available. Preserve source rows and separate listing grain. Attempt original FDA inventory and three gap months independently using bounded ordinary direct publisher GETs. No credential, access workaround, raw archive, private data, person/contact information or original entry-line identifier retained. Archive result limited to aggregate exact/candidate/name/filer-only groups, counted separately, with source hashes, CRC and count reconciliation. Any failure remains unknown; successful job means receipt written, not that the source was accessible. Existing public-only scope and release pin unchanged. Inspect actual receipts before any admission. Full historical rescreen of additional aliases and expanded identifiers remains required; a current weekly snapshot cannot establish historical membership.

First hosted run 47202242954: official inventory acquired 131 months (exact 29,480 bytes / SHA-256 d564a560b0c677bccf7381396155d6bf7ed73618d6d8d2eb51618a98b5928a68). Original Registration.zip download succeeded but strict UTF-8 decoding failed at byte 135909. Correct registry parser using strict CP1252 fallback consistent with existing independently replayed weekly source, exact KEY_VAL header and proprietary-name numeric .0 normalization per lanes/d-fda-listings/replay.py; retain download receipt on parsing failure, do not flatten names/codes. Record each member encoding/packaging date. This correction reruns registry only so existing three original-gap jobs are not duplicated. Historical archive result status not yet determined.

Second registry run 47202537063 acquired the identical independently pinned original (2,094,568 bytes, SHA-256 6b6f3f62e4cbb101bf6d52a90087dbeb6314138e4de4dd7a58c75dbde5976cfd, HTTP 200), but strict row-width validation rejected a source record. Record harmless trailing empty fields and absent optional trailing fields separately; quarantine ambiguous-width records with locator only. Count every nonblank source row and retain quarantine state instead of certifying complete screening. Re-run registry only; earlier gap jobs untouched.

## C03 successor — offline original-archive receipt and role checks

This change extends the original ZIP screening tool, not the separate Imports Entry
dashboard-receipt validator from #316. It does not change the publisher URLs, request
count, access behavior, transfer limits, workflow, baseline FEI sets or runtime.

- A held attempt records `observedCount: null` and no role counts, groups or dedup
  totals. Transfer failures distinguish a declared byte cap, a streamed byte cap,
  the total elapsed-time cap, a request timeout and an HTTP error response; the
  budget witness is in bytes for byte caps and seconds for the elapsed cap. The
  streamed-byte cap wins if a single read crosses both limits. HTTP status is an
  observed response, not proof of which party caused a denial. Failed ZIP validation
  carries the completed byte receipt when available. A CRC mismatch on any member
  invalidates every member's aggregate output for the invocation, even if earlier
  members independently parsed. The failure locator is a one-based index among
  non-directory members, not an entry or line key.
- `roleScreen` is additive to the existing exclusive archive occurrence counts and
  output cube. It independently classifies the reported manufacturer and filer using
  selected exact FEI, identity-review exact FEI, name lead or no match (in that
  precedence). Both marginals partition the structurally valid rows and may overlap.
  To reconcile their union, subtract `bothRoles` from the sum of the two matched
  role counts, or use `eitherRole` directly. These are archive occurrences, not unique
  imports, verified entities or shipments. Invalid-width rows remain explicitly
  rejected; a valid scoped zero cannot be inferred from a wholly rejected archive.
  No reported filer identifier, name, or entry-key value/hash enters the receipt.
- The earlier two acquisition-budget results cannot be retrospectively classified
  from the ambiguous error string. No publisher retry was performed and this
  successor does not fill any of the three unresolved original-archive gaps.
  Synthetic disposable ZIP/response fixtures: `python3 -m unittest discover -s lanes/c02-c03-stago-coverage -v`.
