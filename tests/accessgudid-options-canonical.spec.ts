import {expect,test} from '@playwright/test';

const exact=[
  ['STA Compact Max® (with cap piercing option) 58989','03607450589894','475d4cc6-524d-44c8-9970-0592ae27b50e','58989','2016-09-15','2024-01-22','5'],
  ['STA R Max® (with cap piercing option) 59010','03607450590104','dcdcf756-fcf4-436d-9c2a-bf5031712dae','59010','2016-09-15','2022-09-16','4'],
  ['STA R Max® (with cap piercing option) 59027','03607450590272','88533a1f-4c25-42b9-b2f0-8723bafad02a','59027','2018-10-30','2023-08-02','3'],
] as const;

for(const width of [1440,320]){
  test(`${width}px three exact label records and Back preserve filter, focus and source evidence offline`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products?q=cap+piercing+option&country=US');
    const scope=page.getByRole('region',{name:'Findings you can verify'});
    await expect(scope).toContainText('3 records in view');
    await context.setOffline(true);
    for(const [title,di,key,model,published,versionDate,number] of exact){
      const a=scope.locator('a[data-finding-opener="finding:gudid-'+di+'"]');
      await a.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(new RegExp('record=gudid-'+di+'$'));
      const detail=page.getByRole('article',{name:title,exact:true});
      await expect(detail).toBeFocused();
      const value=(label:string)=>detail.getByText(label,{exact:true}).and(detail.locator('dt')).locator('xpath=following-sibling::dd[1]');
      await expect(value('Primary device identifier (DI)')).toHaveText(di);
      await expect(value('Public record key')).toHaveText(key);
      await expect(value('Version or model')).toHaveText(model);
      await expect(value('Catalogue number in this record')).toHaveText('Not supplied in this record');
      await expect(value('Device publication date')).toHaveText(published);
      await expect(value('Public version date')).toHaveText(versionDate);
      await expect(value('Public version number')).toHaveText(number);
      await expect(value('Original capture SHA-256')).toHaveText(/^[0-9a-f]{64}$/);
      await expect(detail.getByRole('link',{name:'Open original source (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di);
      await expect(detail.getByRole('heading',{name:/Same catalogue|FDA decision facts|Canada/})).toHaveCount(0);
      await expect(detail.getByText('The version/model field is not a catalogue reference.',{exact:false})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await page.goBack();
      await expect(a).toBeFocused();
      await expect(page.getByLabel('Search published evidence')).toHaveValue('cap piercing option');
    }
    const q=page.getByLabel('Search published evidence');
    await q.fill(exact[2][2]);
    await q.press('Enter');
    await expect(scope).toContainText('1 record in view');
    await expect(scope.getByRole('link',{name:/59027/})).toBeVisible();
    await page.getByLabel('Evidence jurisdiction').selectOption('VN');
    await expect(scope).toContainText('0 records in view');
    await page.goBack();
    await expect(scope).toContainText('1 record in view');
    expect(outbound).toEqual([]);
  });
}
