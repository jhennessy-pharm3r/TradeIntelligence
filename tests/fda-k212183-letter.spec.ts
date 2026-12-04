import {assertAssetInventory} from '../scripts/asset-profiles.mjs';
import {createHash} from 'node:crypto';
import {expect,test,type Page} from '@playwright/test';

const title='FDA decision letter: page 1';
const audit=(page:Page)=>page.getByRole('region',{name:title,exact:true});
const base='#/products?q=K212183&country=US';
const detail=base+'&record=fda-decision-jpa-k212183';
const hashIs=async(page:Page,value:string)=>await expect.poll(()=>new URL(page.url()).hash).toBe(value);

for(const width of [1440,320]){
  test(`${width}px original FDA administrative letter is readable offline only in its exact decision detail`,async({page,context},info)=>{
    const outbound:string[]=[],seen:string[]=[];
    page.on('request',r=>seen.push(r.url()));
    await context.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.origin==='http://127.0.0.1:4173')return r.continue();
      outbound.push(url.href);return r.abort();
    });
    await page.setViewportSize({width,height:880});
    await page.goto('/'+base);
    const link=page.getByRole('link',{name:/STA R Max 3, STA Compact Max 3/});
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href',detail);
    await expect(audit(page)).toHaveCount(0);

    if(width===1440){
      const response=await page.request.get('/build-manifest.json');
      expect(response.ok()).toBe(true);
      const bytes=await response.body();
      const manifest=JSON.parse(bytes.toString());
      expect(manifest.algorithm).toBe('sha256');
      const {entryJs}=assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
      expect(Object.keys(manifest.assets).filter(p=>p.startsWith('data/')).sort()).toEqual(['data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json','data/market-index.json','data/market-ndc-index.json','data/release.json']);
      for(const [path,pin] of Object.entries(manifest.assets) as [string,{bytes:number,sha256:string}][]){
        const res=await page.request.get('/'+path);
        expect(res.ok()).toBe(true);
        const payload=await res.body();
        expect(payload.length).toBe(pin.bytes);
        expect(createHash('sha256').update(payload).digest('hex')).toBe(pin.sha256);
        if(path.endsWith('.js')){
          if(path===entryJs)expect(payload.toString()).toContain('e3dd4745d14353ea80574a66d81757811752a03fcb1fe5b5fc6f0a73d46e3823');
          expect(payload.toString()).not.toMatch(/%PDF-|\/pdf21\/K212183\.pdf|529b340d97157aa9beef9d5e9e7673b598bddd1a29005b7cea403871130187ba|parsedAdministrativePages/);
        }
      }
      console.log('K212183 LETTER BUILD MANIFEST SHA-256 '+createHash('sha256').update(bytes).digest('hex'));
      await info.attach('k212183-letter-build-manifest',{path:'dist/build-manifest.json',contentType:'application/json'});
    }
    const loaded=seen.length;
    await context.setOffline(true);
    await link.focus();
    await link.press('Enter');
    await hashIs(page,detail);
    const article=page.getByRole('article',{name:'STA R Max 3, STA Compact Max 3',exact:true});
    await expect(article).toBeFocused();
    const archive=article.getByRole('region',{name:'FDA decision facts in app',exact:true});
    await expect(archive).toBeVisible();
    await expect(archive.getByRole('link',{name:'Open FDA record for K212183 (new tab)',exact:true})).toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K212183');
    await expect(article.getByRole('region',{name:'FDA review: named analyzer',exact:true})).toBeVisible();

    const panel=audit(page);
    await expect(panel).toContainText('same historical K212183 decision as archive record 68441');
    await expect(panel).toContainText('do not add another decision or establish present-day approval');
    const open=panel.locator('summary');
    await open.focus();
    await open.press('Enter');
    await expect(open).toBeFocused();
    await expect(panel.locator('time[datetime="2023-06-07"]')).toBeVisible();
    await expect(panel.locator('time[datetime="2026-12-02"]')).toBeVisible();
    await expect(panel).toContainText('STA R Max 3, STA Compact Max 3');
    await expect(panel).toContainText('physical page 1: printed date, reference and Trade/Device Name line');
    await expect(panel.locator('code')).toHaveText('e3dd4745d14353ea80574a66d81757811752a03fcb1fe5b5fc6f0a73d46e3823');
    await expect(panel.getByRole('link')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await panel.screenshot({path:info.outputPath('k212183-letter-'+width+'px.png')});

    await page.goBack();
    await hashIs(page,base);
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
    await expect(page.getByLabel('Search published evidence')).toHaveValue('K212183');
    await expect(link).toBeFocused();
    await expect(panel).toHaveCount(0);
    await page.goForward();
    await hashIs(page,detail);
    await expect(article).toBeFocused();
    await expect(panel).toBeVisible();
    expect(seen).toHaveLength(loaded);
    expect(outbound).toEqual([]);
  });
}

test('FDA letter is absent from other decision scopes, list, wrong jurisdiction and Evidence Library detail',async({page})=>{
  for(const target of [base,'#/products?q=K082248&country=US&record=fda-decision-jpa-k082248',
    '#/products?q=K260214&country=US','#/products?q=K212183&country=FR&record=fda-decision-jpa-k212183',
    '#/organization?q=K212183&country=US','#/trade?q=K212183&country=US',
    '#/evidence?q=K212183&country=US&record=fda-decision-jpa-k212183']){
    await page.goto('/'+target);
    await hashIs(page,target);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(audit(page)).toHaveCount(0);
  }
  await expect(page.getByRole('region',{name:'FDA decision facts in app',exact:true})).toBeVisible();
  await expect(page.getByRole('region',{name:'Download evidence in view',exact:true}).getByRole('status')).toHaveText('1 finding available to download.');
});
