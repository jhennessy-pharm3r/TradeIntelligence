"""Replay the three exact federal award records and their first complete transaction page."""
from decimal import Decimal
from hashlib import sha256
import json
from pathlib import Path
import sys

HERE = Path(__file__).resolve().parent
CAP = Path(sys.argv[1])
PINS = json.loads((HERE / 'source-pins.json').read_bytes())
def read(name):
    b = (CAP / name).read_bytes()
    assert dict(bytes=len(b), sha256=sha256(b).hexdigest()) == PINS['files'][name]
    return json.loads(b, parse_float=Decimal)

def cents(value):
    n = Decimal(value) * 100
    assert n == n.to_integral_value()
    return int(n)

def place(o):
    return f"{o['city_name'].title()}, {o['state_code']}" if o['city_name'] and o['state_code'] else None

expected = (
    ('parker', 'CONT_AWD_75H71226F80039_7527_36F79718D0351_3600', '75H71226F80039', '36F79718D0351', 'DELIVERY ORDER'),
    ('va-bpa', 'CONT_IDV_36C25726A0032_3600', '36C25726A0032', '36F79718D0351', 'BPA'),
    ('va-call', 'CONT_AWD_36C25726N0423_3600_36C25726A0032_3600', '36C25726N0423', '36C25726A0032', 'BPA CALL'),
)
output = []
for prefix, generated, piid, parent, kind in expected:
    award, tx = read(prefix + '.json'), read(prefix + '.tx.json')
    assert (award['generated_unique_award_id'], award['piid'], award['parent_award']['piid'], award['type_description']) == (generated, piid, parent, kind)
    recipient = award['recipient']
    assert recipient['recipient_uei'] == 'ND7MY2A4ZUE9' and recipient['recipient_name'] == 'DIAGNOSTICA STAGO INC'
    assert award['total_outlay'] is None
    assert tx['page_metadata']['page'] == 1 and not tx['page_metadata']['hasNext']
    actions = [dict(mod=x['modification_number'], date=x['action_date'].split('T')[0], type=x['action_type_description'],
                    cents=cents(x['federal_action_obligation'])) for x in tx['results']]
    assert actions[0]['mod'] == '0' and actions[0]['date'] == award['date_signed']
    assert len(actions) == len({x['mod'] for x in actions})
    obligation = cents(award['total_obligation'])
    assert sum(x['cents'] for x in actions) == obligation
    period = award['period_of_performance']
    output.append(dict(id=piid, parent=parent, kind=kind, agency=award['awarding_agency']['toptier_agency']['name'],
                       office=award['awarding_agency']['office_agency_name'], scope=award['description'], signed=award['date_signed'],
                       start=period['start_date'], end=period['end_date'], potentialEnd=(period['potential_end_date'] or '').split(' ')[0] or None,
                       obligationCents=obligation, allOptionsCents=cents(award['base_and_all_options']),
                       place=place(award['place_of_performance']), recipientCity=place(recipient['location']), actions=actions,
                       source='https://www.usaspending.gov/award/'+generated+'/', capturedOn=PINS['capturedOn']))
sam = read('sam-va.json')
sam_id = '46cf99766ee94a9aa39afbdd27fe81d8'
notice = sam['data2']['award']
assert sam['opportunityId'] == sam_id and sam['data2']['type'] == 'a'
assert notice['number'] == output[1]['id'] == output[2]['parent']
assert notice['awardee']['ueiSAM'] == 'ND7MY2A4ZUE9' and notice['date'] == output[1]['signed']
assert cents(notice['amount']) == 14_170_860 and output[1]['allOptionsCents'] == 21_500_000
assert output[1]['obligationCents'] == 0 and output[2]['obligationCents'] == 2_834_172
assert output[0]['obligationCents'] == 2_088_516 and output[0]['actions'][1]['cents'] == 0
output[1]['samNotice'] = dict(solicitation=sam['data2']['solicitationNumber'], amountCents=cents(notice['amount']),
                              source='https://sam.gov/workspace/contract/opp/'+sam_id+'/view')
data = json.dumps(output, indent=2) + '\n'
if '--write' in sys.argv:
    (HERE.parents[1] / 'src/organization-procurement/us-stago-federal-followon.json').write_text(data)
else:
    assert (HERE.parents[1] / 'src/organization-procurement/us-stago-federal-followon.json').read_text() == data
print('Three distinct records; four transactions; exact SAM-to-BPA key and separate values verified.')
