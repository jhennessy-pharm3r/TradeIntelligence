import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`UIC award and separate University of Illinois filings at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization?country=US&q=VLH421');
  const region=page.getByRole('region',{name:'University of Illinois: Stago procurement',exact:true});
  await expect(region).toContainText('2 STAR Max analyzers');
  await expect(region).toContainText('not a purchase of two analyzers');
  await expect(region).toContainText('Estimated award amount');
  await expect(region).toContainText('$1,500,000.00');
  await expect(region).not.toContainText('CN-00053316');
  await expect(region.getByRole('link',{name:/Illinois Higher Ed Bulletin/})).toHaveAttribute('href','https://www.procure.stateuniv.state.il.us/viewNotice.cfm?backCT=1&i=UIC&p=VLH421');
  await region.getByRole('link',{name:'Review the named model in Product 360'}).press('Enter');
  await expect(page).toHaveURL(/#\/products\?.*q=VLH421/);
  await expect(region).toContainText('2 STAR Max analyzers');
  await expect(region.getByRole('list',{name:'Exact University of Illinois System filing rows'})).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/#\/organization\?.*q=VLH421/);
  await region.getByRole('link',{name:'Compare the separate University of Illinois System filings'}).press('Enter');
  const filings=region.getByRole('list',{name:'Exact University of Illinois System filing rows'});
  await expect(filings.getByRole('listitem')).toHaveCount(9);
  await expect(filings).toContainText('CN-00053316');
  await expect(filings).toContainText('P2167443');
  await expect(filings).toContainText('P3049142');
  await expect(region).toContainText('These rows are not joined to VLH421');

  await page.goto('/#/organization?country=US&q=CN-00053316');
  await expect(filings.getByRole('listitem')).toHaveCount(1);
  await expect(region.getByRole('heading',{name:/VLH421/})).toHaveCount(0);
  await page.goto('/#/products?country=US&q=STAR%20Max');
  await expect(region).toBeVisible();
  await page.goto('/#/products?country=US&q=STA%20Compact%20Max');
  await expect(region).toHaveCount(0);
  await page.goto('/#/organization?country=CA&q=VLH421');
  await expect(region).toHaveCount(0);
});
