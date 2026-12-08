import json
from pathlib import Path
import unittest
from replay import SCOPE, approve, replay

HERE=Path(__file__).resolve().parent
ORIGINALS=HERE.parent

class AnvisaEquipmentReceipt(unittest.TestCase):
    def test_receipt_replay(self):
        if not (ORIGINALS/'anvisa.csv').exists() or not (ORIGINALS/'dictionary.pdf').exists():
            self.skipTest('exact originals supplied locally')
        known=json.loads((HERE/'receipt.json').read_text())
        result=replay(ORIGINALS/'anvisa.csv',ORIGINALS/'dictionary.pdf')
        self.assertEqual(result,known)
        self.assertEqual(len(result['registrationRows']),4)
    def test_tuple_and_roles_fail_closed(self):
        for reg,(name,manufacturer,date,line) in SCOPE.items():
            row={"NUMERO_REGISTRO_CADASTRO":reg,"NOME_COMERCIAL":name,
                 "NOME_FABRICANTE":manufacturer,"DT_PUB_REGISTRO_CADASTRO":date,
                 "DETENTOR_REGISTRO_CADASTRO":"STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DIAGNOSTICOS LTDA",
                 "NOME_PAIS_FABRIC":"IRLANDA","NOME_TECNICO":"Instrumento para hemostasia"}
            self.assertEqual(approve(row,line)["registrationNumberAsShown"],reg)
            for patch in ({"NOME_FABRICANTE":"DIAGNOSTICA STAGO SAS"},{"NOME_PAIS_FABRIC":"BRASIL"},
                          {"DETENTOR_REGISTRO_CADASTRO":"CONTRAPARTE NÃO IDENTIFICADA"},{"DT_PUB_REGISTRO_CADASTRO":"01/01/2020"}):
                with self.assertRaises(ValueError):
                    approve({**row,**patch},line)
            with self.assertRaises(ValueError):
                approve(row,line+1)

if __name__=='__main__':
    unittest.main()
