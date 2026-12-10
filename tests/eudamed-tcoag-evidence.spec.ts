import {expect,test} from '@playwright/test';
const title='Tcoag device identifiers across registers';
test('links seven exact U.S. device identities without pulling them into country results',async({page})=>{
  await page.goto('/#/products?q=H01000P');
  const panel=page.getByRole('region',{name:title});
  await expect(panel.getByRole('article')).toHaveCount(1);
  await expect(panel.getByText('05391521421029',{exact:false}).first()).toBeVisible();
  await expect(panel.getByRole('link',{name:'Original AccessGUDID record'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=05391521421029');
  for(const q of ['N04000','T1103','T1104','T1201','G05000','M01000']){
    await page.goto('/#/products?q='+q);
    await expect(panel.getByRole('article')).toHaveCount(1);
    await expect(panel.getByRole('link',{name:'Original AccessGUDID record'})).toHaveCount(1);
  }
  for(const hash of ['products?q=H01000P&country=US','products?q=H01000P&country=IE','products?q=H01000P&record=gudid-05391521421029','products?q=T1106','products','evidence?q=H01000P']){
    await page.goto('/#/'+hash);
    await expect(panel).toHaveCount(0);
  }
});
test('shows both records for one Tcoag DI without duplicating devices',async({page})=>{
  await page.goto('/#/products?q=58878');
  const panel=page.getByRole('region',{name:title});
  await expect(panel.getByText(/69 rows.*61 distinct.*Eight identifiers/)).toBeVisible();
  const device=panel.getByRole('article',{name:'Tcoag device 05391521421821'});
  await expect(device.getByText(/Two EUDAMED records/)).toBeVisible();
  await expect(device.getByText(/B-05391521421821/)).toBeVisible();
  await expect(device.getByText(/53915214QUARKPM/)).toBeVisible();
  await expect(device.getByText(/Source row ID:/)).toHaveCount(2);
  await expect(device.getByRole('link',{name:'Original AccessGUDID record'})).toHaveCount(0);
  await panel.getByText('How to read this comparison').click();
  await expect(panel.getByText(/does not by itself prove/)).toBeVisible();
  await page.goto('/#/products?q=tcoag%20eudamed');
  await expect(panel.getByRole('article')).toHaveCount(15);
  await expect(panel.getByRole('link',{name:'Original AccessGUDID record'})).toHaveCount(7);
});
