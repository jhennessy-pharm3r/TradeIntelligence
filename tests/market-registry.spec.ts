import {test,expect} from '@playwright/test';
test('NDC registry reference is separate from the import cohort and supports exact product detail',async({page})=>{
 await page.goto('/#/market?view=registry');const metrics=page.getByRole('region',{name:'Registry metrics'});
 await expect(metrics).toContainText('30,433');await expect(metrics).toContainText('138,687');
 await page.getByRole('textbox',{name:'Product, labeler, ingredient or identifier'}).fill('57821-009');
 await page.getByRole('button',{name:'57821-009',exact:true}).click();
 await expect(page.getByRole('region',{name:/57821-009/})).toContainText('not a verified manufacturer relationship');
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Export matching NDC records'}).click();expect((await dl).suggestedFilename()).toBe('pharm3r-ndc-reference.csv');
 await page.goto('/#/market?view=registry&fei=3009530424');await expect(page.getByText('Name-only candidate FEI 3009530424',{exact:true})).toBeVisible();await expect(page.getByRole('region',{name:'Registry metrics'})).toContainText('30,433');
});
