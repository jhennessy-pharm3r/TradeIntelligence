"""Replay exactly nine linked VA coagulation procurement records; no private data."""
from datetime import date
from decimal import Decimal
from hashlib import sha256
import argparse
import json
from pathlib import Path
import re

LANE = Path(__file__).resolve().parent
PROJECTION = LANE.parents[1] / 'src/organization-procurement/us-stago-va-bridge.json'
UEI = 'ND7MY2A4ZUE9'
PARENT = '36C24427A0013'
PARENT_KEY = 'CONT_IDV_36C24427A0013_3600'
PROFILE = 'https://www.usaspending.gov/award/'

def read(raw):
    return json.loads(raw, parse_float=Decimal)

def cents(amount):
    value = Decimal(amount) * 100
    assert value == value.to_integral_value()
    return int(value)

def iso(day):
    assert date.fromisoformat(day).isoformat() == day
    return day

def replay(folder):
    pins = read((LANE / 'source-pins.json').read_bytes())
    all_sources = {}
    for pin in pins['files']:
        b = (folder / pin['name']).read_bytes()
        assert len(b) == pin['bytes'] and sha256(b).hexdigest() == pin['sha256']
        all_sources[pin['name']] = read(b)
    parent, children, rollup = (all_sources[key] for key in ('framework.json', 'related.json', 'rollup.json'))
    assert parent['generated_unique_award_id'] == rollup['generated_unique_award_id'] == PARENT_KEY
    assert parent['piid'] == PARENT and parent['recipient']['recipient_uei'] == UEI
    assert parent['type_description'] == 'BPA' and parent['total_outlay'] is None
    assert rollup['child_idv_count'] == rollup['grandchild_award_count'] == 0
    assert not children['page_metadata']['hasNext'] and rollup['child_award_count'] == 9
    assert {r['generated_unique_award_id'] for r in children['results']} == set(pins['ids'])
    assert rollup['child_award_total_outlay'] is None
    related = {r['generated_unique_award_id']: cents(r['obligated_amount']) for r in children['results']}
    orders = []
    for key in pins['ids']:
        award, tx = (all_sources[f'{key}.{suffix}.json'] for suffix in ('award','tx'))
        assert award['generated_unique_award_id'] == key
        assert award['recipient']['recipient_uei'] == UEI and award['type_description'] == 'BPA CALL'
        assert award['parent_award']['piid'] == PARENT and award['total_outlay'] is None
        assert len(tx['results']) == 1 and not tx['page_metadata']['hasNext']
        action = tx['results'][0]
        assert action['modification_number'] == '0'
        assert award['date_signed'] == action['action_date']
        money = cents(award['total_obligation'])
        assert money == cents(action['federal_action_obligation']) == related[key]
        title = re.fullmatch('VISN COAGULATION - 6 MONTH BRIDGE (.+) ORDER', award['description'])
        assert title
        location = award['place_of_performance']
        period = award['period_of_performance']
        orders.append(dict(id=award['piid'],label=title[1],signed=iso(award['date_signed']),start=iso(period['start_date']),
                           end=iso(period['end_date']),commitmentCents=money,
                           filedCity=dict(city=location['city_name'],state=location['state_code']),profile=PROFILE + key + '/'))
    assert len(orders) == len({r['id'] for r in orders}) == 9
    total = sum(r['commitmentCents'] for r in orders)
    assert total == cents(rollup['child_award_total_obligation'])
    assert {r['start'] for r in orders} == {'2026-12-01'} and {r['end'] for r in orders} == {'2027-05-31'}
    assert {r['signed'] for r in orders} == {'2026-12-01','2026-12-02'}
    potential = cents(parent['base_and_all_options'])
    obligation = cents(parent['total_obligation'])
    assert (total,potential,obligation)==(25126083,25104693,0)
    return dict(capturedOn=pins['checkedOn'],recipientUEI=UEI,
                parent=dict(id=PARENT,profile=PROFILE+PARENT_KEY+'/',signed=iso(parent['date_signed']),
                            obligationCents=obligation,potentialCents=potential),
                orders=orders,orderObligationCents=total,differenceCents=total-potential)

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('capture',type=Path)
    cli.add_argument('--out',type=Path)
    args=cli.parse_args()
    output=json.dumps(replay(args.capture),indent=2)+'\n'
    if args.out:
        args.out.write_text(output)
    else:
        assert PROJECTION.read_text()==output
    print('Nine child commitments and the official rollup agree; parent potential kept separate.')

if __name__=='__main__':
    main()
