# F: Bounded U.S. UDI labeler reference screen

Branch `dot/f-us-udi-labeler` begins at `e616b023d19a2606b4892ea4a6486b3b30552aa6`. The optional panel appears beside the four already admitted exact AccessGUDID DI details. The identity record above remains unchanged, and supplies **none** of the hypothetical answers. An as-filed DI or labeler is not FDA approval, a device-specific requirement, or proof that the scenario applies to the product. The tool works locally and does not send, persist, or derive answers from URL filters or the public record.

## Checked sources and coverage

Original HTML of six openly accessible eCFR/FDA pages was retrieved on 2026-12-01. The three dated eCFR originals say they display the text in effect on **2026-11-27**, which is the only date supported by this demonstration. This is a source snapshot, not a claim that the requirements started that day or still apply unchanged. See the [capture receipt](../../lanes/f-udi/source-receipt.json) for exact URLs, lengths and SHA-256. No original HTML, figures, forms, or contact details are redistributed.

- **21 CFR § 801.20(a)–(b)**: the general label and package baseline, subject to exceptions. Not every outer carton is a device package. This scenario covers only a finished physical medical-device label or fixed-quantity package of the same version/model; not a shipping container, software-only labeling, direct marking, or another presentation.
- **21 CFR § 830.3**: labeler turns on the person causing the label to be applied or changed with the intent it reach commercial distribution without later replacement or modification. Manufacturer or distributor identity alone is not that evidence; solely adding the distributor’s name/contact information does not establish that role on that basis.
- **21 CFR § 830.300**: separates the general submission baseline for a required-UDI version/model from voluntary submission and exclusions. The screen does not determine that a particular device is required to bear a UDI, qualify for submission, or have valid identification data.
- The **FDA UDI Basics**, **Exceptions and Alternatives**, and **Compliance Policies and Rule Compliance Dates** pages provide context. FDA’s timing and enforcement policies vary by fact pattern; neither compliance timing nor the absence of an applicable exception is inferred from a date, a DI, or the product’s class. No exceptions, alternatives, exclusions, or enforcement policies are coded as product-specific decisions.

## Behavior and replay

From **Products & materials → exact AccessGUDID detail → Optional U.S. UDI labeler scenario**, all inputs start blank. Only an explicit hypothetical U.S. interstate commercial distribution, a finished-device label/package, a final-labeling actor, the checked date and a user-stated assumption that exceptions/alternatives/exclusions/timing/enforcement do not alter the baseline will show the general source reference. Missing, contrary, unsupported or unresolved inputs return **Not assessed**, never an exemption or a positive compliance result. Any changed answer clears the old result. This is evidence guidance, not legal or operational advice, an approval, an authorization or a shipment action.

```sh
# Store original HTML under the exact filenames in source-receipt.json.
python -B lanes/f-udi/verify.py <capture-directory>
npm run ingest:integrated
git diff --exit-code -- public/data/release.json scripts/integration-inputs.json .github/workflows
npm run validate && npm test && node scripts/check-fda-pin.mjs && node --test lanes/f/screen.test.mjs && npm run build
npx playwright test
```

If an original website changes even its wrapper bytes, it cannot substitute for the captured version; keep authorized originals outside the repo and independently review any new vintage before updating. Dedicated logic and Chromium tests exercise incomplete and unsupported inputs, existing DI facts not copied, scope changes clearing the result, date/exceptions controls, 320px, keyboard, reload and no outbound request. No evidence records, release IDs or source/Pages pins change. Independent review, other dates and exception pathways remain outstanding.
