import {expect,test} from '@playwright/test';

const primaryHeadings=[
  ['#/overview','Stago group intelligence'],['#/products','Products & materials'],
  ['#/global-network','Global knowledge graph'],['#/overview?at-atlas-view=workspace','Global atlas'],
  ['#/regulation','Regulatory exposure'],['#/evidence','Evidence library'],
] as const;

for(const width of [320,1440])test(`main workspaces use a short page heading and retain their explanation at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  for(const [route,title] of primaryHeadings){
    await page.goto('/'+route);
    const heading=page.getByRole('heading',{level:1,name:title,exact:true});
    const intro=heading.locator('..');
    await expect(heading).toBeVisible();
    await expect(intro).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
    await expect(intro.locator('.page-description')).toBeVisible();
    const {fontSize,overflow}=await heading.evaluate(element=>({
      fontSize:parseFloat(getComputedStyle(element).fontSize),
      overflow:document.documentElement.scrollWidth>innerWidth,
    }));
    expect(fontSize).toBeGreaterThanOrEqual(20);
    expect(overflow).toBe(false);
  }
  await page.goto('/#/organization');
  const specialist=page.getByRole('heading',{level:1,name:'Organization',exact:true});
  await expect(specialist.locator('..')).toHaveCSS('background-color','rgb(255, 255, 255)');
});
