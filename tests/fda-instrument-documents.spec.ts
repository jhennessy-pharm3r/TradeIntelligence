import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
const evidence=JSON.parse(readFileSync('lanes/e-i-fda-instrument-docs/runtime.json','utf8')) as typeof import('../lanes/e-i-fda-instrument-docs/runtime.json');

for(const width of [1440,320]){
  test(`FDA administrative source cohort stays offline, exact, nonduplicating at ${width}px`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{const url=new URL(r.request().url());if(url.hostname==='127.0.0.1')return r.continue();outbound.push(url.href);return r.abort();});
    await page.setViewportSize({width,height:900});
    await page.goto('/#/products?q=K082248&country=US');
    const product=page.getByRole('link',{name:/STA SATELLITE AUTOMATED MULTI-PARAMETER ANALYZER/});
    const anyPanel=page.getByRole('region',{name:/FDA source document for/});
    await expect(product).toHaveCount(1);
    await expect(anyPanel).toHaveCount(0);
    await context.setOffline(true);
    await product.focus();
    await product.press('Enter');
    for(const [index,doc] of evidence.documents.entries()){
      if(index)await page.evaluate(({reference})=>{location.hash=`/products?q=${reference}&country=US&record=fda-decision-jpa-${reference.toLowerCase()}`;},doc);
      const panel=page.getByRole('region',{name:`FDA source document for ${doc.reference}`});
      await expect(panel).toHaveCount(1);
      await expect(panel.getByText('not a second decision',{exact:false})).toBeVisible();
      const audit=panel.getByText('Read the document audit',{exact:true});
      await audit.focus();
      await audit.press('Enter');
      await expect(audit).toBeFocused();
      await expect(panel.getByText(String(doc.record),{exact:true})).toBeVisible();
      await expect(panel.getByText('Not established by this audit',{exact:true})).toBeVisible();
      await expect(panel.getByText(doc.locator,{exact:true})).toBeVisible();
      await expect(panel.getByText(doc.pdfSha256,{exact:true})).toBeVisible();
      await expect(panel.getByRole('link')).toHaveCount(0);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.evaluate(()=>{location.hash='/products?q=K212183&country=US&record=fda-decision-jpa-k212183';});
    await expect(page.getByRole('region',{name:'FDA decision letter: page 1'})).toBeVisible();
    await expect(anyPanel).toHaveCount(0);
    await page.goBack();
    await expect(page.getByRole('region',{name:'FDA source document for K253658'})).toBeVisible();
    await page.goForward();
    await expect(page.getByRole('region',{name:'FDA decision letter: page 1'})).toBeVisible();
    expect(outbound).toEqual([]);
  });
}

test('FDA document metadata is excluded in wrong scopes, no original attachments are packaged',async({page})=>{
  const anyPanel=page.getByRole('region',{name:/FDA source document for/});
  for(const route of [
    '#/products?q=K082248&country=CA&record=fda-decision-jpa-k082248',
    '#/products?q=K253658&country=US&record=fda-decision-jpa-k082248',
    '#/evidence?q=K082248&country=US&record=fda-decision-jpa-k082248',
  ]){
    await page.goto('/'+route);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(anyPanel).toHaveCount(0);
  }
  const script=await page.locator('script[type="module"][src]').getAttribute('src');
  if(!script)throw Error('Built script not found');
  const body=await (await page.request.get(new URL(script,page.url()).href)).text();
  for(const literal of ['registerSha256','Decision Making Document is Attached','%PDF-',
    ...evidence.documents.map(doc=>`/cdrh_docs/reviews/${doc.reference}.pdf`)]){
    expect(body.includes(literal),literal).toBe(false);
  }
});
