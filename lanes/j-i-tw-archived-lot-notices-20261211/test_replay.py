import unittest

from replay import DI, IMPORTER, colombia, de_ddi, de_vwf

D17='April / May xxth 2017 RC-17-0001 (REF. 00239) ; LOT 114710(RE)'
D25='September 05th 2025 RC-25-0036 '+ ' '.join(
    f'(01){DI}(11)240630(17)250930 (10){lot}(241)00662' for lot in ['271330','271410'])
CO='RDR1705-6 00239 114710(RE) INVIMA 2012RD-0002300 Nombre importador: '+ IMPORTER +  ' NOMBRE DEL FABRICANTE DIAGNOSTICA STAGO S.A.S FECHA DE NOTIFICACION 05/05/2017'
INDEX='RDR1705-6 ASSERACHROM INVIMA 2012RD-0002300\n VWF:CB ANSM CERRADO'


class Boundaries(unittest.TestCase):
    def test_template_cannot_supply_an_exact_letter_date(self):
        self.assertIsNone(de_vwf(D17)['exactLetterDate'])
        with self.assertRaisesRegex(ValueError,'template'):
            de_vwf(D17.replace('April / May xxth 2017','April 5th 2017'))

    def test_older_ddi_lots_cannot_be_replaced_by_newer_lots(self):
        self.assertEqual(de_ddi(D25)['lots'],['271330','271410'])
        with self.assertRaisesRegex(ValueError,'exact DI, REF or lot'):
            de_ddi(D25.replace('271410','273230'))

    def test_invima_role_and_alert_status_are_not_registration_status(self):
        row=colombia(CO,INDEX,'13 DE MAYO DE 2019')
        self.assertEqual(row['importerAsNamedInNotice'],IMPORTER)
        self.assertEqual(row['alertStatusAsFiled'],'CERRADO')
        self.assertNotIn('registrationStatus',row)
        for bad in (INDEX.replace('CERRADO','ABIERTO'),INDEX.replace('RDR1705-6','RDR1705-7')):
            with self.assertRaisesRegex(ValueError,'consolidated index'):
                colombia(CO,bad,'13 DE MAYO DE 2019')
