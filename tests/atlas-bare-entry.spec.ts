import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`Global atlas opens from the public landing URL at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.addInitScript(()=>localStorage.setItem('pharm3r-atlas-mode','offline'));
 const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
 const atlas=nav.getByRole('link',{name:'Global atlas',exact:true});
 const overview=nav.getByRole('link',{name:'Overview',exact:true});
 const title=page.getByRole('heading',{name:'Global atlas',level:1,exact:true});
 const url='/#/overview?at-atlas-view=workspace';
 for(const entry of ['/','/#/']){
  await page.goto(entry);
  const firstUrl=page.url();
  await expect(overview).toHaveAttribute('aria-current','page');
  await expect(atlas).toHaveAttribute('href',url.slice(1));
  const origin=await page.evaluate(()=>performance.timeOrigin);
  await atlas.press('Enter');
  await expect(page).toHaveURL(url);
  await expect(atlas).toHaveAttribute('aria-current','page');
  await expect(title).toBeFocused();
  expect(await page.evaluate(()=>performance.timeOrigin)).toBe(origin);
  const shared=page.url();
  await page.goBack();
  await expect(page).toHaveURL(firstUrl);
  await expect(overview).toHaveAttribute('aria-current','page');
  await page.goForward();
  await expect(title).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(shared);
  await expect(title).toBeVisible();
  await expect(atlas).toHaveAttribute('aria-current','page');
 }
});
