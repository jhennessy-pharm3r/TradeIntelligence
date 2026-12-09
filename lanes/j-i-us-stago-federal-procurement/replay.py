"""Reproduce the bounded seven-award USAspending presentation from pinned public responses."""
import argparse
from datetime import date
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
PROJECTION = HERE.parents[1] / 'src/organization-procurement/us-stago-federal-awards.json'
UEI = 'ND7MY2A4ZUE9'

def jsonfile(path):
    return json.loads(path.read_bytes(), parse_float=Decimal)

def digest(path):
    return {'sha256': sha256(path.read_bytes()).hexdigest(), 'bytes': path.stat().st_size}

def usd_cents(value):
    scaled = Decimal(value) * 100
    assert scaled == scaled.to_integral_value()
    return int(scaled)

def iso(value):
    core = value.removesuffix(' 00:00:00')
    assert date.fromisoformat(core).isoformat() == core
    return core

def replay(path, pin):
    key = pin['generatedId']
    awardfile, actionfile = (path / f'{key}.{suffix}.json' for suffix in ('award', 'tx'))
    assert digest(awardfile) == pin['award'] and digest(actionfile) == pin['transactions']
    award, actions = jsonfile(awardfile), jsonfile(actionfile)
    _, _, piid, _, parent_piid, _ = key.split('_')
    assert award['generated_unique_award_id'] == key and award['piid'] == piid
    assert award['parent_award']['piid'] == parent_piid
    owner = award['recipient']
    assert owner['recipient_name'] == 'DIAGNOSTICA STAGO INC' and owner['recipient_uei'] == UEI
    assert award['type_description'] in ('BPA CALL', 'DELIVERY ORDER') and award['total_outlay'] is None
    assert not actions['page_metadata']['hasNext'] and actions['page_metadata']['page'] == 1
    assert len({row['modification_number'] for row in actions['results']}) == len(actions['results'])
    action_rows = [
        dict(mod=row['modification_number'], date=iso(row['action_date']),
             type=row['action_type_description'], cents=usd_cents(row['federal_action_obligation']))
        for row in actions['results']
    ]
    assert action_rows[0]['mod'] == '0' and action_rows[0]['date'] == award['date_signed']
    assert [r['date'] for r in action_rows] == sorted(r['date'] for r in action_rows)
    obligation = usd_cents(award['total_obligation'])
    assert sum(r['cents'] for r in action_rows) == obligation
    period = award['period_of_performance']
    place = award['place_of_performance']
    place_name = lambda p: f"{p['city_name'].title()}, {p['state_code']}"
    return dict(
        id=piid, parent=parent_piid, kind=award['type_description'],
        agency=award['awarding_agency']['toptier_agency']['name'],
        office=award['awarding_agency']['office_agency_name'],
        scope=award['description'], signed=iso(award['date_signed']), start=iso(period['start_date']),
        end=iso(period['end_date']), potentialEnd=iso(period['potential_end_date']),
        obligationCents=obligation, allOptionsCents=usd_cents(award['base_and_all_options']),
        place=place_name(place), recipientCity=place_name(owner['location']),
        actions=action_rows, source='https://www.usaspending.gov/award/' + key + '/',
    )

def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('capture', type=Path)
    cli.add_argument('--out', type=Path)
    args = cli.parse_args()
    receipt = jsonfile(HERE / 'source-pins.json')
    rows = [replay(args.capture, pin) for pin in receipt['sources']]
    assert len(rows) == len({r['id'] for r in rows}) == len({r['parent'] for r in rows}) == 7
    assert sum(len(r['actions']) for r in rows) == 20
    assert sum(r['kind'] == 'BPA CALL' for r in rows) == 6
    assert sum(r['place'] == r['recipientCity'] for r in rows) == 6
    expected = json.dumps(dict(capturedOn=receipt['capturedOn'], recipientUEI=UEI,
                               recipient='Diagnostica Stago, Inc.', awards=rows), indent=2) + '\n'
    if args.out:
        args.out.write_text(expected)
    else:
        assert PROJECTION.read_text() == expected
    print('Seven unique awards and 20 transactions matched declared award obligations exactly.')

if __name__ == '__main__':
    main()
