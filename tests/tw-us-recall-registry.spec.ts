import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('Taiwan register supplement and U.S. exact identifier links stay scoped '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products?country=TW&q='+encodeURIComponent('衛部醫器輸字第039044號')+'&tw-register=snapshot');
 const extra=page.getByRole('region',{name:'Taiwan FDA: December 10 licence update',exact:true});
 await expect(extra).toContainText('61 licence keys across 121 rows');
 await expect(extra).toContainText('105329 and 105330');
 await expect(extra).toContainText('No exact match for this licence in the older UDI snapshot');
 await expect(page.getByText(/No selected licence matches this search/)).toHaveCount(0);
 await page.goto('/#/regulation?country=US&q=Z-0737-2020');
 const article=page.getByRole('article',{name:'FDA Z-0737-2020',exact:true});
 await article.getByText('Check the U.S. device label record',{exact:true}).click();
 const action=article.getByRole('link',{name:'Open the matching Taiwan UDI record'});
 await expect(action).toHaveAttribute('href',/#\/products\?q=13607450006756&country=TW&tw-register=snapshot/);
 await action.click();
 const tw=page.getByRole('region',{name:'Taiwan FDA: Stago licence and device snapshot',exact:true});
 await expect(tw.getByRole('link',{name:'Matching U.S. registry identifier',exact:true}).first()).toBeVisible();
 await expect(tw.locator('a[href="https://accessgudid.nlm.nih.gov/devices/13607450006756"]')).toHaveCount(1);
 await expect(extra).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await expect(tw.locator('a[href="#/regulation?q=Z-0737-2020&country=US"]')).toHaveCount(1);
 await tw.locator('a[href="#/regulation?q=Z-0737-2020&country=US"]').click();
 await expect(article).toBeVisible();
 await page.goBack();
 await expect(tw).toBeVisible();
 for(const q of ['products?country=US&q=039044','products?country=TW&q=0390&tw-register=snapshot','products?country=TW&q=13607450006756&record=other&tw-register=snapshot','evidence?country=TW&q=039044&tw-register=snapshot']){
  await page.goto('/#/'+q);
  await expect(extra).toHaveCount(0);
 }
});
