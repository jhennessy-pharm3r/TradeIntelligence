import {assertAssetInventory} from '../scripts/asset-profiles.mjs';
import {createHash} from 'node:crypto';
import {expect,test,type Page} from '@playwright/test';

const name='Historical FDA De Novo decision';
const card=(page:Page)=>page.getByRole('region',{name,exact:true});
const findings=(page:Page)=>page.getByRole('region',{name:'Findings you can verify',exact:true});
const k=(page:Page)=>page.getByRole('region',{name:'Selected historical FDA 510(k) decisions',exact:true});
const hashIs=async(page:Page,value:string)=>await expect.poll(()=>new URL(page.url()).hash).toBe(value);

for(const width of [1440,320]){
  test(`${width}px exact De Novo lookup uses one US scope switch and native Back without outbound requests`,async({page,context},info)=>{
    const outbound:string[]=[],seen:string[]=[];
    page.on('request',r=>seen.push(r.url()));
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.origin==='http://127.0.0.1:4173')return r.continue();
      outbound.push(u.href);
      return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products?q=den180017');
    const entry=page.getByRole('link',{name:'View U.S. FDA decision evidence',exact:true});
    const panel=card(page);
    const row=panel.getByRole('article',{name:'DEN180017',exact:true});
    const query=page.getByLabel('Search published evidence');
    const country=page.getByLabel('Evidence jurisdiction');
    await expect(entry).toHaveCount(1);
    await expect(entry).toHaveAttribute('href','#/products?q=den180017&country=US');
    await expect(panel).toHaveCount(0);

    if(width===1440){
      const manifestResp=await page.request.get('/build-manifest.json');
      expect(manifestResp.ok()).toBe(true);
      const manifestBytes=await manifestResp.body();
      const manifest=JSON.parse(manifestBytes.toString());
      expect(manifest.releaseId).toBe('integrated-2026-12-02-5a2bebfabeba');
      expect(manifest.algorithm).toBe('sha256');
      assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
      expect(Object.keys(manifest.assets).filter(p=>p.startsWith('data/')).sort()).toEqual(['data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json','data/market-index.json','data/market-ndc-index.json','data/release.json']);
      expect(manifest.assets['data/release.json'].sha256).toBe('ce78d4e9a1db6e8b9040de3550693e6165c41e178059b5b5f9d94bc148d990d9');
      for(const [path,pin] of Object.entries(manifest.assets) as [string,{sha256:string,bytes:number}][]){
        const response=await page.request.get('/'+path);
        expect(response.ok()).toBe(true);
        const bytes=await response.body();
        expect(bytes.length).toBe(pin.bytes);
        expect(createHash('sha256').update(bytes).digest('hex')).toBe(pin.sha256);
        if(path.endsWith('.js')){
          expect(bytes.toString()).not.toMatch(/legacyDiscoveryOnly|keyFieldAsStored|case_only_text_difference|\/records\/11\/record|\/reviews\/DEN180017|\/cdrh_docs\/pdf18\/DEN180017/);
        }
      }
      console.log('DE NOVO BUILD MANIFEST SHA-256 '+createHash('sha256').update(manifestBytes).digest('hex'));
      await info.attach('den180017-build-manifest',{path:'dist/build-manifest.json',contentType:'application/json'});
    }

    const loaded=seen.length;
    await context.setOffline(true);
    await entry.focus();
    await entry.press('Enter');
    await hashIs(page,'#/products?q=den180017&country=US');
    await expect(query).toHaveValue('den180017');
    await expect(country).toHaveValue('US');
    await expect(row).toBeVisible();
    await expect(k(page).getByRole('status')).toHaveText('0 selected decisions in view');
    await expect(findings(page)).toContainText('0 records in view');
    await expect(panel).toContainText('This De Novo record is not counted in the supporting 510(k) list or in published findings, source counts, or exports.');
    const v=(label:string)=>row.getByText(label,{exact:true}).and(row.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(v('FDA pathway')).toHaveText('De Novo (not 510(k))');
    await expect(v('Device name as printed')).toHaveText('Quantra Hemostasis Analyzer, QPlus Cartridge');
    await expect(v('Requester as printed')).toHaveText('hemosonics, llc');
    await expect(v('Decision date').locator('time')).toHaveAttribute('datetime','2019-03-12');
    await expect(v('FDA decision as printed')).toHaveText('granted (DENG)');
    await expect(v('FDA classification product code')).toHaveText('QFR');
    await expect(v('Publisher')).toHaveText('U.S. Food and Drug Administration');
    await expect(row).toContainText('does not establish current approval');
    const audit=row.locator('summary');
    await audit.focus();
    await audit.press('Enter');
    await expect(audit).toBeFocused();
    const link=row.getByRole('link',{name:'Open original FDA De Novo detail (new tab)',exact:true});
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/denovo.cfm?id=DEN180017');
    await expect(v('Source locator')).toContainText('De Novo Number DEN180017');
    await expect(v('Original bytes captured')).toHaveText('2026-12-02');
    await expect(v('Original detail SHA-256')).toHaveText('4f88cc5a43b316bc6c3630badfd5e5f9da71b1a5b1f6bc30e186e387844313ae');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await panel.screenshot({path:info.outputPath('den180017-'+width+'px.png')});

    await page.goBack();
    await hashIs(page,'#/products?q=den180017');
    await expect(country).toHaveValue('');
    await expect(query).toHaveValue('den180017');
    await expect(panel).toHaveCount(0);
    await expect(entry).toBeVisible();
    await page.goForward();
    await hashIs(page,'#/products?q=den180017&country=US');
    await expect(country).toHaveValue('US');
    await expect(query).toHaveValue('den180017');
    await expect(row).toBeVisible();
    await query.fill('K260214');
    await query.press('Enter');
    await hashIs(page,'#/products?q=K260214&country=US');
    await expect(query).toHaveValue('K260214');
    await expect(k(page).getByRole('article',{name:'K260214',exact:true})).toBeVisible();
    await expect(panel).toHaveCount(0);
    await page.goBack();
    await hashIs(page,'#/products?q=den180017&country=US');
    await expect(query).toHaveValue('den180017');
    await expect(country).toHaveValue('US');
    await expect(row).toBeVisible();
    expect(seen).toHaveLength(loaded);
    expect(outbound).toEqual([]);
  });
}

test('De Novo is distinct from 26 supporting 510(k) decisions and is never a canonical or downloadable record',async({page})=>{
  await page.goto('/#/products?country=US');
  await expect(card(page).getByRole('article')).toHaveCount(1);
  await expect(k(page).getByRole('status')).toHaveText('26 selected decisions in view');
  await expect(k(page).getByRole('article')).toHaveCount(26);
  await expect(k(page).getByRole('article',{name:'DEN180017',exact:true})).toHaveCount(0);
  await expect(findings(page)).not.toContainText('DEN180017');

  for(const hash of ['#/products?q=DEN180017&country=CA','#/products?country=US&record=den180017',
    '#/products?country=US&record=fda-decision-jpa-k212183','#/trade?q=DEN180017&country=US',
    '#/partners?q=DEN180017&country=US','#/evidence?q=DEN180017&country=US']){
    await page.goto('/'+hash);
    await hashIs(page,hash);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(card(page)).toHaveCount(0);
  }
  const download=page.getByRole('region',{name:'Download evidence in view',exact:true});
  await expect(download.getByRole('status')).toContainText('No findings match this view');
  await expect(download.getByRole('button',{name:'Download CSV',exact:true})).toBeDisabled();
  await expect(download.getByRole('button',{name:'Download JSON',exact:true})).toBeDisabled();
});
