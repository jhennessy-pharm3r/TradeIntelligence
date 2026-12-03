import {assertAssetInventory} from '../scripts/asset-profiles.mjs';
import {createHash} from 'node:crypto';
import {expect,test,type Page} from '@playwright/test';

const uk=(page:Page)=>page.getByRole('region',{name:'United Kingdom device register guidance',exact:true});
const us=(page:Page)=>page.getByRole('region',{name:'Registration is not FDA approval',exact:true});
const jurisdiction=(page:Page)=>page.getByRole('search').getByLabel('Evidence jurisdiction');
const search=(page:Page)=>page.getByRole('search').getByLabel('Search published evidence');
const hashIs=async(page:Page,value:string)=>await expect.poll(()=>new URL(page.url()).hash).toBe(value);

for(const width of [1440,320]){
  test(`${width}px dated UK guidance is readable offline; same-tab scope and keyboard Back preserve US and UK boundaries`,async({page,context},info)=>{
    const outbound:string[]=[],seen:string[]=[];
    page.on('request',r=>seen.push(r.url()));
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin==='http://127.0.0.1:4173')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/regulation?q=registration');
    const panel=uk(page);
    const entry=panel.getByRole('link',{name:'Read United Kingdom device register guidance',exact:true});
    await expect(us(page)).toBeVisible();
    await expect(entry).toHaveAttribute('href','#/regulation?q=registration&country=GB');
    await expect(panel.getByText('Audit the reviewed MHRA guidance',{exact:true})).toHaveCount(0);

    if(width===1440){
      const request=await page.request.get('/build-manifest.json');
      expect(request.ok()).toBe(true);
      const manifestBytes=await request.body();
      const manifest=JSON.parse(manifestBytes.toString());
      expect(manifest.algorithm).toBe('sha256');
      assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
      expect(Object.keys(manifest.assets).filter(p=>p.startsWith('data/')).sort()).toEqual(['data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json','data/market-index.json','data/market-ndc-index.json','data/release.json']);
      for(const [path,pin] of Object.entries(manifest.assets) as [string,{sha256:string,bytes:number}][]){
        const response=await page.request.get('/'+path);
        expect(response.ok()).toBe(true);
        const bytes=await response.body();
        expect(bytes.length).toBe(pin.bytes);
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(pin.sha256);
        if(path.endsWith('.js'))expect(bytes.toString()).not.toMatch(/68aa0ecb5b9b972ea0865a990e6158baa3839a9d8e8df5bf688fc3c6216a3ba2|2007fa753f8eff6315e1272e8318f67a7af02499565a6f7990e14fce80b2d6ee|individualRegistersQueried|guidancePublicationsVerified|public_updated_at/);
      }
      console.log('MHRA GUIDANCE BUILD MANIFEST SHA-256 '+createHash('sha256').update(manifestBytes).digest('hex'));
      await info.attach('mhra-guidance-build-manifest',{path:'dist/build-manifest.json',contentType:'application/json'});
    }

    const loaded=seen.length;
    await context.setOffline(true);
    await entry.focus();
    await entry.press('Enter');
    await hashIs(page,'#/regulation?q=registration&country=GB');
    await expect(jurisdiction(page)).toHaveValue('GB');
    await expect(search(page)).toHaveValue('registration');
    await expect(us(page)).toHaveCount(0);
    await expect(panel).toContainText('The Public Access Registration Database (PARD) lists registration information');
    await expect(panel).toContainText('does not establish MHRA accreditation, certification, approval or endorsement');
    await expect(panel.locator('time[datetime="2020-12-31"]')).toHaveText('31 December 2020');
    await expect(panel.locator('time[datetime="2026-11-11"]')).toHaveText('11 November 2026');
    await expect(panel).toContainText('not statutory or effective dates');
    await expect(panel).toContainText('this reference does not state current law');
    await expect(panel).toContainText('No individual registry record, company, device, permission to market, or compliance is assessed');
    await expect(page.getByRole('region',{name:'FDA device role screening'}).locator('details')).not.toHaveAttribute('open','');

    const audit=panel.locator('summary');
    await audit.focus();
    await audit.press('Enter');
    await expect(audit).toBeFocused();
    await expect(panel.getByRole('link',{name:'Open the GOV.UK guidance (new tab)',exact:true})).toHaveAttribute('href','https://www.gov.uk/guidance/register-medical-devices-to-place-on-the-market');
    await expect(panel.getByRole('link',{name:'Open the official Content API (new tab)',exact:true})).toHaveAttribute('href','https://www.gov.uk/api/content/guidance/register-medical-devices-to-place-on-the-market');
    await expect(panel.getByRole('link',{name:'Open Government Licence v3 (new tab)',exact:true})).toBeVisible();
    await expect(panel).toContainText('b8ab35efb0405b819b1f41e15b6cc7b85e3f818afa353781be13e7251bd0e5e9');
    await expect(panel.locator('time[datetime="2026-12-02"]')).toHaveText('2 December 2026');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await panel.screenshot({path:info.outputPath('mhra-guidance-'+width+'px.png')});

    await page.goBack();
    await hashIs(page,'#/regulation?q=registration');
    await expect(jurisdiction(page)).toHaveValue('');
    await expect(search(page)).toHaveValue('registration');
    await expect(entry).toBeVisible();
    await expect(us(page)).toBeVisible();
    await page.goForward();
    await hashIs(page,'#/regulation?q=registration&country=GB');
    await expect(jurisdiction(page)).toHaveValue('GB');
    await expect(panel).toBeVisible();
    await search(page).fill('2245451');
    await search(page).press('Enter');
    await hashIs(page,'#/regulation?q=2245451&country=GB');
    await expect(search(page)).toHaveValue('2245451');
    await expect(panel).toHaveCount(0);
    await page.goBack();
    await hashIs(page,'#/regulation?q=registration&country=GB');
    await expect(search(page)).toHaveValue('registration');
    await expect(jurisdiction(page)).toHaveValue('GB');
    await expect(panel).toBeVisible();
    await jurisdiction(page).selectOption('US');
    await hashIs(page,'#/regulation?q=registration&country=US');
    await expect(jurisdiction(page)).toHaveValue('US');
    await expect(us(page)).toBeVisible();
    await expect(panel).toHaveCount(0);
    await page.goBack();
    await hashIs(page,'#/regulation?q=registration&country=GB');
    await expect(jurisdiction(page)).toHaveValue('GB');
    await expect(panel).toBeVisible();
    expect(seen).toHaveLength(loaded);
    expect(outbound).toEqual([]);
  });
}

test('UK guidance stays out of other countries, details, pages and canonical downloads',async({page})=>{
  for(const hash of ['#/regulation?q=mhra&country=FR','#/regulation?q=pard&country=GB&record=unknown',
    '#/organization?q=pard&country=GB','#/products?q=pard&country=GB','#/trade?q=pard&country=GB','#/evidence?q=pard&country=GB']){
    await page.goto('/'+hash);
    await hashIs(page,hash);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(uk(page)).toHaveCount(0);
  }
  const exportPanel=page.getByRole('region',{name:'Download evidence in view',exact:true});
  await expect(exportPanel.getByRole('status')).toContainText('No findings match this view');
  await expect(exportPanel.getByRole('button',{name:'Download CSV',exact:true})).toBeDisabled();
  await expect(exportPanel.getByRole('button',{name:'Download JSON',exact:true})).toBeDisabled();
});
