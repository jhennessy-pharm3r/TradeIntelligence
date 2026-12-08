import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`Product 360 explains exact links and restores related-dossier focus at ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/products?q=K000528&country=US');
  const app=page.getByRole('article',{name:'FDA application dossier K000528',exact:true});
  const listing=page.getByRole('article',{name:'FDA listing combination registration-index-0313',exact:true});
  const title=page.getByRole('heading',{name:'Linked product evidence',exact:true});
  const opener=app.getByRole('link',{name:'View related dossier: FDA listing combination registration-index-0313',exact:true});
  const edge=app.locator('li').filter({has:page.getByRole('link',{name:'View related dossier: FDA listing combination registration-index-0313',exact:true})});
  await expect(edge).toContainText('The listing reports the same application number and primary FDA product code as the reviewed decision.');
  await expect(edge).toContainText('This is not proof of current application ownership, exact SKU equivalence or current authorization.');
  await expect(edge.getByRole('link',{name:'Open FDA listing combination',exact:true})).toBeVisible();
  await opener.press('Enter');
  await expect(listing).toBeVisible();
  await expect(title).toBeFocused();
  const reverse=listing.getByRole('link',{name:'View related dossier: FDA application dossier K000528',exact:true});
  const reverseEdge=listing.locator('li').filter({has:page.getByRole('link',{name:'View related dossier: FDA application dossier K000528',exact:true})});
  await expect(reverseEdge).toContainText('The listing reports the same application number and primary FDA product code as the reviewed decision.');
  await expect(reverse).toBeVisible();
  await page.screenshot({path:info.outputPath(`related-dossier-${width}.png`),fullPage:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  // A second hop must not overwrite the first history transition.
  await reverse.press('Enter');
  await expect(app).toBeVisible();
  await expect(title).toBeFocused();
  await page.goBack();
  await expect(listing).toBeVisible();
  await expect(reverse).toBeFocused();
  await page.goBack();
  await expect(app).toBeVisible();
  await expect(opener).toBeFocused();
  await page.goForward();
  await expect(listing).toBeVisible();
  await expect(title).toBeFocused();
});

test('related dossier drill retains the shared investigation scope and exact source jurisdiction',async({page})=>{
  await page.goto('/#/products?q=K000528&country=US&stago-product=application%3AK000528');
  const selection=page.getByRole('combobox',{name:'Product',exact:true});
  await expect(selection).toHaveValue('application:K000528');
  const app=page.getByRole('article',{name:'FDA application dossier K000528',exact:true});
  const opener=app.getByRole('link',{name:'View related dossier: FDA listing combination registration-index-0313',exact:true});
  const origin=new URL(page.url()).hash;
  await opener.press('Enter');
  const q=new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
  expect(q.get('q')).toBe('registration-index-0313');
  expect(q.get('country')).toBe('US');
  expect(q.get('stago-product')).toBe('application:K000528');
  await expect(selection).toHaveValue('application:K000528');
  await expect(page.getByRole('article',{name:'FDA listing combination registration-index-0313',exact:true})).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(url=>url.hash===origin);
  await expect(opener).toBeFocused();
});
