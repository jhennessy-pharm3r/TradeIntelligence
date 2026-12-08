import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';

for(const width of [320,1440])test(`UK same-month category wording preserves trader and label originals at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/trade?country=GB&q=non-electronic%20instruments&at-uk-hmrc-year=2017');
 const r=page.getByRole('region',{name:'UK named company trade listings',exact:true});
 await expect(r.getByText('1 of 1 rows match')).toBeVisible();
 await expect(r.getByText(/Non-electronic instruments and apparatus for physical or chemical analysis/)).toBeVisible();
 await expect(r.getByRole('link',{name:'Original HMRC 2017-12 90278099 · row 5436',exact:true})).toHaveAttribute('href',/importers_2017archive\.zip$/);
 const info=r.getByText('Original HMRC category descriptions',{exact:true});
 await info.press('Enter');
 await expect(r.getByRole('link',{name:'Original HMRC category archive for 2017-12',exact:true})).toHaveAttribute('href',/smka12_2017archive\.zip$/);
 await r.locator('details.analytical-columns summary').press('Enter');
 await r.getByRole('checkbox',{name:'Original description member and line',exact:true}).check();
 await expect(r.getByText('SMKA121712.txt · line 9706',{exact:true})).toBeVisible();
 const pending=page.waitForEvent('download');
 await r.getByRole('button',{name:'Export table JSON',exact:true}).click();
 const v=JSON.parse(await readFile((await(await pending).path())!,'utf8'));
 expect(v.row_count).toBe(1);
 expect(v.filters.scope).toMatchObject({reportDirection:'import',dataYear:'2017',country:'GB'});
 expect(JSON.stringify(v)).toContain('SMKA121712.txt · line 9706');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 await page.goto('/#/trade?country=CA&q=90278099');
 await expect(r).toHaveCount(0);
});
