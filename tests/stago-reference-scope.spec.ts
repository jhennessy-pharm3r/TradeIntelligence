import {expect,test} from '@playwright/test';

const routes=[
  ['#/tariffs','Tariff reference retired'],
  ['#/tariffs?q=unrelated-sentinel&code=2918.99.3000','Tariff reference retired'],
  ['#/tariff-reference?edition=2025HTSRev32&code=9018113000','Tariff reference retired'],
  ['#/trade?at-atlas-layer=national-context&country=US','National trade context retired'],
  ['#/overview?at-atlas-layer=national-context&at-atlas-layer=filed-address','National trade context retired'],
  ['#/organization?at-atlas-layer=national-context&at-atlas-view=workspace','National trade context retired'],
] as const;
for(const width of [320,1440])test('retired standalone tariff and aggregate routes fail closed at '+width+'px',async({page},info)=>{
  await page.setViewportSize({width,height:900});
  const requests:string[]=[];page.on('request',r=>requests.push(new URL(r.url()).pathname));
  for(const [route,title] of routes){
    requests.length=0;
    await page.goto('/'+route);await page.reload();
    const main=page.locator('main');
    await expect(main.getByRole('heading',{name:title,level:1})).toBeVisible();
    await expect(main.getByRole('search')).toHaveCount(0);
    await expect(main.getByRole('table')).toHaveCount(0);
    await expect(main.getByRole('button',{name:/download|export/i})).toHaveCount(0);
    await expect(main).not.toContainText(/unrelated-sentinel|2918\.99\.3000|9018113000/);
    expect(requests.filter(p=>p.includes('/data/'))).toEqual([]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await page.screenshot({path:info.outputPath('retired-national-'+width+'.png')});
  await page.locator('main a[href="#/trade"]').click();
  await expect(page).toHaveURL('/#/trade');
  await expect(page.getByRole('heading',{name:'Global trade',level:1})).toBeVisible();
  await expect(page.getByRole('region',{name:'What the FDA records cover'})).toBeVisible();
  await expect(page.getByRole('region',{name:'Stago tariff assessment'})).toContainText('FDA product codes and reported manufacturer locations are not HTS codes');
  await expect(page.getByRole('region',{name:'U.S. national import context'})).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Canadian import context: selected equipment and origins'})).toHaveCount(0);
  await expect(page.getByText('National trade context',{exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Tariff reference',exact:true})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Historical schedules',exact:true})).toHaveCount(0);
  await page.screenshot({path:info.outputPath('stago-trade-context-'+width+'.png')});
  const official=page.getByRole('region',{name:'Stago tariff assessment'})
    .getByRole('link',{name:'Review official regulatory and customs source coverage'});
  await official.press('Enter');
  await expect(page).toHaveURL('/#/regulatory-sources');
  const sources=page.getByRole('region',{name:'Regulatory source coverage',exact:true});
  await sources.getByLabel('Search public source metadata').fill('USITC Harmonized Tariff Schedule archive');
  await sources.getByRole('button',{name:'Read USITC Harmonized Tariff Schedule archive',exact:true}).press('Enter');
  const context=sources.getByRole('article',{name:'USITC Harmonized Tariff Schedule archive'});
  await expect(context).toContainText('Bibliographic metadata and official link only');
  await expect(context).toContainText('No tariff line, chapter 99 analysis, duty, exclusion, preference or product classification assessed.');
  await expect(context.getByRole('link',{name:'Official source (new tab)'})).toHaveAttribute('href',
    'https://www.usitc.gov/harmonized_tariff_information/hts/archive/list');
  await page.goBack();await expect(page).toHaveURL('/#/trade');
  await page.goBack();await expect(page.getByRole('heading',{name:'National trade context retired',level:1})).toBeVisible();
});
