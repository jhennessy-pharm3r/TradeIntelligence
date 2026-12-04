import {expect,test,type Locator} from '@playwright/test';

async function expectWholeNavigation(nav:Locator,linkCount:number){
  await expect(nav.getByRole('link')).toHaveCount(linkCount);
  const result=await nav.evaluate(n=>{
    const box=n.getBoundingClientRect();
    return {
      fits:n.scrollWidth<=n.clientWidth+1,
      pageFits:document.documentElement.scrollWidth<=window.innerWidth,
      links:Array.from(n.querySelectorAll('a'),a=>{
        const link=a.getBoundingClientRect();
        const text=document.createRange();
        text.selectNodeContents(a);
        const visible=Array.from(text.getClientRects()).every(r=>r.left>=link.left-1&&r.right<=link.right+1);
        return [a.textContent,visible&&link.left>=box.left+3&&link.right<=box.right-3&&link.height>=34] as const;
      }),
    };
  });
  expect(result.fits).toBe(true);
  expect(result.pageFits).toBe(true);
  for(const [label,visible] of result.links)expect(visible,label??'Workspace').toBe(true);
}

for(const width of [320,390,768,1440])test(`retired Market links present an accessible Stago return at ${width}px`,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/market?origin=IN&period=2026-08');
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
  await expect(page.getByRole('navigation',{name:'Market workspaces',exact:true})).toHaveCount(0);
  const main=page.locator('main');
  await expect(main.locator('a[href="#/products"]')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  if(width===320||width===1440)await page.screenshot({path:testInfo.outputPath(`retired-market-${width}.png`)});
  await main.locator('a[href="#/products"]').press('Enter');
  await expect(page).toHaveURL('/#/products');
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
});

test('both Tariff destinations are fully visible and maintain native history at 320px',async({page})=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/tariffs');
  const nav=page.getByRole('navigation',{name:'Tariff workspaces',exact:true});
  await expectWholeNavigation(nav,2);
  await nav.getByRole('link',{name:'Historical USITC schedules',exact:true}).press('Enter');
  await expect(nav.getByRole('link',{name:'Historical USITC schedules',exact:true})).toHaveAttribute('aria-current','page');
  await expectWholeNavigation(nav,2);
  await page.goBack();
  await expect(nav.getByRole('link',{name:'Pharmaceutical catalogue',exact:true})).toHaveAttribute('aria-current','page');
});
