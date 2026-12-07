import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
test('shared investigation and Evidence date/access use the same exact cohort',async({page})=>{
 await page.goto('/#/evidence?stago-company=documented%3Aorg-tcoag-de&stago-product=catalogue-ref%3Astago%3A00801');
 const findings=page.getByRole('region',{name:'Public evidence records',exact:true});
 const download=page.getByRole('region',{name:'Download evidence in view'});
 await expect(findings.getByRole('link')).toHaveCount(1);
 await expect(download.getByRole('status')).toHaveText('1 finding available to download.');
 const hash=new URL(page.url()).hash;
 // A date window that excludes all dated records must not broaden the investigation.
 await page.goto('/'+hash+'&at-evidence-window-through=1900-01-01');
 await expect(findings.getByRole('link')).toHaveCount(0);
 await expect(download.getByRole('button',{name:'Download JSON',exact:true})).toBeDisabled();
 await page.goto('/'+hash);
 const saved=page.waitForEvent('download');
 await download.getByRole('button',{name:'Download JSON',exact:true}).click();
 const data=JSON.parse(await readFile(await (await saved).path(),'utf8'));
 expect(data.rows.map((r:{claim_id:string})=>r.claim_id)).toEqual(['partner-tcoag-makes-00801']);
 await expect(findings.getByRole('link')).toHaveCount(1);
});
