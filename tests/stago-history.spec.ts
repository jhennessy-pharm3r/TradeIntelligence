import {test,expect} from '@playwright/test';
test('reviewed upstream historical activity is separate from canonical refusal records',async({page})=>{
 await page.goto('/#/trade');
 const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});
 await expect(h).toContainText('13,239');await expect(h).toContainText('2,257');
 await h.getByRole('combobox',{name:'Reported origin',exact:true}).selectOption('FR');
 await expect(page).toHaveURL(/at-stago-history-origin=FR/);
 await expect(h.locator('.history-table tbody tr').first()).toContainText('France');
 await h.getByRole('button',{name:'Reset historical filters'}).click();await expect(h).toContainText('13,239');
 await h.getByText('Source coverage and duplicate reconciliation').click();await expect(h).toContainText('15,461');await expect(h).toContainText('2026-11');
});
