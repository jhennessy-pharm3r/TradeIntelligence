# F handoff: U.S. FDA device establishment role screening

**Status: IN PROGRESS.** Bounded, executable screening pilot on `dot/f-fda-role-rules` from `57cf15168fcbc9946f19c666010adf6e52863d24`; not merged, deployed, legal advice, or an assessment of Stago or any other party.

## Actual scope and grain

One declared activity, for an ordinary human-use medical device held or offered for commercial sale, at a U.S. establishment under a U.S. assessment jurisdiction:

| Role | Primary authority | Pilot output |
| --- | --- | --- |
| Initial importer with no specification development or package/label change | 21 CFR §§ 807.3(g), (x), 807.20(a)(5) | Flag registration; point to manufacturer name/address listing-information pathway; flag names-on-request |
| Import facilitator only, not a carrier and not furthering marketing | §§ 807.3(g), (y), 807.20(a)(5); FDA activity chart for interpretation | Not triggered by the modeled activity alone; not a blanket exemption |
| Wholesale distributor only, no processing or listed overlap | §§ 807.3(t), 807.20(c) | Not triggered by the modeled activity alone |
| Repackager or relabeler as a standalone activity | §§ 807.3(d)(1), 807.20(a)(3) | Potential registration and device-listing requirements |

The engine requires affirmative provenance inputs for a disclosed role, the specific role facts, device status, date, jurisdiction, establishment country and exception review. An unsupported date, role overlap or contradictory activity returns `not_assessed` and emits no requirements. An FDA refusal, catalogue, FEI, public silence, customs role or partner declaration is not a substitute for these inputs. Establishment registration does not establish FDA approval under § 807.39.

**Date control:** the app may evaluate only the point-in-time eCFR text in effect on **2026-11-27**. This is a verified date, not a claimed rule start date or a historical range. The official 2012 final rule gives **2012-10-01** as the effective date of that amendment; it is provenance only and the engine does not back-apply the newer screening model. The FDA activity chart retrieved for corroboration was current as of **2026-11-19**. Certain fact patterns are deliberately out of scope: possible exemptions (including subpart D), foreign establishments, internal/interplant transfers, investigational products, concurrent roles, and any other jurisdiction or day not verified in this snapshot.

## Artifacts, counts and tests

- `lanes/f/rules.json`: 5 openly accessible source descriptors and 4 normalized rule records; exact URLs, paragraph/heading locators, vintages and SHA-256 hashes. No full-source redistribution. 5 distinct source pages downloaded and checked; 0 rejected in the initial retained-byte receipt; 5 link-only source descriptors accepted; 0 company assessments produced or published.
- `lanes/f/engine.mjs`: dependency-free ES-module entry for a later build-time or in-browser screen, no network required; `screen(input)` returns plain conditional prompts/citations or a no-output `not_assessed` evaluation with gaps.
- `lanes/f/screen.mjs`: JSON stdin/stdout CLI. Parsed input is not logged or echoed.
- `lanes/f/verify-sources.mjs`: optional official-source fetch/replay, with date/semantic marker, retained raw SHA-256 and canonical HTML SHA-256 checks. A second independently fetched set had four raw wrapper differences, confirmed to be only changing eCFR nonce values and one GovInfo email anti-scraping token; five canonical HTML hashes matched. Only those attributes are stripped. Other canonical drift fails and requires review.
- `lanes/f/screen.test.mjs`: eight tests covering all roles, missing context, unsupported role, market mismatch, impossible date, non-snapshot dates, changed packaging, overlapping activities, carrier negative control, citations and CLI.

Run from repository root using Node 24 and optional curl:

```sh
node --test lanes/f/screen.test.mjs
printf '%s' '{}' | node lanes/f/screen.mjs
node lanes/f/verify-sources.mjs /tmp/ti-f-sources --fetch
# Offline reproducer (same original bytes):
node lanes/f/verify-sources.mjs /tmp/ti-f-sources
```

The compact UI integration should expose the mandatory user-confirmed facts and actual date coverage adjacent to the result. Map rule IDs to the canonical regulatory rule projection. Render result checks as conditional rather than findings about named organizations or products. Keep manufacturer identity verification, approval, listing/registration status, customs role, shipment permission, and outside-US/other regulatory programs separate. Re-verify exact dated rule text and applicability before expanding date coverage. Next gate: independent candidate review and UI integration with unknown-input browser tests.
