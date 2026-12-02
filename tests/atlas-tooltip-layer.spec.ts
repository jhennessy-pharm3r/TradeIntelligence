import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`exact address tooltip paints above overlapping neutral labels at ${width}px`,async({page,context},info)=>{
  const outbound:string[]=[];
  await context.route('**/*',request=>{
    if(new URL(request.request().url()).hostname==='127.0.0.1')return request.continue();
    outbound.push(request.request().url());return request.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization?at-atlas-view=workspace&geo=DE');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const map=atlas.getByRole('region',{name:/· map$/});
  await expect(map.locator('svg path')).toHaveCount(177);
  await context.setOffline(true);
  await atlas.getByRole('button',{name:'Fit to cohort',exact:true}).press('Enter');
  await atlas.getByRole('button',{name:'Zoom to see regional detail',exact:true}).press('Enter');
  await expect(map.locator('.atlas-reference-river').first()).toBeVisible();
  await atlas.getByLabel('Evidence layer',{exact:true}).selectOption('mapped-business-address');
  const point=map.locator('path[data-atlas-address="fda-facility-3003943960"]');
  await expect(point).toHaveCount(1);
  await point.press('Enter');
  await expect(point).toBeFocused();
  await expect(page).toHaveURL(/at-atlas-address=fda-facility-3003943960/);
  const tooltip=map.locator('.atlas-point-tooltip');
  const neutral=map.locator('.atlas-context-place').filter({hasText:/^Hamburg$/});
  await expect(tooltip).toBeVisible();
  await expect(tooltip.locator('strong')).toHaveText('Lehbrinksweg 59, Lemgo');
  await expect(tooltip).toContainText('Mapped business address only');
  await expect(neutral).toBeVisible();
  await map.scrollIntoViewIfNeeded();
  await map.screenshot({path:info.outputPath(`map-${width}.png`)});

  const paint=await neutral.evaluate(label=>{
    const tooltip=label.closest('.atlas-map')?.querySelector<HTMLElement>('.atlas-point-tooltip');
    if(!tooltip||!(label instanceof HTMLElement))throw Error('Expected both map overlays');
    const a=label.getBoundingClientRect(),b=tooltip.getBoundingClientRect();
    const x0=Math.max(a.left,b.left),x1=Math.min(a.right,b.right);
    const y0=Math.max(a.top,b.top),y1=Math.min(a.bottom,b.bottom);
    if(x0>=x1||y0>=y1)return {overlap:false,paint:null,opacity:null};
    // Both overlays deliberately ignore pointer events. Probe at their actual
    // intersecting pixel only, restoring styles without changing layout/paint order.
    const p=label.style.pointerEvents,q=tooltip.style.pointerEvents;
    label.style.pointerEvents='auto';tooltip.style.pointerEvents='auto';
    try{
      const first=document.elementsFromPoint((x0+x1)/2,(y0+y1)/2)
        .find(el=>tooltip.contains(el)||label.contains(el));
      return {overlap:true,paint:first&&tooltip.contains(first)?'address':'neutral',opacity:getComputedStyle(tooltip).opacity};
    }finally{
      label.style.pointerEvents=p;tooltip.style.pointerEvents=q;
    }
  });
  expect(paint).toEqual({overlap:true,paint:'address',opacity:'1'});
  await expect(tooltip).toHaveCSS('pointer-events','none');
  await expect(neutral).toHaveCSS('pointer-events','none');

  const proof=atlas.getByRole('link',{name:'Read atlas evidence for fda-facility-3003943960'});
  await proof.press('Enter');
  await expect(page.getByRole('heading',{name:'Mapped business-address evidence',exact:true})).toBeVisible();
  await page.goBack();
  await expect(proof).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(outbound).toEqual([]);
});
