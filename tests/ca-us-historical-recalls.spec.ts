import {test,expect} from '@playwright/test';

for(const width of [320,1440])test('historical Canadian and US recall records align without counting duplicate lots '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const route=(q:string)=>page.goto('/#/'+q);
 await route('products?q=RA-68488');
 const early=page.getByRole('region',{name:'Historical recall comparison RA-68488',exact:true});
 await expect(early.getByText('2 unique lot matches',{exact:false})).toBeVisible();
 await expect(early.getByText(/lists the same two lots under two analyzer-system labels/)).toBeVisible();
 await expect(early.getByRole('article')).toHaveCount(2);
 await expect(early.getByText('Type III',{exact:true})).toBeVisible();
 await expect(early.getByText('Class II',{exact:true})).toBeVisible();
 await expect(early.getByText('Create Date',{exact:true})).toBeVisible();
 await expect(early.getByRole('link',{name:'Open FDA recall record Z-0610-2019'})).toHaveAttribute('href',/169456$/);
 await route('regulation?q=RA-71861');
 const middle=page.getByRole('region',{name:'Historical recall comparison RA-71861',exact:true});
 await expect(middle.getByText('12 unique lot matches',{exact:false})).toBeVisible();
 await expect(middle.getByText(/253655\*/)).toBeVisible();
 await expect(middle.getByRole('article')).toHaveCount(3);
 await expect(middle.getByText('Date Posted',{exact:true})).toHaveCount(2);
 await route('products?country=US&q=Z-0738-2020');
 await expect(middle.getByText('8 unique lot matches',{exact:false})).toBeVisible();
 await expect(middle.getByRole('article')).toHaveCount(1);
 await expect(middle.getByRole('link',{name:'Open Health Canada notice RA-71861'})).toHaveCount(0);
 await route('products?country=CA&q=RA-72725');
 const late=page.getByRole('region',{name:'Historical recall comparison RA-72725',exact:true});
 await expect(late.getByText(/Product reference only/)).toBeVisible();
 await expect(late.getByText(/Individual lots not listed/)).toHaveCount(2);
 await expect(late.getByRole('article')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const q of ['products?q=Z-0611-2019','products?country=US&q=RA-68488','products?country=CA&q=Z-0737-2020','products?record=other&q=RA-68488','evidence?q=RA-68488','products?country=GB&q=RA-68488']){
  await route(q);await expect(page.getByRole('region',{name:/Historical recall comparison RA-/})).toHaveCount(0);
 }
});
