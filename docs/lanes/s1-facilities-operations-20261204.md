# S1 — A dedicated Facilities & Operations view

Open **Facilities & Operations** from the desktop navigation or the mobile section menu. The section leads with documented facility addresses and FDA establishment information, then links into the geographic workspace. A filed or mapped administrative address does not prove an operating site, activity, ownership, or exposure. There is no new facility population or new source admission; this uses the same reader, records, source evidence and definitions as Organization.

| Route or interaction | Scope and compatibility |
| --- | --- |
| `#/organization` and existing exact Organization links | Existing dossiers, legal entities, filed-address reader and behavior remain unchanged. |
| `#/organization?org-view=facilities` | Presentation-only selector for one reused facility reader. No separate evidence topic, count, source, or export. Only one exact selector value is accepted. |
| Facilities picker, exact facility detail and ordinary Atlas evidence | Retain eligible filters and Facility context as appropriate for the same view. When an already-qualified companion link selects a different FEI, preserve valid visual geography only, not the previous selected marker or Atlas workspace. Existing issuer/search-clearing rules still apply. |
| Clean French public source link | URL excludes original search and private presentation context by design. Native Back returns to the exact original Facilities map and focused opener. Explicit Close and pasted/public URLs use the canonical clean Organization/Atlas path. |

Independent production review used exact implementation `e02f4bddcd3b3660c355baec3a7a49836452d5a0`: 13 Chromium controls and three focused models, including 320px and 1440px screens, companion FEIs, malformed selector rejection, map Close/Return and genuine native Back. Author proof: 477 models passed (two existing optional skips) and 14 exact focused browser tests. The six existing runtime assets remain; canonical data SHA-256 remains `ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9`. No claim of production deployment, physical-device acceptance, or operating-site completeness follows from these tests.
