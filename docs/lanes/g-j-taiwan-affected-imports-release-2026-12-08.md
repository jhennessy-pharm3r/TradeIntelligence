# Taiwan affected-import notices: verified public demo

Verified December 8, 2026 UTC in [Taiwan Trade, exact REF 00662](https://jhennessy-pharm3r.github.io/TradeIntelligence/#/trade?q=00662&country=TW) and cross-linked to Product 360 and Regulatory Exposure. Taiwan FDA notice 49657 reports **373 affected units imported across two lots**; notice 50785 reports **600 across two other lots** and describes a different corrective action. Neither reports per-lot quantities, shipment dates/routes, the importer of record, or all imports. No Shipment Details row was added.

The separate register joins the same basic DI 03607450006629 and permit 029598. It names the licence applicant and reports two manufacturer addresses on two original rows. It does not establish current authorization, the site that made either set of affected lots or a customs role. The complete 60-licence source snapshot is in the repository; this release shows only the exact permit companion and two notices.

- [Provenance and register reconciliation #595](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/595); [runtime PR #596](https://github.com/jhennessy-pharm3r/TradeIntelligence/pull/596), source `cff9750604e0786ee6114cd7666dd7df393709e3`; [main Quality](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48162703239).
- [Staging](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48164505307), request `672ddef5ea3c8cbb127c620a040be64005140859`; artifact 16219017818 SHA-256 `47b75f1d09258f72193be8e9e41b5cceba820568cea3ade997832f9663ae5683`.
- [Public Pages and live Atlas](https://github.com/jhennessy-pharm3r/TradeIntelligence/actions/runs/48165236762), request `6caaac5afb6893abc1e4950483e8f1eb35355d0c`; HTTPS root and six runtime assets matched manifest `faa363adc444077d624b2535bb824355be702d57e76f10d021ab825d83b8048a`.
- Independent 320 and 1440 px browser checks passed for both notice totals, exact links, keyboard navigation, scope isolation, permit provenance and Spain regression. Live Atlas artifact 16219617725 SHA-256 `a707204f74c76efccd0603cc4fd6e39f11f09390c9c56503d51347a99251813c` confirmed four live rendered views without unexpected requests.

Canonical data and published totals are unchanged. Final client launch approval is separate.
