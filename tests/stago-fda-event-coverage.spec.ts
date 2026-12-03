import {expect,test} from '@playwright/test';
for(const width of [320,1440])test('source coverage separates recall/enforcement and opens existing verified facility '+width,async({page,context})=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto('/#/organization?country=US');
 const panel=page.getByRole('region',{name:'FDA recall and enforcement history'});
 await expect(panel).toContainText('7 verified product recall records');
 await panel.getByText('Source coverage and outstanding research',{exact:true}).click();
 await expect(panel.getByText('Upstream FDA device recall records',{exact:true})).toBeVisible();
 await expect(panel.locator('dd')).toHaveText(['43','27','27','36','20']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 const opener=panel.getByRole('link',{name:/View verified recall and enforcement details/});
 await opener.focus();await expect(opener).toBeFocused();await opener.press('Enter');
 await expect(page).toHaveURL(/record=fda-facility-2245451$/);
 await expect(page.getByRole('region',{name:'FDA device recall records for this FEI'})).toBeVisible();
 await expect(panel).toHaveCount(0);
 await page.goBack();await expect(panel).toBeVisible();await expect(opener).toBeFocused();
 await page.goto('/#/organization?country=FR');await expect(panel).toHaveCount(0);
});
