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
