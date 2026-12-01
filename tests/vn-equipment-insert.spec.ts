import {expect,test} from '@playwright/test';

test('read exact indexed equipment insert facts and original-access limits offline',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.hostname==='127.0.0.1')return r.continue();outbound.push(u.href);return r.abort();});
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/products?q=39430');
  const passport=page.getByRole('article',{name:'Catalogue reference 39430'});
  await passport.getByRole('link',{name:/indexed insert/}).click();
  const insert=page.getByRole('region',{name:'Indexed product insert facts'});
  await expect(insert.getByText('Plastic cuvette with a steel ball inside.',{exact:true})).toBeVisible();
  await expect(insert.getByText('6 rolls per box; 220 cuvettes per roll.',{exact:true})).toBeVisible();
  await expect(insert.getByText('2022-11-02',{exact:true})).toBeVisible();
  await expect(insert.getByText(/not a verified digital signature/)).toBeVisible();
  await expect(page.getByText('Official indexed record; direct-file download not verified',{exact:true})).toBeVisible();
  await expect(insert.getByRole('link')).toHaveAttribute('href',/fileId=36680061&version=1.0#page=6$/);
  await expect(page.getByText(/not a place of manufacture or sale/)).toBeVisible();
  await expect(page.getByRole('region',{name:'AccessGUDID device identity'})).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Documented role and affiliation'})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(passport).toBeVisible();
  await page.goto('/#/products?q=00797&country=VN&record=product-vn-indexed-insert-00797');
  await expect(insert.getByText('Single-use plastic cylinder.',{exact:true})).toBeVisible();
  await expect(insert.getByText('100 pieces per box.',{exact:true})).toBeVisible();
  await expect(insert.getByText('Not verified on this English page',{exact:true})).toBeVisible();
  expect(outbound).toEqual([]);
});
