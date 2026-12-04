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

for(const width of [320,390,768,1440])test(`all Market destinations are readable without sideways scrolling at ${width}px`,async({page},testInfo)=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/market?origin=IN&period=2026-08');
  const nav=page.getByRole('navigation',{name:'Market workspaces',exact:true});
  await expect(nav.getByRole('link',{name:'Overview',exact:true})).toHaveAttribute('aria-current','page');
  await expectWholeNavigation(nav,7);
  if(width===320||width===1440)await nav.screenshot({path:testInfo.outputPath(`market-navigation-${width}.png`)});
  if(width===320){
    // Measure text geometry under a larger system-font surrogate as well.
    await page.addStyleTag({content:'.app-workspace-nav a{font-family:"DejaVu Sans",sans-serif!important;font-size:16px!important}'});
    await expectWholeNavigation(nav,7);
  }
  await nav.getByRole('link',{name:'Line explorer',exact:true}).press('Enter');
  const filter=new URLSearchParams(new URL(page.url()).hash.split('?')[1]);
  expect(Object.fromEntries(filter)).toEqual({origin:'IN',period:'2026-08',view:'records'});
  await expect(nav.getByRole('link',{name:'Line explorer',exact:true})).toHaveAttribute('aria-current','page');
  await page.goBack();
  await expect(nav.getByRole('link',{name:'Overview',exact:true})).toHaveAttribute('aria-current','page');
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
