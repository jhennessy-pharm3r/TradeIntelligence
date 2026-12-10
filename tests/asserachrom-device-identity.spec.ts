import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('Asserachrom device and decision evidence does not widen the recall at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const region=page.getByRole('region',{name:/Asserachrom HPIA: lot 271288/});
 const details=region.getByText('Compare the device identifier and U.S. decision',{exact:true});
 await page.goto('/#/regulation?q=03607450006155');
 await expect(region.getByRole('article')).toHaveCount(3);
 await details.focus();await details.press('Enter');
 await expect(region.getByRole('link',{name:'European Commission device extract'})).toBeVisible();
 await expect(region.getByRole('link',{name:'U.S. AccessGUDID record'})).toHaveAttribute('href',/di=03607450006155$/);
 await expect(region.getByText(/version\/model field.*catalogue field blank/)).toBeVisible();
 await expect(region.getByRole('link',{name:'FDA decision K003767'})).toHaveAttribute('href',/ID=K003767$/);
 await expect(region.getByText('2001-02-12',{exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/products?country=US&q=00615');
 await expect(region.getByRole('article')).toHaveCount(1);
 if(!await details.evaluate(node=>(node.parentElement as HTMLDetailsElement).open))await details.click();
 await expect(region.getByRole('link',{name:'European Commission device extract'})).toHaveCount(0);
 await expect(region.getByRole('link',{name:'FDA decision K003767'})).toBeVisible();
 for(const country of ['CA','DK']){
  await page.goto('/#/regulation?'+new URLSearchParams({country,q:'271288'}));
  await expect(region.getByRole('article')).toHaveCount(1);
  await expect(details).toHaveCount(0);
 }
 await page.goto('/#/regulation?country=GB&q=271288');
 await expect(region).toHaveCount(0);
 await page.goto('/#/regulation?q=00654');
 await expect(region).toHaveCount(0);
});
