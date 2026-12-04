import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('historical reagent component leads to its original FDA page and Back at '+width,async({page,context,baseURL},info)=>{
  const origin=new URL(baseURL!).origin,unexpected:string[]=[],errors:string[]=[];
  await context.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();unexpected.push(route.request().url());return route.abort();});
  page.on('pageerror',e=>errors.push(e.message));
  await page.setViewportSize({width,height:900});
  await page.goto('/#/regulation?country=US&geo=FR');
  const overview=page.getByRole('region',{name:'Regulatory exposure overview'});
  const materials=overview.getByRole('region',{name:'Material investigation register'});
  const historical=materials.getByRole('region',{name:'Historical reagent observations'});
  const bovine=historical.getByRole('button',{name:/Bovine factor Xa.*Historical documented component/});
  const ufh=historical.getByRole('button',{name:/Unfractionated heparin.*UFH.*Measured analyte/});
  const lmwh=historical.getByRole('button',{name:/Low molecular weight heparin.*LMWH.*Measured analyte/});
  await expect(historical.getByRole('button')).toHaveCount(4);
  if(width===320){
    // Check that the actual first control fits on screen, with clearance for
    // native browser font metrics, rather than pinning a single font's pixel.
    const first=(await bovine.boundingBox())!;
    expect(first.y).toBeLessThan(700);
    expect(first.y+first.height).toBeLessThan(860);
  }
  await expect(ufh).toBeVisible();
  await expect(lmwh).toBeVisible();
  await expect(materials.getByRole('row')).toHaveCount(5);
  await bovine.press('Enter');
  const selection=overview.getByRole('region',{name:'Bovine factor Xa · STA Liquid Anti-Xa',exact:true});
  await expect(selection.getByRole('heading')).toBeFocused();
  await expect(selection.getByText('Historical documented component',{exact:true})).toBeVisible();
  await expect(selection.getByText('Applicability not assessed',{exact:true})).toBeVisible();
  await expect(selection.getByText(/UFH and LMWH are analytes/)).toBeVisible();
  await expect(selection.getByText(/Exact REF\/UDI, current composition/)).toBeVisible();
  const opener=selection.getByRole('link',{name:'Read FDA review K111822 · PDF page 2',exact:true});
  await expect(page).toHaveURL(/country=US&geo=FR&at-rex-material=historical-anti-xa-factor$/);
  await opener.press('Enter');
  const source=overview.getByRole('region',{name:'FDA review K111822 · PDF page 2',exact:true});
  await expect(source.getByRole('heading')).toBeFocused();
  await expect(source.getByText('K111822 · PDF page 2 · I. Device Description',{exact:true})).toBeVisible();
  await expect(source.getByText('U.S. Food and Drug Administration',{exact:true})).toBeVisible();
  await expect(source.getByRole('link',{name:'Open FDA review page (new tab)'})).toHaveAttribute('href','https://www.accessdata.fda.gov/cdrh_docs/reviews/K111822.pdf#page=2');
  await expect(source.getByRole('link',{name:'Open FDA decision record (new tab)'})).toHaveAttribute('href',/\?ID=K111822$/);
  await expect(page).toHaveURL(/at-rex-material=historical-anti-xa-factor&at-rex-view=source$/);
  const sourceUrl=page.url();
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect(bovine).toHaveAttribute('aria-pressed','true');
  await page.goForward();
  await expect(source.getByRole('heading')).toBeFocused();
  await page.goto(sourceUrl);
  await expect(source.getByRole('heading')).toBeVisible();
  await ufh.press('Enter');
  const analyte=overview.getByRole('region',{name:'Unfractionated heparin · STA Liquid Anti-Xa',exact:true});
  await expect(analyte.getByText('Measured analyte — not ingredient evidence',{exact:true})).toBeVisible();
  await expect(analyte.getByRole('link',{name:'Read FDA review K111822 · PDF page 1'})).toBeVisible();
  await materials.getByRole('button',{name:'Select Plastic · Cuvette · REF 39430',exact:true}).press('Enter');
  await expect(overview.getByRole('region',{name:'Plastic · REF 39430',exact:true})).toBeVisible();
  await expect(analyte).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.screenshot({path:info.outputPath('historical-material-register-'+width+'.png')});
  for(const query of [
    'at-rex-material=historical-anti-xa-factor&at-rex-material=39430-plastic',
    'at-rex-material=historical-anti-xa-factor&at-rex-view=source&at-rex-view=source',
    'at-rex-material=39430-plastic&at-rex-view=source',
    'at-rex-material=historical-other-family&at-rex-view=source',
  ]){
    await page.goto('/#/regulation?'+query);
    await expect(overview.getByRole('heading',{name:'Select a material observation',exact:true})).toBeVisible();
    await expect(source).toHaveCount(0);
  }
  expect(errors).toEqual([]);
  expect(unexpected).toEqual([]);
});
