import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
  test(`CAT software REF retains its own dated source and distinct system references at ${width}px`,async({page,context})=>{
    await page.setViewportSize({width,height:850});
    const external:string[]=[];
    await context.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.hostname==='127.0.0.1')return route.continue();
      external.push(u.href);
      return route.abort();
    });
    await page.goto('/#/products?q=86191');
    const card=page.getByRole('article',{name:'Catalogue reference 86191'});
    await card.getByRole('link',{name:/Open catalogue evidence · REF 86191/}).click();
    const reader=page.getByRole('region',{name:'Catalogue source reader'});
    const toggle=reader.getByText('Compare CAT software, system and training references',{exact:true});
    await toggle.focus();
    await page.keyboard.press('Enter');
    const compare=reader.getByRole('region',{name:'CAT catalogue comparison'});
    await expect(compare.getByText('86191 is a software package, not an analyzer.')).toBeVisible();
    for(const [name,pageNumber] of [['2019 U.S. catalogue (PDF page 28)',28],['2024 U.S.-hosted catalogue (PDF page 17)',17],
      ['86186 in the 2019 U.S. catalogue (PDF page 18)',18],['86295 in the 2024 U.S.-hosted catalogue (PDF page 16)',16],
      ['86189 in the 2024 global English catalogue (PDF page 20)',20],['2024 global English catalogue (PDF page 18)',18],
      ['2025 U.S.-hosted catalogue (PDF page 14)',14]] as const){
      await expect(compare.getByRole('link',{name,exact:true})).toHaveAttribute('href',new RegExp('#page='+pageNumber+'$'));
    }
    await expect(compare.getByText(/is a course that mentions the software/)).toBeVisible();
    await expect(compare.getByText(/does not establish compatibility/)).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:`test-results/cat-software-${width}.png`,fullPage:true});
    await compare.getByRole('link',{name:/Read CAT system REF 86295 in this edition/}).click();
    await expect(page).toHaveURL(/record=product-catalogue-order-2024-86295/);
    await expect(toggle).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/record=product-catalogue-order-2024-86191/);
    await expect(toggle).toBeVisible();
    expect(external).toEqual([]);
  });
}
