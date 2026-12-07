import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`graph controls, linked groups and truthful material pathways at ${width}px`,async({page,context,baseURL})=>{
  const origin=new URL(baseURL!).origin, outside:string[]=[],errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/*',request=>{
    if(new URL(request.request().url()).origin===origin)return request.continue();
    outside.push(request.request().url());
    return request.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/global-network');
  const workspace=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
  const canvas=workspace.getByRole('region',{name:'Evidence group diagram',exact:true});
  const views=workspace.getByRole('group',{name:'Graph view',exact:true});
  const all=views.getByRole('button',{name:'All connections',exact:true});
  const material=views.getByRole('button',{name:'Material pathways',exact:true});
  const preview=workspace.getByRole('complementary',{name:'Example connection'});
  await expect(all).toHaveAttribute('aria-pressed','true');
  const controls=workspace.getByRole('group',{name:'Graph controls',exact:true});
  const full=controls.getByRole('button',{name:'Open full-screen graph',exact:true});
  await expect(full).toBeVisible();
  expect((await controls.boundingBox())!.y+(await controls.boundingBox())!.height).toBeLessThanOrEqual((await canvas.boundingBox())!.y+1);
  expect((await canvas.boundingBox())!.y).toBeLessThan(width===320?585:465);
  const originalHash=new URL(page.url()).hash;
  const summary=await workspace.locator('.pn-summary').innerText();
  const lineCount=await canvas.locator('svg line').count();
  await expect(canvas.getByRole('button',{name:/FDA device listings.*records/})).toBeVisible();

  await material.press('Enter');
  await expect(material).toHaveAttribute('aria-pressed','true');
  const materialLines=await canvas.locator('svg line').count();
  expect(materialLines).toBeGreaterThan(0);
  expect(materialLines).toBeLessThan(lineCount);
  await expect(workspace.locator('.pn-summary')).toHaveText(summary,{useInnerText:true});
  await expect(preview).toContainText('independently reviewed FDA document');
  await expect(preview).toContainText('Historical evidence does not establish the current formulation');
  await expect(workspace.getByRole('combobox',{name:'Connection layer',exact:true}).locator('option[value="listing-application-primary-code"]')).toHaveCount(0);

  await full.press('Enter');
  const modal=page.getByRole('dialog',{name:'Full-screen Stago relationship graph'});
  await expect(modal.getByRole('button',{name:'Material pathways',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(modal.locator('svg line')).toHaveCount(materialLines);
  await page.keyboard.press('Escape');
  await expect(full).toBeFocused();
  await expect(canvas.locator('svg line')).toHaveCount(materialLines);
  await preview.getByRole('button',{name:'Find this record in the table',exact:true}).press('Enter');
  await expect(workspace.getByRole('heading',{name:'Material evidence',exact:true})).toBeFocused();
  await expect(workspace.getByRole('table',{name:'Records in this group'}).getByRole('button',{name:/Bovine factor Xa/,pressed:true})).toBeVisible();
  await all.press('Enter');
  await expect(canvas.locator('svg line')).toHaveCount(lineCount);
  expect(new URL(page.url()).hash).toBe(originalHash);

  await page.goto('/#/global-network?q=K000528&country=US');
  await material.press('Enter');
  await expect(canvas.locator('svg line')).toHaveCount(0);
  await expect(preview).toContainText('No documented connection for this group in the current layer and evidence scope');
  await expect(workspace.getByRole('table',{name:'Records in this group'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});
