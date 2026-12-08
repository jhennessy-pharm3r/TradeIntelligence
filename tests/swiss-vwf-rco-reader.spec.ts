import {expect,test} from '@playwright/test';
for(const width of [320,1440]) test(`Swiss VWF:RCo record remains separate from FDA counts and other notices at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/regulation?q=01191&country=CH');
  const panel=page.getByRole('region',{name:'Public regulatory notices'});
  const swiss=panel.getByRole('article',{name:'Switzerland · STA VWF:RCo safety notice',exact:true});
  await expect(panel.getByRole('article')).toHaveCount(1);
  for(const datum of ['RC-18-0003','2019-01-28','01191','202469','202470','202473','202474']){
    await expect(swiss).toContainText(datum);
  }
  await expect(swiss).toContainText('does not establish a product withdrawal');
  await swiss.getByText('Audit the Swiss original').press('Enter');
  await expect(swiss.getByRole('link',{name:/Swissmedic-hosted letter/})).toHaveAttribute('href','https://fsca.swissmedic.ch/mep/api/publications/Vk_20190129_02/documents/1#page=1');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await panel.getByRole('link',{name:'Greece',exact:true}).click();
  await expect(swiss).toHaveCount(0);
  await page.goBack();
  await expect(swiss).toBeVisible();
});
