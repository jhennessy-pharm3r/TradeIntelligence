import {expect,test} from '@playwright/test';

test('SDS bibliography is offline and never presented as an individual document or company finding',async({page,context})=>{
  const external:string[]=[];
  await context.route('**/*',r=>{const url=new URL(r.request().url());if(url.hostname==='127.0.0.1')return r.continue();external.push(url.href);return r.abort();});
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/evidence');
  const scope=page.getByRole('region',{name:'Safety Data Sheet source coverage'});
  await expect(scope.getByText(/118 pointer rows across 73 unique reference strings/)).toBeVisible();
  await expect(scope.getByText(/0 individual SDS originals verified/)).toBeVisible();
  await expect(scope.getByText(/45 exact reference strings appear in both indexes/)).toBeVisible();
  await expect(scope.getByText(/8 pointers carry a literal US suffix/)).toBeVisible();
  await expect(scope.getByText(/Observed HTTP 503 for 6 of 6 public lookup attempts from this environment/)).toBeVisible();
  await expect(scope.getByText(/outside the company findings count/)).toBeVisible();
  const stago=scope.getByRole('article',{name:'Stago SDS index',exact:true});
  const biocytex=scope.getByRole('article',{name:'BioCytex SDS index',exact:true});
  await expect(stago.getByText('2025-12-16',{exact:true})).toBeVisible();
  await expect(biocytex.getByText('2023-04-27',{exact:true})).toBeVisible();
  await expect(stago.getByText('Not asserted',{exact:true})).toBeVisible();
  await expect(stago.getByText('63 total (page 1: 49; page 2: 14)',{exact:true})).toBeVisible();
  await expect(biocytex.getByText('55 total (page 1: 44; page 2: 11)',{exact:true})).toBeVisible();
  await stago.getByText('Show index fingerprint',{exact:true}).click();
  await expect(stago.locator('code')).toHaveText('897b18c9770c28064f4f87dcfbcce4d1348d9d0037c210c864707f9e085dd1bc');
  await expect(stago.getByRole('link')).toHaveAttribute('target','_blank');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel('Search published evidence').fill('00741');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await expect(scope).toHaveCount(0);
  await page.goBack();
  await expect(scope).toBeVisible();
  expect(external).toEqual([]);
});


test('the packaged SDS reader omits repository-only portal probes and lookup identifiers',async({page})=>{
  await page.goto('/#/evidence');
  await expect(page.getByRole('region',{name:'Safety Data Sheet source coverage'})).toBeVisible();
  const script=await page.locator('script[type="module"][src]').getAttribute('src');
  if(!script)throw Error('Built script not found');
  const response=await page.request.get(new URL(script,page.url()).href);
  expect(response.ok()).toBe(true);
  const js=await response.text();
  for(const marker of ['countrySelection','portalSha256','individualOriginalVerified','tx_sanotices_pi1','mypersonal.stago.com','service-unavailable','catalogue_reference','stago-corporate-catalogue-2024-05']){
    expect(js).not.toContain(marker);
  }
  // Detect standalone catalogue identifier tokens. The audited numeric
  // map geometry can have the same digits inside a longitude or latitude.
  const restrictedRef=/(?<![A-Za-z0-9])(?<!\d\.)(?:00973|00975)(?![A-Za-z0-9]|\.\d)/;
  expect('REF 00973.').toMatch(restrictedRef);
  expect('Coordinates [16.200975, 1.00973, 00975.2]').not.toMatch(restrictedRef);
  // #301 admits these three exact proprietary-name labels from a separate
  // pinned public FDA listing export. They are not SDS identifiers or evidence.
  const allowedLabels=['STA Cleaner Solution (00973)','STA - Cleaner Solution (00973)','STA - Desorb U (00975)'];
  let outsideListing=js;
  for(const value of allowedLabels){
    const label=JSON.stringify(value);
    const plain=JSON.stringify("label")+":"+label;
    // Cover object expressions and Vite's escaped JSON.parse representation.
    const forms=[`label:${label}`,plain,JSON.stringify(plain).slice(1,-1)];
    const matchingForms=forms.filter(form=>outsideListing.includes(form));
    expect(matchingForms).toHaveLength(1);
    const field=matchingForms[0];
    expect(outsideListing.split(field).length-1).toBe(1);
    outsideListing=outsideListing.replace(field,'[reviewed listing label]');
  }
  expect(outsideListing).not.toMatch(restrictedRef);
});
