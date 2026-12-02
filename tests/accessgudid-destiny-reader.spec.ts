import {expect,test} from '@playwright/test';

const di='05391521421081',key='615eaf5a-e567-46db-9cb0-291253395b04';
const title='AccessGUDID equipment and software labels',alias='Tcoag Ireland Ltd';
const href=(q:string,country='')=>'/#/products?'+new URLSearchParams(country?{q,country}:{q});
for(const width of [1440,320]){
  test(`${width}px exact Destiny source record works offline, with dates, keyboard audit and native Back`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.hostname==='127.0.0.1')return r.continue();
      outbound.push(url.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products?q='+key);
    const region=page.getByRole('region',{name:title});
    const link=region.getByRole('link',{name:'View AccessGUDID label evidence'});
    const search=page.getByRole('search');
    const query=search.getByLabel('Search published evidence');
    const country=search.getByLabel('Evidence jurisdiction');
    await expect(region.getByRole('article')).toHaveCount(0);
    await expect(link).toHaveAttribute('href','#/products?q='+key+'&country=US');
    await context.setOffline(true);
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(href(key,'US'));
    await expect(query).toHaveValue(key);
    await expect(country).toHaveValue('US');
    const row=region.getByRole('article',{name:'Destiny MAX Analyzer'});
    const value=(label:string)=>row.getByText(label,{exact:true}).and(row.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(value('Primary DI')).toHaveText(di);
    await expect(value('Public record key')).toHaveText(key);
    await expect(value('Labeler name as filed')).toHaveText('TCOAG IRELAND LIMITED');
    await expect(value('Labeler name as filed').getByRole('link')).toHaveCount(0);
    await expect(value('Version or model text as filed')).toHaveText('M01000');
    await expect(value('Catalogue number')).toHaveText('Explicitly null in the original record');
    await expect(value('Device publication date').locator('time')).toHaveAttribute('datetime','2016-09-12');
    await expect(value('Public version')).toHaveText('4, dated 2026-01-07');
    await expect(row).toContainText('not a verified legal-entity match or manufacturer role');
    const summary=row.locator('summary');
    await summary.focus();
    await page.keyboard.press('Space');
    await expect(summary).toBeFocused();
    await expect(value('Original SHA-256')).toHaveText('faefc3c0692b4b980046eaf1de376ab4039173de82a04ce53f36f206754b9a0a');
    await expect(row.getByRole('link',{name:'Open original by primary DI (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di);
    await expect(row.getByRole('link',{name:'Open original by public record key (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+key);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await query.fill(di);
    await query.press('Enter');
    await expect(page).toHaveURL(href(di,'US'));
    await expect(query).toHaveValue(di);
    await expect(row).toBeVisible();
    await query.fill(alias);
    await query.press('Enter');
    await expect(page).toHaveURL(href(alias,'US'));
    await expect(query).toHaveValue(alias);
    await expect(region).toContainText('No selected AccessGUDID records match this search');
    await expect(region.getByRole('article')).toHaveCount(0);
    await expect(row).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(href(di,'US'));
    await expect(query).toHaveValue(di);
    await expect(row).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(href(key,'US'));
    await expect(query).toHaveValue(key);
    await expect(row).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(href(key));
    await expect(country).toHaveValue('');
    await expect(link).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(href(key,'US'));
    await expect(country).toHaveValue('US');
    await expect(row).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(href(di,'US'));
    await expect(query).toHaveValue(di);
    await expect(row).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(href(alias,'US'));
    await expect(query).toHaveValue(alias);
    await expect(region).toContainText('No selected AccessGUDID records match this search');
    await expect(region.getByRole('article')).toHaveCount(0);
    await expect(row).toHaveCount(0);
    expect(outbound).toEqual([]);
  });
}

test('Destiny supporting record is excluded from organization, partners, other product scopes and downloads',async({page})=>{
  const region=page.getByRole('region',{name:title});
  for(const hash of ['/organization?country=US','/partners?country=US','/products?country=IE',
    '/products?country=US&record=gudid-03607450589894','/evidence?country=US&q='+di]){
    await page.goto('/#'+hash);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(region).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});
