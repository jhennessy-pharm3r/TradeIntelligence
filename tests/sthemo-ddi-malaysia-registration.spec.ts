import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('Malaysian sthemO registrations separate the assay and quality control at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const reg=page.getByRole('region',{name:'sthemO DDi: Malaysian registrations'});
 const safety=page.getByRole('region',{name:'sthemO DDi M safety notice'});
 await page.goto('/#/products?q=sthemo+ddi');
 await expect(reg.getByRole('article')).toHaveCount(2);
 const a=reg.getByRole('article',{name:'Malaysia REF 01234'});
 const b=reg.getByRole('article',{name:'Malaysia REF 01245'});
 await expect(a.getByRole('link',{name:'Open Malaysia registration IVDC2498724-186850'})).toHaveAttribute('href',/id=105945/);
 await expect(b.getByRole('link',{name:'Open Malaysia registration IVDC8147124-187432'})).toHaveAttribute('href',/id=106371/);
 await expect(a.getByText('03607450012347',{exact:true})).toBeVisible();
 await expect(b.getByText('03607450012453',{exact:true})).toBeVisible();
 await expect(a.getByText(/Both repeat the same catalogue reference/)).toBeVisible();
 await expect(b.getByText(/Neither lists an identifier/)).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/products?country=MY&q=IVDC8147124-187432');
 await expect(reg.getByRole('article')).toHaveCount(1);
 await expect(b).toBeVisible();
 await expect(reg.getByRole('link',{name:'European Commission device extract'})).toHaveCount(0);
 await expect(safety).toHaveCount(0);
 await page.goto('/#/products?q=01234');
 await expect(a).toBeVisible();
 await expect(reg.getByRole('article')).toHaveCount(1);
 await expect(safety.getByRole('article')).toHaveCount(2);
 await page.goto('/#/regulation?q=275386');
 await expect(safety).toBeVisible();
 await expect(reg).toHaveCount(0);
 for(const route of ['products?country=US&q=01245','products?country=MY&q=03607450012453','products?q=0124','products?q=275386','products?record=existing&q=01234']){
  await page.goto('/#/'+route);await expect(reg).toHaveCount(0);
 }
});
