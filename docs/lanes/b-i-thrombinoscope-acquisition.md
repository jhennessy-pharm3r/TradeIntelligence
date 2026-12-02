# B/I: Thrombinoscope acquisition wording and source datelines

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7339201993) · `dot/thrombinoscope-named-acquisition-receipt` · source-only.

The frozen 14-event ImportDemo corporate history gives one combined **2009** Synapse / Thrombinoscope discovery lead, ordinal 8. The [first-party Stago U.S. release](https://www.stago-us.com/products-services/product-service-news/detail/article/stago-establishes-stake-in-thrombin-generation-through-acquisition-of-thrombinoscope-bv/), opening summary, names **Diagnostica Stago, Inc.** and the target **Thrombinoscope BV** as printed and reports that the acquisition had been finalized. Its displayed dateline is **July 1, 2011**. The [issuer-attributed copy carried on a PR host](https://pr.shawtodd.com/Diagnostica_Stago/2010/0910_Stago_Thrombinoscope-acquisition/), opening paragraph, has the same named completion statement but a **September 23, 2010** dateline. The latter is explicitly a carried copy, not a second independent publisher or registry. The [issuer group timeline](https://www.stago.com/stago-group/key-figures/) has the **2009 year-only** milestone for both Synapse and Thrombinoscope.

Treat each date at its documented grain: two as-displayed publication datelines and a retrospective group timeline year. They are not agreement, closing, legal-effect, takeover-of-control or transaction-instrument dates. This is one bounded named acquisition topic, not three events or a statement that the two announcements were first published on their displayed dates. The new named corporate statement concerns only Thrombinoscope BV. It does not resolve the Synapse legal entity, share/asset form or scope, ultimate/immediate parent, active ownership, a site, or any external trading relationship. No agency contact, paid or private registry, present status, legal or trade inference. Next gate for a legal closing date: an openly available exact executed transaction record, register entry, or issuer filing stating the effective date unambiguously.

The [receipt](../../lanes/b-i-thrombinoscope-acquisition/receipt.json) pins three direct HTTPS HTML originals by bytes, full SHA‑256, access role and exact locator. Two complete captures on December 2, 2026 UTC returned six HTTP 200s and matched per page. Selected attributed public facts only, no broader licence or independence from same-company reporting. No whole HTML, attachment, pictures, technical details, finance or personal fields reproduced.

## Reproduce

Save the three original pages privately under the receipt's exact filenames. Read only the frozen upstream object.

    lane=lanes/b-i-thrombinoscope-acquisition
    git -C "$IMPORTDEMO" show d9f53ce2ad490e62f534dfa9ab6ab80b0eeeb7bf:data/stago/corporate_history.json > "$LEGACY"
    python -B "$lane/replay.py" --upstream-checkout "$IMPORTDEMO" --originals "$ORIGINALS" | cmp - "$lane/receipt.json"
    THROMB_ACQ_ORIGINALS="$ORIGINALS" THROMB_ACQ_LEGACY="$LEGACY" python -B -m unittest discover -s "$lane" -v

Five focused tests cover wrong original pins, dateline/party substitution, proposal vs completion, wrong or duplicate locators, exact replay and no legal closing date. Zero canonical or app records admitted. Independent source review next; no status, release, workflow, stage, Pages, or upstream mutation.
