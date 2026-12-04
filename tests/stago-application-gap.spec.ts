import {test,expect} from '@playwright/test';

test('recovered application connects to exact listing and exposes distinct historical roles',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/#/products?q=TriniCLOT+Lupus+Confirm&country=US');
 const directory=page.getByRole('region',{name:'FDA registration and listing directory',exact:true});
 await directory.getByText(/Referenced FDA decisions \(/).click();
 await directory.getByRole('link',{name:/^K000528 —/}).click();
 await expect(page).toHaveURL(/q=K000528&country=US/);
 const reader=page.getByRole('article',{name:'Recovered decision K000528'});
 await expect(reader).toContainText('Sigma Diagnostics, Inc.');
 await expect(reader).toContainText('TriniCLOT Lupus Confirm');
 await expect(reader).toContainText('Unknown — not established by these records');
 await expect(reader).toContainText('Unresolved');
 await reader.getByText('Audit original FDA decision').click();
 await expect(reader.getByRole('link',{name:'Open original FDA archive (new tab)'})).toHaveAttribute('href','https://www.accessdata.fda.gov/premarket/ftparea/pmn96cur.zip');
 await reader.getByRole('link',{name:'Select exact listing registration-index-0313'}).click();
 await expect(page).toHaveURL(/q=K000528&country=US&at-stago-registration-directory-search=registration-index-0313/);
 await expect(directory.locator('[data-analytical-row]')).toHaveCount(1);
 await expect(directory.locator('[data-analytical-row="registration-index-0313"]')).toContainText('TriniCLOT Lupus Confirm');
 await page.goto('/#/products?q=K895255&country=US');
 await expect(page.getByRole('article',{name:'Recovered decision K895255'})).toHaveCount(0);
 await page.goto('/#/products?q=K000528&country=CA');
 await expect(page.getByRole('article',{name:'Recovered decision K000528'})).toHaveCount(0);
});
