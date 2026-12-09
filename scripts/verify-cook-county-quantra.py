"""Offline exact-source witness; review original PDF p.11 for board approval."""
import hashlib
import json
from pathlib import Path
import sys


def pinned(folder, name, size, sha):
    body = (folder / name).read_bytes()
    if len(body) != size or hashlib.sha256(body).hexdigest() != sha:
        raise ValueError(f"Original {name} changed; requalify before release")
    return body


def require(condition, description):
    if not condition:
        raise ValueError(description)


def verify(folder):
    pinned(folder, 'finance-approved.pdf', 3291597, 'f7e1f043441667207ab524bf76bd1ebec4eb5a59abab5e6e09ea7ca73e9b2f42')
    invoice, = json.loads(pinned(folder, 'exact-invoice.json', 646, '1a1ff59682a319ecce8e786aa9576a5c0156368ed95f398a67207f5dd5086d8b'))
    check, = json.loads(pinned(folder, 'exact-check.json', 172, '1535a54a41c01fcc30955040372ceebb98c9ad603547bba542e33602f6afc876'))
    root = Path(__file__).resolve().parents[1]
    projection = json.loads((root / 'src/organization-procurement/cook-county-quantra.json').read_text())
    payment = projection['equipmentPayment']
    for field in ('vendor_number', 'vendor_name', 'check_number', 'check_date', 'check_amount'):
        require(invoice[field] == check[field], f'Registers disagree on {field}')
    require(invoice['contract_number'] == projection['contractId'] == 'H25-76-002', 'Contract is not an exact match')
    require(invoice['invoice_num'] == check['invoices_paid'] == payment['invoice'], 'Invoice is not an exact match')
    require(invoice['po_number'] == payment['purchaseOrder'], 'Purchase order does not match')
    require(invoice['office_name'] == 'John H. Stroger Jr, Hospital of Cook County', 'Hospital does not match')
    require(invoice['item_description'] == 'CAPITAL EQUIPMENT', 'Invoice scope does not match')
    require(check['check_number'] == payment['check'] and check['vendor_name'] == payment['payeeAsNamed'], 'Check or payee does not match')
    require(check['check_date'][:10] == payment['date'] and int(check['check_amount']) == payment['amountUsd'], 'Payment date or amount does not match')
    print('Pinned approval and exact one-invoice, one-check join verified')


if __name__ == '__main__':
    verify(Path(sys.argv[1]))
