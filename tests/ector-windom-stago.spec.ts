import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`Ector and Windom are distinct source cases at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization?country=US&q=STA%20Compact%20Max');
  const region=page.getByRole('region',{name:'STA Compact Max: Ector County and Windom',exact:true});
  const ector=region.getByRole('article',{name:'Ector County: 2017 board approval'});
  const windom=region.getByRole('article',{name:'Windom: reported capital acquisition'});
  await expect(ector).toContainText('$91,408.00');
  await expect(ector).toContainText('$76,408.00');
  await expect(ector).toContainText('$15,000.00');
  await expect(ector).toContainText('not the amount');
  await expect(ector.getByRole('link',{name:/PDF page 6/})).toHaveAttribute('href',/^https:\/\/www\.mchodessa\.com\/.*#page=6$/);
  await expect(windom).toContainText('$36,927.00 under November in its FY2026');
  await expect(windom).toContainText('repeat the same accounting line');
  await expect(windom.getByRole('list',{name:'Original source documents'}).getByRole('link')).toHaveCount(3);
  await windom.getByRole('link',{name:'Review the Windom record in Product 360'}).press('Enter');
  await expect(page).toHaveURL(/#\/products\?.*q=windom-stago-fy2026/);
  await expect(windom).toBeVisible();
  await expect(ector).toHaveCount(0);
  await page.goBack();
  await expect(ector).toBeVisible();
  await page.goto('/#/products?country=US&q=STA%20Compact%20Max%20Piercing');
  await expect(windom).toBeVisible();
  await expect(ector).toHaveCount(0);
  for(const query of ['country=CA&q=ector-stago-2017','country=US&q=STA%20STAR%20Max','country=US&q=Trinity%20AMAX%20Destiny']){
    await page.goto('/#/organization?'+query);
    await expect(region).toHaveCount(0);
  }
});
