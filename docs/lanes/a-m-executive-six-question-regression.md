# A/M: Six executive question paths

[Issue #1 claim](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7333532074) · branch dot/executive-six-question-regression · baseline 5a616617fabe46004c4809afe10daf8d22ae573b.

These are scripted acceptance regressions for the six question cards on the **Executive brief**, not a participant comprehension or usability study. Run against the production preview at wide desktop and 320 CSS px. The browser initially loads only the local production assets and then goes offline before keyboard navigation. Original documents are optional audit links; none are opened or requested by the tests.

| Executive question | Local path and acceptance |
| --- | --- |
| Who is in the group, and where do they operate? | Organization → exact company-reported Lemgo entry, publisher and locator. Not a site inventory. |
| What does the group make and sell? | Products & materials → exact Compact Max AccessGUDID record, publisher and locator. Not a sale or a catalogue join. |
| Where is trade publicly observable? | Global trade → exact Irish named manufacturer FDA refusal line, publisher and archive member/row. No shipment or rate claim. |
| Which external partners are verified? | Trading partners → explicit not-assessed/admitted-scope messaging. No evidence in the pilot is not a zero-partners claim. |
| Which obligations may apply? | Regulatory exposure → explicit no company-specific assessments, plus one independently verified local EOF decision read and optional audit locator. The notice is not a scenario result or a legal conclusion. |
| How much of the picture can we verify? | Evidence library → public source register → one separate SFDA notice, publisher and PDF locator. |

The test also takes all six cards under the same known search **00801** and **Vietnam evidence jurisdiction**, checks the URL and controlled filter fields before using the destination, checks positive and explicitly empty scopes, and restores the brief state with browser Back. Documented record paths test record-focus and Back to the opening record/source affordance. No runtime/data, workflow, stage, deployment or upstream changes.

Run:

    npm run build
    npx playwright test tests/executive-six-question-regression.spec.ts

Keep [the exact human-acceptance protocol](https://github.com/jhennessy-pharm3r/TradeIntelligence/issues/1#issuecomment-7331065319) open. A real participant must attempt it without coaching on the independently verified candidate, with timing and misunderstandings recorded. Scripted assertions are not that proof and say nothing about live deployment.
