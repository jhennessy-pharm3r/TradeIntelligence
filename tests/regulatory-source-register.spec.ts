import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [320,1440])test('source coverage from the production route at '+width,async({page,context},testInfo)=>{
 await page.setViewportSize({width,height:900});
 const requests:string[]=[],errors:string[]=[];
 page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/#/regulatory-sources');
 const register=page.getByRole('region',{name:'Regulatory source coverage',exact:true});
 await expect(register.getByRole('status')).toHaveText('38 of 38 selected public sources shown.');
 const sourceRoute=page.url(), baseline=[...requests];
 await context.setOffline(true);
 await register.getByLabel('Source jurisdiction').selectOption('CA');
 await expect(register.getByRole('status')).toHaveText('4 of 38 selected public sources shown.');
 await register.getByText('Coverage matrix · jurisdiction × authority × topic',{exact:true}).press('Enter');
 const matrix=register.getByRole('table',{name:'Selected source slices by coverage state'});
 await expect(matrix.locator('tbody tr')).toHaveCount(4);
 const sourceTable=register.getByRole('table',{name:'Public regulatory source and gap register'});
 await expect(sourceTable.locator('tbody tr')).toHaveCount(4);
 if(width===320){
  for(const table of [matrix,sourceTable]){
   const row=table.locator('tbody tr').first();
   const cells=row.locator('th,td');
   const bounds=await cells.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,bottom:r.bottom};}));
   expect(bounds.length).toBe(3);
   expect(bounds[1].y).toBeGreaterThanOrEqual(bounds[0].bottom-1);
   expect(bounds[2].y).toBeGreaterThanOrEqual(bounds[1].bottom-1);
   for(const cell of bounds)expect(cell.w).toBeGreaterThan(170);
   expect(Math.max(...bounds.map(cell=>cell.w))-Math.min(...bounds.map(cell=>cell.w))).toBeLessThan(1);
   expect(Math.abs(bounds[0].x-bounds[2].x)).toBeLessThan(1);
   await expect(cells.nth(1).locator('.reg-source-cell-label')).toBeVisible();
  }
 }else{
  const bounds=await sourceTable.locator('tbody tr').first().locator('th,td').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().y));
  expect(Math.max(...bounds)-Math.min(...bounds)).toBeLessThan(1);
 }
 await register.screenshot({path:testInfo.outputPath('regulatory-coverage-canada-'+width+'.png')});
 const opener=register.getByRole('button',{name:'Read Health Canada MDALL product listing',exact:true});
 await opener.press('Enter');
 const heading=register.getByRole('heading',{name:'Health Canada MDALL product listing',exact:true});
 await expect(heading).toBeFocused();
 const evidence=register.getByRole('article',{name:'Health Canada MDALL product listing',exact:true});
 await expect(evidence).toContainText('No MDEL, current authorization or cross-market identity.');
 await expect(evidence.getByRole('link',{name:'Official source (new tab)'})).toHaveAttribute('rel','noreferrer');
 await expect(evidence.getByRole('link',{name:'Project review receipt (new tab)'})).toHaveAttribute('href','https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/182a7ebe58d504f4bd8e9edd427e37a5527e88cc/lanes/d-j-ca-mdall-canonical/admission.json');
 await evidence.screenshot({path:testInfo.outputPath('regulatory-source-detail-'+width+'.png')});
 await heading.press('Escape');
 await expect(opener).toBeFocused();
 const tariff=register.getByRole('button',{name:'Read CBSA Canadian Customs Tariff',exact:true});
 await tariff.press('Enter');
 const tariffDetail=register.getByRole('article',{name:'CBSA Canadian Customs Tariff',exact:true});
 await expect(tariffDetail.getByRole('link',{name:'Project review receipt (new tab)'})).toHaveAttribute('href','https://github.com/jhennessy-pharm3r/TradeIntelligence/blob/dc2a856e39ecb33ab924169a4f2bae4c5c327846/lanes/i-regulatory-catalogue-expansion/receipt.json');
 await tariffDetail.getByRole('button',{name:'Close source details'}).press('Enter');
 await expect(tariff).toBeFocused();
 const [file]=await Promise.all([page.waitForEvent('download'),register.getByRole('button',{name:'Download source JSON'}).press('Enter')]);
 const payload=JSON.parse(readFileSync((await file.path())!,'utf8'));
 expect(payload.sources.map((r:{id:string})=>r.id)).toEqual(['ca-customs-tariff','ca-licence-reference','ca-mdall','ca-mdel-index']);
 expect(payload.sources.every((r:{effectiveFrom:string|null;receipt_url:string})=>r.effectiveFrom===null&&/\/blob\/[a-f0-9]{40}\//.test(r.receipt_url))).toBe(true);
 const [csvFile]=await Promise.all([page.waitForEvent('download'),register.getByRole('button',{name:'Download source CSV'}).press('Enter')]);
 const csv=readFileSync((await csvFile.path())!,'utf8');
 expect(csv.trimEnd().split('\r\n')).toHaveLength(payload.sources.length+1);
 for(const row of payload.sources)expect(csv).toContain('"'+row.receipt_url+'"');
 const input=register.getByLabel('Search public source metadata');
 await input.fill('PRIVATE-SENTINEL-WITH-NO-REVIEWED-MATCH');
 await expect(register.getByText(/No reviewed sources match/)).toBeVisible();
 await expect(register.getByRole('button',{name:'Download source CSV'})).toBeDisabled();
 await register.getByRole('button',{name:'Clear source filters'}).press('Enter');
 await expect(register.getByRole('status')).toHaveText('38 of 38 selected public sources shown.');
 await register.getByLabel('Source jurisdiction').selectOption('AU');
 await expect(register.getByRole('status')).toHaveText('1 of 38 selected public sources shown.');
 await expect(register.getByRole('button',{name:'Read Australian Border Force Working Tariff',exact:true})).toBeVisible();
 await register.screenshot({path:testInfo.outputPath('regulatory-coverage-australia-'+width+'.png')});
 await register.getByRole('button',{name:'Clear source filters'}).press('Enter');
 expect(page.url()).toBe(sourceRoute);
 expect(requests).toEqual(baseline);
 expect(errors).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
