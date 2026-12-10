import {expect,test} from '@playwright/test';
const di201='03607450590326',di301='03607450590180';
for(const width of [320,1440]){
  test(`EUDAMED keeps the sthemO catalogue conflict tied to exact device IDs at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:850});
    const ext:string[]=[];
    await page.route('**/*',r=>{
      if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
      ext.push(r.request().url());return r.abort();
    });
    await page.goto('/#/products?q=59032');
    const panel=page.getByRole('region',{name:'Catalogue references in EUDAMED'});
    await expect(panel.getByRole('article')).toHaveCount(2);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(panel.getByText(/Do not identify the analyzer by the catalogue number alone/)).toBeVisible();
    for(const [model,primary,eu,notice] of [['sthemO 201',di201,'59032','59018'],['sthemO 301',di301,'59018','59032']]){
      const card=panel.getByRole('article',{name:model+' in EUDAMED',exact:true});
      await expect(card.getByText(primary,{exact:true})).toBeVisible();
      await expect(card.getByText('Catalogue reference in EUDAMED',{exact:true}).locator('xpath=following-sibling::dd[1]')).toHaveText(eu);
      await expect(card.getByText('Catalogue code in the Stago safety notice',{exact:true}).locator('xpath=following-sibling::dd[1]')).toHaveText(notice);
    }
    await panel.getByText('Original sources and scope',{exact:true}).press('Enter');
    await expect(panel.getByRole('link',{name:/Swissmedic/})).toHaveAttribute('href',/#page=1$/);
    await expect(panel.getByRole('link',{name:/Netherlands IGJ/})).toHaveAttribute('href',/#page=1$/);
    await expect(panel.getByText(/not separate identity determinations/)).toBeVisible();
    await expect(panel.getByText(/294 records across three manufacturer labels/)).toBeVisible();
    await page.goto('/#/products?q='+di201);
    await expect(panel.getByRole('article')).toHaveCount(1);
    await expect(panel.getByText(di201,{exact:true})).toBeVisible();
    await page.goto('/#/products?q=86814');
    await expect(panel.getByRole('article')).toHaveCount(1);
    await expect(panel.getByText('03607450868142',{exact:true})).toBeVisible();
    await expect(panel.getByText(/The catalogue numbers differ across sources/)).toHaveCount(0);
    for(const hash of ['#/products?q=86938','#/products?q=59032&country=CH','#/evidence?q=59032']){
      await page.goto('/'+hash);
      await expect(panel).toHaveCount(0);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(ext).toEqual([]);
  });
}
