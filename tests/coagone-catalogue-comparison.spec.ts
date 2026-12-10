import {expect,test} from '@playwright/test';

const v7='03607450867657',v8='03607450000047';
for(const width of [320,1440]){
  test(`Coag.One catalogue evidence keeps the two device versions and gateway refs separate at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:850});
    const ext:string[]=[];
    await page.route('**/*',r=>{
      if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
      ext.push(r.request().url());return r.abort();
    });
    await page.goto('/#/products?q=86765&country=US&record=gudid-'+v8);
    const id=page.getByRole('region',{name:'AccessGUDID device identity'});
    const toggle=id.getByText('Compare Coag.One catalogue references',{exact:true});
    const row=id.getByRole('region',{name:'Coag.One catalogue comparison'});
    await expect(id.getByText(v8,{exact:true})).toBeVisible();
    await toggle.press('Enter');
    await expect(row.getByText('86765 is the server licence.')).toBeVisible();
    await expect(row.getByText(/do not establish interchangeability/)).toBeVisible();
    for(const [n,p] of [['2022 Canada-hosted catalogue, p. 24',24],['2024 global catalogue, p. 24',24],
      ['2024 U.S.-hosted catalogue, p. 19',19],['2025 U.S.-hosted catalogue, p. 17',17]] as const){
      await expect(row.getByRole('link',{name:n,exact:true})).toHaveAttribute('href',new RegExp('#page='+p+'$'));
    }
    await page.getByRole('article',{name:'Coag.One server license V8'}).getByRole('link',{name:'Coag.One server license V7',exact:true}).click();
    await expect(id.getByText(v7,{exact:true})).toBeVisible();
    await expect(toggle).toBeVisible();
    await page.goBack();
    await expect(id.getByText(v8,{exact:true})).toBeVisible();
    await page.goto('/#/products?q=87111&country=US&record=gudid-03607450000030');
    await expect(id).toBeVisible();
    await expect(toggle).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(ext).toEqual([]);
  });
}
