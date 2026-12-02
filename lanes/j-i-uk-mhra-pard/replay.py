"""Replay one bounded MHRA register-interpretation guidance statement."""
from __future__ import annotations

import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path

from lxml import html

BASE = "https://www.gov.uk"
PATH = "/guidance/register-medical-devices-to-place-on-the-market"
HUMAN = BASE + PATH
API = BASE + "/api/content" + PATH
PARD = "https://pard.mhra.gov.uk/"
LICENSE = "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/"
AUTHORITY = "Medicines and Healthcare products Regulatory Agency"
AUTHORITY_PATH = "/government/organisations/medicines-and-healthcare-products-regulatory-agency"
TITLE = "Register medical devices to place on the market"
FIRST = "2020-12-31"
VISIBLE_UPDATE = "2026-11-11"
API_BYTES = 78642
API_HASH = "b8ab35efb0405b819b1f41e15b6cc7b85e3f818afa353781be13e7251bd0e5e9"
DISCLAIMER_SHA = "2007fa753f8eff6315e1272e8318f67a7af02499565a6f7990e14fce80b2d6ee"
PUBLIC_SECTION_SHA = "68aa0ecb5b9b972ea0865a990e6158baa3839a9d8e8df5bf688fc3c6216a3ba2"


def require(ok, why):
    if not ok:
        raise ValueError(why)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def text(el):
    return " ".join(el.text_content().split())


def parse_html(raw):
    return html.fromstring(raw, parser=html.HTMLParser(no_network=True))


def one(items, why):
    require(len(items) == 1, why)
    return items[0]


def pinned(raw):
    require(len(raw) == API_BYTES and sha(raw) == API_HASH, "official Content API bytes changed")
    return raw


def select_statements(root):
    # Only the question of what registration establishes, and the link connecting PARD to registration.
    warnings = root.xpath('//p[contains(normalize-space(.),"does not represent any form of accreditation")]')
    hashes = [sha(text(p).encode()) for p in warnings]
    require(hashes == [DISCLAIMER_SHA, DISCLAIMER_SHA], "exact repeated registration disclaimer changed")
    anchor = one(root.xpath('//h2[@id="public-register-of-manufacturers"]'), "public register heading missing or ambiguous")
    require(text(anchor) == "Public register of manufacturers", "public register heading changed")
    p = anchor.getnext()
    require(p is not None and p.tag == "p", "public register relationship paragraph moved")
    links = p.xpath('.//a/@href')
    require(links == [PARD] and sha(text(p).encode()) == PUBLIC_SECTION_SHA, "public register is not the reviewed PARD link")
    return {"disclaimer":hashes[0],"registerRelationship":PUBLIC_SECTION_SHA}


def timestamp_day(value):
    return datetime.fromisoformat(value.replace("Z","+00:00")).date().isoformat()


def select_api(raw):
    item = json.loads(raw)
    require(item["title"] == TITLE and item["base_path"] == PATH and item["document_type"] == "detailed_guide"
            and item["locale"] == "en" and not item["withdrawn_notice"], "wrong GOV.UK document or archive scope")
    require([(o["title"],o["base_path"]) for o in item["links"]["organisations"]] ==
            [(AUTHORITY,AUTHORITY_PATH)], "wrong guidance publisher")
    dates = (timestamp_day(item["first_published_at"]),timestamp_day(item["public_updated_at"]))
    require(dates == (FIRST,VISIBLE_UPDATE), "public guidance dates changed")
    # updated_at is internal metadata, not the visible Last updated date.
    return dates,select_statements(parse_html(item["details"]["body"]))


def select_visible(raw):
    page = parse_html(raw)
    require(text(one(page.xpath("//h1"), "guidance heading not unique")) == TITLE, "wrong visible title")
    authority = one(page.xpath('//dt[normalize-space(.)="From:"]/following-sibling::dd[1]/a'),
                    "visible publisher not unique")
    require(text(authority) == AUTHORITY and authority.get("href") == AUTHORITY_PATH, "wrong visible publisher")
    first = one(page.xpath('//dt[normalize-space(.)="Published:"]/following-sibling::dd[1]'), "visible first date not unique")
    updates = page.xpath('//dt[normalize-space(.)="Last updated:"]/following-sibling::dd[1]')
    require(len(updates) == 2, "visible last updated labels missing or ambiguous")
    days = (text(first)," ".join(text(updates[0]).split()[:3])," ".join(text(updates[1]).split()[:3]))
    require(days == ("31 December 2020","11 November 2026","11 November 2026"), "visible guidance date changed")
    require(timestamp_day(one(updates[1].xpath(".//time/@datetime")[:1], "visible update timestamp missing")) == VISIBLE_UPDATE,
            "visible update timestamp disagrees")
    require(page.xpath('//a[@href=$licence]',licence=LICENSE), "visible guidance reuse notice missing")
    return (FIRST,VISIBLE_UPDATE),select_statements(page)


def receipt(directory):
    dates,normal = select_api(pinned((directory / "govuk-content.json").read_bytes()))
    require(select_visible((directory / "govuk-guidance.html").read_bytes()) == (dates,normal),
            "rendered guidance context does not match the pinned Content API")
    return {
        "schemaVersion":1,"verifiedOn":"2026-12-02",
        "grain":"one dated MHRA device-registration interpretation statement in GOV.UK guidance",
        "publisher":AUTHORITY,"title":TITLE,"firstPublishedDate":dates[0],"guidanceLastUpdatedDate":dates[1],
        "provenance":{
            "originalContentApi":{"url":API,"bytes":API_BYTES,"sha256":API_HASH,
                                  "locator":"details.body; introductory disclaimer before Registration for the Great Britain Market; Public register of manufacturers"},
            "visibleGuidance":{"url":HUMAN,"registerSectionUrl":HUMAN+"#public-register-of-manufacturers",
                               "validation":"visible publication dates and bounded statement fingerprints; volatile page wrapper not pinned"},
            "normalizedStatementSha256":normal,
            "reuse":{"scope":"GOV.UK guidance facts only; not PARD records, nomenclature, logos or third-party material",
                     "licence":LICENSE,"attribution":AUTHORITY+" / GOV.UK"},
        },
        "observations":[
            "The MHRA guidance distinguishes device registration from accreditation, certification, approval and endorsement by MHRA.",
            "The same guidance describes PARD as the public listing of registration information. Listing therefore records registration information, not those four determinations.",
        ],
        "coverage":{"guidancePublicationsVerified":1,"individualRegistersQueried":0,"companyOrProductClaims":0},
        "limits":[
            "Guidance revision and capture dates are not statutory or provision-effective dates, a statement of current law, or the date of an individual listing.",
            "No individual register, manufacturer or device was queried; absent or present listing results are not assessed.",
            "No marketing licence, eligibility to place on a market, certification validity, compliance, shipment or country-of-operation determination.",
            "The landing-page shell was not admitted as separate dated evidence. No application procedures, raw documents or registry data are redistributed.",
        ],
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("originals",type=Path)
    p.add_argument("--check",type=Path)
    a=p.parse_args()
    data=(json.dumps(receipt(a.originals),ensure_ascii=False,indent=2)+"\n").encode()
    if a.check:
        require(a.check.read_bytes()==data,"committed receipt differs from exact replay")
    else:
        print(data.decode(),end="")


if __name__=="__main__":
    main()
