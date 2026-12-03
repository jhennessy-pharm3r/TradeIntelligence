import {expect,test} from '@playwright/test';

test('Bray supporting evidence deduplicates planning layers and keeps the grant date distinct',async({page,context})=>{
  const external:string[]=[];
  const resources:string[]=[];
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1'){resources.push(url.pathname);return r.continue();}
    external.push(url.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:920});
  await page.goto('/#/organization?q=Tcoag&country=IE');
  const reader=page.getByRole('region',{name:'Bray business address and planning history'});
  await expect(reader).toHaveCount(0);
  const opener=page.getByRole('region',{name:'Findings you can verify'}).getByRole('link',{name:/Tcoag Ireland Limited: group company formed/});
  await opener.focus();
  await opener.press('Enter');
  await expect(reader).toBeVisible();
  await expect(reader.getByRole('region',{name:'Wicklow planning case 20/59'})).toHaveCount(1);
  await expect(reader).toContainText('Conditional, 2020-03-11');
  await expect(reader).toContainText('Grant date in national register2020-06-10');
  await expect(reader).toContainText('Expiry date in national register2025-06-09');
  await expect(reader).toContainText('One case appears in both the national points and sites layers');
  await expect(reader).toContainText('IDA Business Park, Southern Cross Road, Irishtown');
  await expect(reader).not.toContainText('Company-reported trading address');
  await expect(reader).toContainText('or a link to any FDA facility or imports.');
  const audit=reader.getByText('Audit the Bray address sources',{exact:true});
  await audit.focus();
  await audit.press('Enter');
  await expect(reader.getByRole('link',{name:/Council received register, page 15/})).toHaveAttribute('href',/#page=15$/);
  await expect(reader.getByRole('link',{name:/Council granted register, page 7/})).toHaveAttribute('href',/#page=7$/);
  await expect(reader).toContainText('Object 374335');
  await expect(reader).toContainText('Object 497956');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(reader).toHaveCount(0);
  expect(external).toEqual([]);
  expect(resources.some(url=>/\.(pdf|zip|csv)$|runtime\.json/.test(url))).toBeFalsy();
  const appBundle=resources.find(url=>url.startsWith('/assets/')&&url.endsWith('.js'));
  expect(appBundle).toBeDefined();
  const compiled=await (await page.request.get(appBundle!)).text();
  expect(compiled).not.toMatch(/tcoag\.com\/disclaimer/i);
});

test('Bray evidence does not attach to the transaction or either FDA FEI',async({page})=>{
  const reader=page.getByRole('region',{name:'Bray business address and planning history'});
  for(const url of ['/#/organization?record=org-trinity-coagulation-assets',
                    '/#/organization?country=US&record=fda-facility-3008386529',
                    '/#/organization?country=US&record=fda-facility-3009022753',
                    '/#/evidence?q=Tcoag&country=IE&record=org-tcoag-ie']){
    await page.goto(url);
    await expect(page.getByRole('heading',{name:/Loading/})).toHaveCount(0);
    await expect(reader).toHaveCount(0);
  }
});
