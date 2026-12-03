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

for(const width of [320,1440])test('exact historical FEI link navigates both directions without asserting a site '+width,async({page,context})=>{await page.setViewportSize({width,height:900});await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());const fei='2245451';await page.goto('/#/organization?country=US&record=fda-facility-'+fei);const panel=page.getByRole('region',{name:'Historical FDA trade observations'});await expect(panel).toContainText('57 FDA line observations');await panel.getByRole('link',{name:/Explore historical FDA activity/}).press('Enter');await expect(page).toHaveURL(/at-stago-history-fei=2245451/);const h=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities'});await expect(h.getByLabel('Reported manufacturer FEI',{exact:true})).toHaveValue(fei);await expect(h).toContainText('57');const opener=h.getByRole('region',{name:'Selected FEI source links'}).getByRole('link',{name:'Open FDA facility record ↗'});await opener.press('Enter');await expect(panel).toBeVisible();await page.goBack();await expect(opener).toBeFocused();expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);await h.getByLabel('Reported manufacturer FEI',{exact:true}).selectOption('3005261996');const links=h.getByRole('region',{name:'Selected FEI source links'});await expect(links).toContainText('No exact reader in the checked weekly FEI cohort');await expect(links.getByRole('link')).toHaveCount(0);});
