import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('Jackson service and reagent award rows retain their source boundaries '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/organization?country=US&q=Jackson%20Health%20System');
 const section=page.getByRole('region',{name:'Jackson Health System: Stago procurement records',exact:true});
 await expect(section.getByRole('article')).toHaveCount(11);
 const row=section.getByRole('article',{name:'GPO-24-24674-KYD',exact:true});
 await expect(row.getByText('$43,284',{exact:true})).toHaveCount(1);
 await expect(row.getByText('100933606, 300422334',{exact:true})).toBeVisible();
 await expect(row.getByText('9/17/2024',{exact:true})).toBeVisible();
 await expect(row.getByText(/Both purchase-order numbers belong to this one report row/)).toBeVisible();
 await expect(section.getByText(/The report names Jackson Main Medical Center/)).toHaveCount(3);
 await row.getByRole('link',{name:'Review the equipment names in Product 360'}).click();
 await expect(section.getByRole('article')).toHaveCount(1);
 await expect(row.getByText(/STAR MAX and STA Compact Max/)).toBeVisible();
 await page.goBack();await expect(section.getByRole('article')).toHaveCount(11);
 await page.goto('/#/organization?country=US&q=300422334');await expect(section.getByRole('article')).toHaveCount(1);
 await expect(row).toBeVisible();
 await page.goto('/#/organization?country=US&q=GPO-24-23064-GP');
 const repeated=section.getByRole('article',{name:/^GPO-24-23064-GP/});
 await expect(repeated).toHaveCount(2);
 await expect(section.getByText(/2 report rows across 1 distinct project number/)).toBeVisible();
 await expect(repeated.nth(0)).toContainText('$176,475');
 await expect(repeated.nth(1)).toContainText('$303,168');
 await expect(section.getByText(/Do not add the values/)).toBeVisible();
 await page.goto('/#/organization?country=US&q=GPO-23-22822-PR');
 await expect(section.getByText('Not a column in this report',{exact:true})).toHaveCount(2);
 await expect(section.getByText(/April 1 - May 31, 2023/)).toBeVisible();
 await page.goto('/#/products?country=US&q=Jackson%20Health%20System');
 await expect(section.getByRole('article')).toHaveCount(4);
 for(const hash of ['/products?country=US&q=GPO-25-23091-PR','/organization?country=CA&q=Jackson%20Health%20System','/trade?country=US&q=Jackson%20Health%20System','/products?country=US&q=30042233']){
  await page.goto('/#'+hash);await expect(section).toHaveCount(0);
 }
});
