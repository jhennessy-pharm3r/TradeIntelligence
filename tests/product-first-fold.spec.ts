import {expect,test} from '@playwright/test';

const root='/';
for(const width of [320,1440]){
  test('first-fold reviewed rows open the exact dossier with native history at '+width,async({page})=>{
    await page.setViewportSize({width,height:900});
    const errors:string[]=[];
    const outside:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(new URL(request.url()).hostname!=='127.0.0.1')outside.push(request.url())});
    await page.goto(root+'#/products');
    const preview=page.getByRole('region',{name:'Choose a record to investigate'});
    await expect(preview).toBeVisible();
    await expect(preview.locator('li')).toHaveCount(5);
    const measurement=await preview.locator('li').first().boundingBox();
    await test.info().attach('first reviewed row position',{body:JSON.stringify(measurement),contentType:'application/json'});
    expect(measurement!.y).toBeLessThan(width===320?730:650);
    const opener=preview.locator('a[data-product-preview-opener]').first();
    const href=await opener.getAttribute('href');
    expect(href).toMatch(/^#\/products\?q=/);
    const key=await opener.getAttribute('data-product-preview-opener');
    await opener.focus();
    await page.keyboard.press('Enter');
    expect(new URL(page.url()).hash).toBe(href);
    await expect(page.getByRole('heading',{name:'Linked product evidence'})).toBeFocused();
    await page.goBack();
    await expect(preview.locator('a[data-product-preview-opener="'+key+'"]')).toBeFocused();
    await expect(preview.getByRole('link',{name:'Go to the full evidence register'})).toBeVisible();
    await preview.getByRole('link',{name:'Go to the full evidence register'}).press('Enter');
    await expect(page.locator('#product-analytics-title')).toBeFocused();
    expect(new URL(page.url()).hash).toBe('#/products');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}
test('preview shares the explicit country and refuses malformed duplicate scope',async({page})=>{
  await page.goto(root+'#/products?country=US');
  const preview=page.getByRole('region',{name:'Choose a record to investigate'});
  await expect(preview.locator('li')).not.toHaveCount(0);
  const anchors=await preview.locator('a[data-product-preview-opener]').evaluateAll(links=>links.map(link=>link.getAttribute('href')));
  expect(anchors.length).toBeGreaterThan(0);
  for(const href of anchors)expect(new URLSearchParams(href!.split('?')[1]).get('country')).toBe('US');
  for(const scope of ['country=US&country=US','country=US&at-products-cohort=unknown']){
    await page.goto(root+'#/products?'+scope);
    await expect(preview.getByText('No reviewed rows can be previewed',{exact:false})).toBeVisible();
    await expect(preview.locator('li')).toHaveCount(0);
  }
  await expect(page.locator('#product-analytics-title')).toBeVisible();
});
