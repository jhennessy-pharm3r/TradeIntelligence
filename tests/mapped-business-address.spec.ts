import {expect,test} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';

const title='Mapped business-address evidence';
for(const width of [320,1440]){
  test(`exact mapped address and separate company record stay bounded and offline at ${width}px`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
      outbound.push(route.request().url());return route.abort();
    });
    await page.setViewportSize({width,height:850});
    await page.goto('/#/organization?q=Lemgo&country=US');
    const facility=page.getByRole('region',{name:'FDA facility address records',exact:true});
    const source=page.getByRole('region',{name:title,exact:true});
    const detail=facility.getByRole('article');
    const opener=facility.getByRole('link',{name:/3003943960/});
    await expect(opener).toBeVisible();
    await expect(source).toHaveCount(0);
    await context.setOffline(true);
    await opener.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=Lemgo&country=US&record=fda-facility-3003943960$/);
    await expect(detail).toBeFocused();
    await expect(source).toContainText('Lehbrinksweg 59, Lemgo');
    await expect(source).toContainText('class A: an official house-number point inside the source’s mapped building geometry');
    await expect(source).toContainText('The match uses municipality, street and house number; the NRW point record does not give a postal code.');
    await expect(source).toContainText('Site use is unknown');
    await expect(source).toContainText('does not establish building occupancy, current onsite activity, an operating footprint, a surveyed location or hazard exposure');
    await expect(source.locator('time')).toHaveCount(3);
    const audit=source.getByText('Read the original point and provenance',{exact:true});
    await audit.press('Space');
    await expect(audit).toBeFocused();
    for(const value of ['Bezirksregierung Köln, Geobasis NRW, Germany','DENW17HK0000Rpgl',
       'gebref.txt, data record 1,247,688 (one-based, no header)','ETRS89 / UTM zone 32N (EPSG:25832), metres',
       '488839.640','5764645.735','2026-10-01','2026-10-15','2026-12-02']){
      await expect(source.getByText(value,{exact:true})).toBeVisible();
    }
    await expect(source).toContainText('3 decimal places are the source encoding, not positional accuracy');
    await expect(source).toContainText('Measured horizontal accuracy is not supplied');
    await expect(source).toContainText('This dates the underlying data used for the building reference');
    await expect(source).toContainText('ff62bfc23a798f67a2371fa241ceec716a2275297a2706f88e94912a28043fce');
    await expect(source.getByRole('link',{name:'Read the source date definition (new tab)'})).toHaveAttribute('href',/\.pdf#page=5$/);
    await expect(source.getByRole('link',{name:'Read the licence (new tab)'})).toHaveAttribute('href','https://www.govdata.de/dl-de/zero-2-0');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await source.screenshot({path:info.outputPath(`mapped-business-address-${width}.png`)});
    const company=source.getByRole('link',{name:'Open the separate Stago company-reported site record'});
    await expect(company).toHaveAttribute('href','#/organization?country=DE&record=stago-lemgo-site');
    await company.press('Enter');
    await expect(page).toHaveURL(/country=DE&record=stago-lemgo-site$/);
    await expect(page.getByRole('heading',{name:'Lemgo instruments and consumables site',exact:true})).toBeVisible();
    await expect(source).toHaveCount(0);
    await page.goBack();
    await expect(source).toBeVisible();
    await expect(company).toBeFocused();
    await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue('Lemgo');
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(source).toHaveCount(0);
    await page.goForward();
    await expect(source).toBeVisible();
    await expect(detail).toBeFocused();

    for(const [hash,visible] of [
      ['#/organization?country=US&record=fda-facility-3001573851','Diagnostica Stago - Gennevilliers'],
      ['#/organization?country=US&record=fda-facility-3009022753','Unresolved in this snapshot'],
      ['#/organization?country=DE&record=fda-facility-3003943960','This evidence record is unavailable'],
      ['#/organization?q=unrelated&country=US&record=fda-facility-3003943960','This evidence record is unavailable'],
      ['#/evidence?q=DENW17HK0000Rpgl&country=DE','Public evidence records']
    ]){
      await page.evaluate(value=>{location.hash=value},hash);
      await expect(page.locator('main').getByText(visible,{exact:false}).first()).toBeVisible();
      await expect(source).toHaveCount(0);
    }
    await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
    await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
    expect(outbound).toEqual([]);
  });
}

test('production artefact keeps canonical release unchanged and omits raw source and control metadata',()=>{
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
  const files=readdirSync('dist',{recursive:true}).map(String);
  const js=files.filter(p=>p.endsWith('.js')).map(p=>readFileSync('dist/'+p,'utf8')).join('');
  expect(js).toContain('DENW17HK0000Rpgl');
  for(const marker of ['negative_control_scope','different_number_inside_building','state_building_address_records_screened','gebref_anzahl.txt'])
    expect(js).not.toContain(marker);
  expect(files.some(p=>/\.(zip|txt)$/.test(p))).toBe(false);
});
