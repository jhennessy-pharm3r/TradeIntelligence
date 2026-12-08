import {test,expect} from '@playwright/test';

for(const width of [320,1440])test(`Canada parent licence and child dates stay separate at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=13243&country=CA');
  const region=page.getByRole('region',{name:'Canadian device licences by filed company'});
  await expect(region).toBeVisible();
  const parent=region.getByRole('article');
  await expect(parent).toHaveCount(1);
  await expect(parent.getByRole('heading')).toHaveText('PLATELIN REAGENTS · licence 13243');
  await expect(parent.getByText('Issued / active',{exact:true})).toBeVisible();
  await expect(parent.getByText('Device end date:',{exact:false}).filter({hasText:'2010-11-01'})).toBeVisible();
  await expect(parent.getByRole('listitem')).toHaveCount(3);
  const exactChild=parent.getByRole('link',{name:'PLATELIN · device 165256'});
  await exactChild.click();
  await expect(page).toHaveURL(/q=13243%2F165256&country=CA$/);
  await expect(parent.getByRole('listitem')).toHaveCount(1);
  await expect(parent.getByRole('link',{name:'Open exact Health Canada device'})).toHaveAttribute('href',/device\/\?id=165256&/);
  await page.goBack();
  await expect(parent.getByRole('listitem')).toHaveCount(3);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await page.goto('/#/products?q=92654&country=CA');
  await expect(parent.getByText('Discontinued at renewal',{exact:true})).toBeVisible();
  await expect(parent.getByRole('link',{name:'CY-QUANT VASP/P2Y12 · device 597760'})).toBeVisible();
  await page.goto('/#/products?q=92654&country=BR');
  await expect(region).toHaveCount(0);
});

for(const width of [320,1440])test(`Exact Canadian identifiers lead Product 360 at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=N04000&country=CA');
  const region=page.getByRole('region',{name:'Canadian device licences by filed company'});
  const analyticalHeading=page.getByRole('heading',{name:'Product identity and registration evidence'});
  await expect(region).toHaveCount(1);
  await expect(region.getByRole('article')).toHaveCount(1);
  await expect(region.getByRole('listitem')).toHaveCount(1);
  await expect(region.getByText('Canadian filed identifier: N04000',{exact:true})).toBeVisible();
  await expect(region).toContainText('This is not a shared UDI');
  await expect(region.getByRole('link',{name:'Open exact Health Canada identifier (new tab)'}))
    .toHaveAttribute('href',/deviceidentifier\/\?id=214096&/);
  await expect(region.getByRole('link',{name:'Open U.S. label record (new tab)'}))
    .toHaveAttribute('href',/di=05391521421012$/);
  const r=await region.boundingBox(),a=await analyticalHeading.boundingBox();
  expect(r).not.toBeNull();
  expect(a).not.toBeNull();
  expect(r!.y).toBeLessThan(a!.y);
  await page.goto('/#/products?q=7502&country=CA');
  await expect(region.getByRole('article')).toHaveCount(1);
  await expect(region.getByRole('link',{name:'CY-QUANT VASP/P2Y12 · device 597760'})).toBeVisible();
  await expect(region).toContainText('Identifier end date: 2015-11-03');
  await expect(region).toContainText('This does not make the Canadian licence current');
  await page.goto('/#/products?q=7014&country=CA');
  await expect(region.getByRole('link',{name:'PLT VASP/P2Y12 · device 794716'})).toBeVisible();
  await expect(region.getByRole('link',{name:'Open BioCytex catalogue evidence (new tab)'}))
    .toHaveAttribute('href',/plt-vaspp2y12\/$/);
  await page.goto('/#/products?q=05391521421012&country=CA');
  await expect(analyticalHeading).toBeVisible();
  await expect(region).toHaveCount(0);
  await page.goto('/#/products?country=CA');
  await expect(region).toHaveCount(1);
  const b=await region.boundingBox(),c=await analyticalHeading.boundingBox();
  expect(b).not.toBeNull();
  expect(c).not.toBeNull();
  expect(b!.y).toBeGreaterThan(c!.y);
  await page.goto('/#/products?q=N04000&country=BR');
  await expect(analyticalHeading).toBeVisible();
  await expect(region).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
});
