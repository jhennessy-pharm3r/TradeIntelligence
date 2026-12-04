import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`Product tree, exact dossier and existing evidence table stay connected at ${width}px`,async({page,context,baseURL},info)=>{
  const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  await context.route('**/*',request=>{
    if(new URL(request.request().url()).origin===origin)return request.continue();
    outside.push(request.request().url());return request.abort();
  });
  page.on('pageerror',error=>errors.push(error.name));
  await page.setViewportSize({width,height:950});
  await page.goto('/#/products?country=US');
  const workspace=page.getByRole('region',{name:'Product portfolio & Product 360',exact:true});
  const tree=workspace.getByRole('navigation',{name:'Browse the product tree'});
  const query=tree.getByRole('searchbox',{name:'Find in product tree'});
  await expect(workspace.getByRole('heading',{name:'Choose a record to investigate'})).toBeVisible();
  await query.fill('HemoSonics DEN180017');
  await expect(page).toHaveURL('/#/products?country=US');
  const link=tree.getByRole('link',{name:/DEN180017/});
  await expect(link).toHaveAttribute('href','#/products?q=DEN180017&country=US');
  await context.setOffline(true);
  await link.press('Enter');
  await expect(page).toHaveURL('/#/products?q=DEN180017&country=US');
  const dossier=workspace.getByRole('region',{name:'Product 360 source dossier',exact:true});
  const record=dossier.getByRole('article',{name:'FDA application dossier DEN180017'});
  await expect(record).toBeVisible();
  await expect(record.getByText('Source locator',{exact:true})).toBeVisible();
  const geometry=await workspace.evaluate(el=>{
    const left=el.querySelector('.portfolio-tree')!.getBoundingClientRect();
    const right=el.querySelector('.portfolio-dossier')!.getBoundingClientRect();
    return {leftTop:left.top,leftRight:left.right,leftBottom:left.bottom,rightTop:right.top,rightLeft:right.left};
  });
  if(width===320){expect(geometry.rightTop).toBeGreaterThan(geometry.leftBottom);}
  else{expect(Math.abs(geometry.rightTop-geometry.leftTop)).toBeLessThan(2);expect(geometry.rightLeft).toBeGreaterThan(geometry.leftRight);}
  await workspace.screenshot({path:info.outputPath(`product-portfolio-${width}.png`)});
  const source=record.getByRole('link',{name:'Open source record or register',exact:true});
  await expect(source).toHaveAttribute('href','#/products?country=US&at-products-cohort=denovo&at-products-observation=supporting-denovo%3ADEN180017');
  await source.press('Enter');
  await expect(page.getByRole('heading',{name:'FDA De Novo decisions register',exact:true})).toBeVisible();
  await expect(page.locator('[data-analytical-row="supporting-denovo:DEN180017"]')).toBeVisible();
  await page.goBack();
  await expect(record).toBeVisible();
  await page.getByLabel('Evidence jurisdiction').selectOption('CA');
  await expect(workspace.getByRole('heading',{name:'No exact dossier in view'})).toBeVisible();
  await expect(tree.getByRole('link',{name:/DEN180017/})).toHaveCount(0);
  await expect(page.getByRole('region',{name:'Canada · MDALL register'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);expect(errors).toEqual([]);
});
