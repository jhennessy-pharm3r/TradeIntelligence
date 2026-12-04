import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

// Retired generic packaging examples remain tested as offline research in
// material-assessment.test.mjs. These browser checks assert the opposite scope
// at the public boundary and preserve offline Stago-only evidence/export access.
for(const width of [320,1440])test('material workspace excludes generic examples and preserves Stago evidence offline '+width,async({page,context},info)=>{
  await page.setViewportSize({width,height:900});
  const requests:string[]=[],errors:string[]=[];
  page.on('request',req=>requests.push(req.url()));page.on('pageerror',err=>errors.push(err.message));
  await page.goto('/#/material-assessment');
  await expect(page.getByRole('heading',{name:'Investigate Stago material evidence',exact:true})).toBeVisible();
  const reader=page.getByRole('region',{name:'Reagent material identity and association'});
  await expect(reader.getByRole('status').first()).toContainText('17 of 17');
  await expect(page.getByRole('table',{name:'Public material evidence',exact:true})).toHaveCount(0);
  await expect(page.getByRole('table',{name:'Material by evidence jurisdiction'})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Download material JSON',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Download material CSV',exact:true})).toHaveCount(0);
  await expect(page.getByText('Corrugated cardboard',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Polyethylene terephthalate',{exact:true})).toHaveCount(0);
  await expect(page.locator('input[type="file"]')).toHaveCount(0);
  const baseline=[...requests];
  await context.setOffline(true);
  await reader.getByLabel('Reagent association role').selectOption('analyte');
  await expect(reader.getByRole('status').first()).toContainText('2 of 17');
  const [file]=await Promise.all([page.waitForEvent('download'),reader.getByRole('button',{name:'Download reagent JSON'}).click()]);
  const data=JSON.parse(readFileSync((await file.path())!,'utf8'));
  expect(data.row_count).toBe(2);
  expect(data.rows.every((r:{association_role:string;regulatory_assessment:string})=>r.association_role==='analyte'&&r.regulatory_assessment==='not-assessed')).toBe(true);
  await page.screenshot({path:info.outputPath('stago-material-workspace-'+width+'.png'),fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(requests).toEqual(baseline);expect(errors).toEqual([]);
});
test('public build contains no generic material fixture or scenario schema',()=>{
  const manifest=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
  for(const path of Object.keys(manifest.assets)){
    const content=readFileSync('dist/'+path,'utf8');
    for(const marker of ['uk-defra-ordinary-packaging-examples','ordinary-packaging-material-examples.v1','public-material-evidence.v1'])expect(content, path+' must exclude '+marker).not.toContain(marker);
  }
});
