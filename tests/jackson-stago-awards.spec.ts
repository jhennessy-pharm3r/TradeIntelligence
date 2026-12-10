import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('Jackson service and reagent award rows retain their source boundaries '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/organization?country=US&q=Jackson%20Health%20System');
 const section=page.getByRole('region',{name:'Jackson Health System: Stago procurement awards',exact:true});
 await expect(section.getByRole('article')).toHaveCount(5);
 const row=section.getByRole('article',{name:'GPO-24-24674-KYD',exact:true});
 await expect(row.getByText('$43,284',{exact:true})).toHaveCount(1);
 await expect(row.getByText('100933606, 300422334',{exact:true})).toBeVisible();
 await expect(row.getByText('9/17/2024',{exact:true})).toBeVisible();
 await expect(row.getByText(/Both purchase-order numbers belong to this one report row/)).toBeVisible();
 await expect(section.getByText(/The report names Jackson Main Medical Center/)).toHaveCount(2);
 await row.getByRole('link',{name:'Review the equipment names in Product 360'}).click();
 await expect(section.getByRole('article')).toHaveCount(1);
 await expect(row.getByText(/STAR MAX and STA Compact Max/)).toBeVisible();
 await page.goBack();await expect(section.getByRole('article')).toHaveCount(5);
 await page.goto('/#/organization?country=US&q=300422334');await expect(section.getByRole('article')).toHaveCount(1);
 await expect(row).toBeVisible();
 for(const hash of ['/products?country=US&q=GPO-25-23091-PR','/organization?country=CA&q=Jackson%20Health%20System','/trade?country=US&q=Jackson%20Health%20System','/products?country=US&q=30042233']){
  await page.goto('/#'+hash);await expect(section).toHaveCount(0);
 }
});
