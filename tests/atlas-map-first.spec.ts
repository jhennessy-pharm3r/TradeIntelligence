import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
  test(`dedicated Atlas shows the map at the initial scroll position and preserves scope controls at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?country=US&geo=FR&at-atlas-layer=mapped-business-address&at-atlas-view=workspace');
    const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
    const map=atlas.getByRole('region',{name:'Mapped business addresses · map',exact:true});
    await expect(map).toBeVisible();
    const initial=await map.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return {top:r.top,visible:Math.min(r.bottom,innerHeight)-Math.max(r.top,0),scroll:scrollY};
    });
    expect(initial.scroll).toBe(0);
    expect(initial.top).toBeLessThan(width===320?560:400);
    expect(initial.visible).toBeGreaterThanOrEqual(width===320?320:475);
    const controls=page.getByRole('search').filter({has:page.getByLabel('Search published evidence',{exact:true})});
    await expect(controls).toHaveCount(1);
    expect(await controls.evaluate(el=>!!(el.compareDocumentPosition(document.querySelector('.atlas-map')!)&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
    const jurisdiction=controls.getByRole('combobox',{name:/^Evidence jurisdiction\b/});
    const geography=atlas.getByText('Atlas geography · France',{exact:true});
    const layer=atlas.getByLabel('Evidence layer',{exact:true});
    await expect(layer).toHaveValue('mapped-business-address');
    await expect(geography).toBeVisible();
    await expect(jurisdiction).toHaveValue('US');
    await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(1);
    await jurisdiction.selectOption('DE');
    await expect(page).toHaveURL(/country=DE&geo=FR/);
    await expect(geography).toBeVisible();
    await expect(layer).toHaveValue('mapped-business-address');
    await expect(atlas.getByText('This layer does not apply to the current evidence filters.')).toBeVisible();
    await page.goBack();
    await expect(jurisdiction).toHaveValue('US');
    await expect(geography).toBeVisible();
    await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('embedded organization map keeps the original page filters and visible atlas title',async({page})=>{
  await page.goto('/#/organization?geo=FR&at-atlas-layer=mapped-business-address');
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const title=atlas.getByRole('heading',{name:'Global evidence atlas',exact:true});
  await expect(title).toBeVisible();
  expect(await title.evaluate(el=>el.getBoundingClientRect().width)).toBeGreaterThan(100);
  await expect(page.getByRole('region',{name:'Published evidence filters'})).toHaveCount(0);
  await expect(page.getByRole('search').getByLabel('Evidence jurisdiction')).toBeVisible();
});

test('dedicated bundled map keeps a selected address centered through resize, table toggle and reload',async({page},info)=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  const route='/#/organization?geo=DE&at-atlas-layer=mapped-business-address&at-atlas-view=workspace&at-atlas-address=fda-facility-3003943960';
  await page.setViewportSize({width:1440,height:900});
  await page.goto(route);
  const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
  const map=atlas.getByRole('region',{name:'Mapped business addresses · map',exact:true});
  const marker=map.locator('[data-atlas-address="fda-facility-3003943960"]');
  const centered=async()=>{
    await expect(map).toHaveAttribute('data-atlas-center','52,9');
    await expect.poll(()=>marker.evaluate(el=>{
      const point=el.getBoundingClientRect(),canvas=el.closest('.atlas-map')?.getBoundingClientRect();
      if(!canvas)return Infinity;
      return Math.max(Math.abs((point.left+point.right-canvas.left-canvas.right)/2),
        Math.abs((point.top+point.bottom-canvas.top-canvas.bottom)/2));
    })).toBeLessThan(5);
    await expect(page).toHaveURL(/geo=DE.*at-atlas-address=fda-facility-3003943960$/);
    await expect(atlas.getByText('Atlas geography · Germany',{exact:true})).toBeVisible();
  };
  await centered();
  const desktopWidth=await map.evaluate(el=>el.clientWidth);
  const zoom=await map.getAttribute('data-atlas-zoom');
  await page.setViewportSize({width:320,height:900});
  await expect.poll(()=>map.evaluate(el=>el.clientWidth)).toBeLessThan(300);
  await centered();
  await expect(map).toHaveAttribute('data-atlas-zoom',zoom!);
  await page.screenshot({path:info.outputPath('lemgo-atlas-mobile-resize.png')});
  await page.setViewportSize({width:1440,height:900});
  await expect.poll(()=>map.evaluate(el=>el.clientWidth)).toBe(desktopWidth);
  await centered();
  await atlas.getByRole('button',{name:'Hide evidence table',exact:true}).click();
  await expect.poll(()=>map.evaluate(el=>el.clientWidth)).toBeGreaterThan(desktopWidth);
  await centered();
  await atlas.getByRole('button',{name:'Show evidence table',exact:true}).click();
  await expect.poll(()=>map.evaluate(el=>el.clientWidth)).toBe(desktopWidth);
  await centered();
  await page.setViewportSize({width:700,height:450});
  await centered();
  await page.reload();
  await centered();
  await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(1);
  expect(errors).toEqual([]);
});
