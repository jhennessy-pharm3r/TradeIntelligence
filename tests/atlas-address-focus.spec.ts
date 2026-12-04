import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`clearing an Atlas address keeps keyboard focus in its evidence row at ${width}px`,async({page,context})=>{
  const errors:string[]=[],external:string[]=[];
  page.on('pageerror',err=>errors.push(err.message));
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  await page.setViewportSize({width,height:900});
  const id='fda-facility-3003943960';
  await page.goto('/#/organization?geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace&at-atlas-address='+id);
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const locate=atlas.getByRole('button',{name:'Locate mapped business address',exact:true});
  const clear=atlas.getByRole('button',{name:'Clear address selection',exact:true});
  await expect(atlas.locator('.leaflet-container')).toBeVisible();
  await expect(locate).toHaveAttribute('aria-pressed','true');
  await clear.focus();
  await expect(clear).toBeFocused();
  await page.keyboard.press(width===320?'Enter':'Space');
  await expect(page).not.toHaveURL(/at-atlas-address=/);
  await expect(clear).toHaveCount(0);
  await expect(locate).toHaveAttribute('aria-pressed','false');
  await expect(locate).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(atlas.getByRole('link',{name:'Read atlas evidence for '+id,exact:true})).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(new RegExp('at-atlas-address='+id+'$'));
  await expect(locate).toHaveAttribute('aria-pressed','true');
  await expect(clear).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('pointer clearing leaves keyboard focus alone and retains the Atlas scope',async({page})=>{
  await page.setViewportSize({width:320,height:900});
  const route='/#/organization?geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace';
  await page.goto(route+'&at-atlas-address=fda-facility-3003943960');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const locate=atlas.getByRole('button',{name:'Locate mapped business address',exact:true});
  const clear=atlas.getByRole('button',{name:'Clear address selection',exact:true});
  await expect(locate).toHaveAttribute('aria-pressed','true');
  await clear.click();
  await expect(page).toHaveURL(/#\/organization\?geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace$/);
  await expect(clear).toHaveCount(0);
  await expect(locate).toHaveAttribute('aria-pressed','false');
  await expect(locate).not.toBeFocused();
  await page.goBack();
  await expect(locate).toHaveAttribute('aria-pressed','true');
});
