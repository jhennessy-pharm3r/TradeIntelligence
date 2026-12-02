import {expect,test,type Locator} from '@playwright/test';

async function choose(screen:Locator,id:string,date='2026-11-27'){
  await screen.getByLabel('Evidence topic',{exact:true}).selectOption(id);
  await screen.getByLabel('Jurisdiction',{exact:true}).selectOption('US');
  await screen.getByLabel('Scenario scope',{exact:true}).selectOption('hypothetical-ordinary-nonhazardous-device');
  await screen.getByLabel('Scenario date',{exact:true}).fill(date);
}

test('scope is separate from Stago filters and preserves older FDA scenario',async({page})=>{
  await page.goto('/#/regulation?q=00801&country=US');
  const screen=page.getByRole('region',{name:'What does the evidence establish?'});
  await expect(page.getByRole('region',{name:'FDA device role screening'})).toBeVisible();
  await expect(screen.getByLabel('Evidence topic',{exact:true})).toBeHidden();
  await screen.getByText('Open the administrative evidence screen',{exact:true}).click();
  for(const field of ['Evidence topic','Scenario date','Jurisdiction','Scenario scope'])await expect(screen.getByLabel(field,{exact:true})).toHaveValue('');
  await screen.getByRole('button',{name:'Review evidence gaps'}).click();
  await expect(screen.getByRole('heading',{name:'Scenario not assessed'})).toBeVisible();
  await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
  await expect(page).toHaveURL(/#\/regulation\?q=00801&country=US$/);
});

test('FDA references explain registration versus approval and hide stale results on topic or fact change',async({page})=>{
  await page.goto('/#/regulation');
  const screen=page.getByRole('region',{name:'What does the evidence establish?'});
  await screen.getByText('Open the administrative evidence screen',{exact:true}).click();
  await choose(screen,'fda-registration');
  const registry=screen.getByLabel('Separate establishment registration record',{exact:true});
  const claim=screen.getByLabel('Separate source for the hypothetical product-approval claim',{exact:true});
  await registry.selectOption('reported-present');
  await claim.selectOption('different-record');
  const submit=screen.getByRole('button',{name:'Review evidence gaps'});
  await submit.click();
  await expect(screen.getByRole('heading',{name:'Evidence is incomplete'})).toBeVisible();
  await expect(screen.getByText('Establishment registration or an assigned registration number does not denote approval of the establishment or its products.',{exact:true})).toBeVisible();
  await expect(screen.getByRole('link',{name:/21 CFR § 807.39/}).first()).toHaveAttribute('href',/\/on\/2026-11-27\/.*section-807.39$/);
  await claim.selectOption('reported-present');
  await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
  await submit.click();
  await expect(screen.getByRole('heading',{name:'Selected evidence reported available'})).toBeVisible();
  await screen.getByLabel('Evidence topic',{exact:true}).selectOption('fda-udi');
  await expect(screen.getByLabel('Scenario date',{exact:true})).toHaveValue('');
  await expect(screen.getByLabel('Device identifier in the matching AccessGUDID record',{exact:true})).toHaveValue('unknown');
  await expect(screen.getByRole('list',{name:'Selected evidence checks'})).toHaveCount(0);
});

test('mobile CBP screen separates conflicts, different records and unknowns with no external runtime requests',async({page})=>{
  await page.setViewportSize({width:320,height:780});
  const remote:string[]=[];
  page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:4173/'))remote.push(r.url());});
  await page.goto('/#/regulation');
  const screen=page.getByRole('region',{name:'What does the evidence establish?'});
  await screen.getByText('Open the administrative evidence screen',{exact:true}).click();
  await choose(screen,'cbp-invoice');
  await screen.getByLabel('Commercial-invoice item description',{exact:true}).selectOption('different-record');
  await screen.getByLabel('Country of origin as declared on the invoice',{exact:true}).selectOption('conflicting');
  await screen.getByRole('button',{name:'Review evidence gaps'}).click();
  await expect(screen.getByRole('heading',{name:'Resolve conflicting evidence'})).toBeVisible();
  const checks=screen.getByRole('list',{name:'Selected evidence checks'});
  await expect(checks.getByText('Commercial-invoice item description: Only a different kind of record is available',{exact:true})).toBeVisible();
  await expect(checks.getByText('Invoice quantity and the stated unit: Missing / unknown',{exact:true})).toBeVisible();
  await expect(checks.getByText('Country of origin as declared on the invoice: Records conflict',{exact:true})).toBeVisible();
  await expect(checks.getByText('§ 141.86(a)(10)',{exact:false})).toBeVisible();
  await screen.getByText('Topics reserved for specialist review',{exact:true}).click();
  await expect(screen.getByText(/: Not assessed$/)).toHaveCount(7);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(remote).toEqual([]);
});
