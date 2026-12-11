"""Reconcile the public USAspending BPA and activity data without importing source payloads."""
from hashlib import sha256
from pathlib import Path
from decimal import Decimal
import json
import sys

here = Path(__file__).resolve().parent
inputs = Path(sys.argv[1])
pins = {
    'award.json':'56dca06b851b1639bb7d208e5202a7eb5ea47716a2a9ac99ca915fe77cdc8718',
    'dha-activity.json':'8a8bdac42a46425bef55c504a2acfc766744a3c7f29f6e204718fc2f118bf943',
    'dha-tx.json':'27974d573e122600f7b6d348ba908c3a9de95fcf6e97054f9f8f2b2830ced296',
    'va-activity.json':'8de24cfce56a61fe45359511cdc4a003e4a1a791b0c2884adac13dcdf3abd2dd',
}
def read(name):
    data = (inputs / name).read_bytes()
    assert sha256(data).hexdigest() == pins[name]
    return json.loads(data, parse_float=Decimal)
def cents(v):
    c = Decimal(v) * 100
    assert c == c.to_integral_value()
    return int(c)
def complete(d):
    page = d['page_metadata']
    assert page['page'] == 1 and not page['hasNext']
    return d['results']

a = read('award.json')
key = 'CONT_IDV_HT942525A0004_9700'
assert a['generated_unique_award_id'] == key and a['piid'] == 'HT942525A0004'
assert a['type_description'] == 'BPA' and a['recipient']['recipient_uei'] == 'ND7MY2A4ZUE9'
assert a['total_outlay'] is None and a['parent_award'] is None and a['place_of_performance']['city_name'] is None
rows = complete(read('dha-tx.json'))
assert len(rows) == 1
t = rows[0]
assert t['modification_number'] == '0' and t['action_date'] == a['date_signed']
assert t['federal_action_obligation'] == a['total_obligation'] == 0
assert cents(a['base_and_all_options']) == 130000000
period = a['period_of_performance']
recipient = a['recipient']['location']
assert complete(read('dha-activity.json')) == []
children = complete(read('va-activity.json'))
assert len(children) == 1
call = children[0]
assert call['piid'] == '36C25726N0423' and call['generated_unique_award_id'] == 'CONT_AWD_36C25726N0423_3600_36C25726A0032_3600'
assert cents(call['obligated_amount']) == 2834172
model = {
    'capturedOn':'2026-12-11',
    'award':dict(id=a['piid'],parent=None,kind=a['type_description'],
       agency=a['awarding_agency']['toptier_agency']['name'],office=a['awarding_agency']['office_agency_name'],
       scope=a['description'],signed=a['date_signed'],start=period['start_date'],end=period['end_date'],
       potentialEnd=None,obligationCents=cents(a['total_obligation']),allOptionsCents=cents(a['base_and_all_options']),
       place=None,recipientCity=recipient['city_name'].title()+', '+recipient['state_code'],
       actions=[dict(mod=t['modification_number'],date=t['action_date'],type=t['action_type_description'],cents=cents(t['federal_action_obligation']))],
       source='https://www.usaspending.gov/award/'+key+'/'),
    'activity':{a['piid']:[], '36C25726A0032':[call['piid']]},
}
expected = json.dumps(model, indent=2) + '\n'
file = here.parents[1] / 'src/organization-procurement/us-stago-bpa-activity.json'
if '--write' in sys.argv:
    file.write_text(expected)
else:
    assert file.read_text() == expected
print('Verified one agreement, one direct action, and both complete indexed activity responses.')
