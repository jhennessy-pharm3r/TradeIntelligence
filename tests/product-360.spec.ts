import {test,expect} from '@playwright/test';
test('Product 360 exact FDA and catalogue dossiers reuse source readers and obey jurisdiction',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/#/products?q=K000528&country=US');
 const profile=page.getByRole('region',{name:'Product 360 source dossier'});
 const app=profile.getByRole('article',{name:'FDA application dossier K000528'});
 await expect(app).toContainText('Sigma Diagnostics, Inc.');
 await expect(app).toContainText('TriniCLOT Lupus Confirm');
 await app.getByRole('link',{name:'Open FDA listing combination'}).click();
 const table=page.getByRole('region',{name:'FDA registration and listing directory'});
 await expect(table.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(table.locator('[data-analytical-row="registration-index-0313"]')).toBeVisible();
 await page.goto('/#/products?q=00801&country=VN');
 const ref=profile.getByRole('article',{name:'Catalogue reference dossier 00801'});
 await expect(ref).toContainText('Indexed material observation');
 await expect(ref).not.toContainText('FDA application dossier');
 await page.goto('/#/products?q=K000528&country=CA');
 await expect(profile).toHaveCount(0);
});
