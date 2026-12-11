import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('historical D-Di kit and named analyzers retain exact roles and keyboard return '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const route=(q:string,country='US',w='products')=>page.goto('/#/'+w+'?q='+q+'&country='+country);
 const historical=page.getByRole('region',{name:'Historical FDA decision K964728',exact:true});
 await route('K964728');
 const kit=historical.getByRole('region',{name:'Analyzers named in the 1997 test kit filing'});
 const staLink=kit.getByRole('link',{name:'STA full-size model (K942117)'});
 const compactLink=kit.getByRole('link',{name:'STA Compact model (K961579)'});
 await expect(kit.getByRole('link',{name:/Open the original filing/})).toHaveAttribute('href',/K964728\.pdf#page=4$/);
 await staLink.press('Enter');
 const sta=page.getByRole('region',{name:'Historical FDA analyzer decision K942117'});
 await expect(sta.getByRole('heading',{name:'Historical FDA analyzer decision K942117'})).toBeFocused();
 await expect(sta).toContainText('1995-02-01');
 await expect(sta).toContainText('do not prove current compatibility');
 const cited=sta.getByRole('list',{name:'Historical filings that name K942117'});
 await expect(cited.getByRole('link')).toHaveCount(3);
 const control=cited.getByRole('link',{name:/K962674: STA/});
 await control.press('Enter');
 await expect(page.getByRole('heading',{name:'Historical FDA decision K962674'})).toBeFocused();
 await page.goBack(); await expect(control).toBeFocused();
 await page.goBack(); await expect(staLink).toBeFocused();
 await compactLink.press('Enter');
 const compact=page.getByRole('region',{name:'Historical FDA analyzer decision K961579'});
 await expect(compact.getByRole('heading',{name:'Historical FDA analyzer decision K961579'})).toBeFocused();
 await expect(compact).toContainText('1996-07-10');
 const links=compact.getByRole('list',{name:'Historical filings that name K961579'}).getByRole('link');
 await expect(links).toHaveText(['K964718: STA D-DI CALIBRATOR KIT','K964728: STA-LIATEST D-DI TEST KIT']);
 await links.last().press('Enter');
 await expect(historical.getByRole('heading',{name:'Historical FDA decision K964728'})).toBeFocused();
 await expect(historical.getByRole('link',{name:'FDA recall Z-0205-2026'})).toBeVisible();
 await page.goBack(); await expect(links.last()).toBeFocused();
 for(const [q,c,w] of [['K942117','CA','products'],['K961579','US','regulation'],['K942','US','products']]){
  await route(q,c,w);
  await expect(page.getByRole('region',{name:/Historical FDA analyzer decision K/})).toHaveCount(0);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
