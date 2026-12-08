import {test,expect} from '@playwright/test';

for(const width of [320,1440])test(`Buenos Aires procurement retains sources, amounts and scope at ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:850});
  await page.goto('/#/products?q=Destiny+Plus');
  const panel=page.getByRole('region',{name:'Buenos Aires: equipment loans and supply awards',exact:true});
  const illia=panel.getByRole('region',{name:'Hospital Illia: one Destiny Plus serial',exact:true});
  const argerich=panel.getByRole('region',{name:'Hospital Argerich: separate supply award',exact:true});
  await expect(illia.getByRole('listitem')).toHaveCount(5);
  await expect(illia).toContainText('PLUS-15H11414');
  await expect(illia).toContainText('ARS 789,362');
  await expect(argerich).toContainText('ARS 11,974,555.96');
  await expect(argerich).toContainText('no usable Destiny Plus serial');
  await expect(panel).not.toContainText('118/HQ/24');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await illia.getByRole('link',{name:'428-1609-LPU18',exact:true}).click();
  await expect(page).toHaveURL(/q=428-1609-LPU18&country=AR/);
  await expect(illia.getByRole('listitem')).toHaveCount(1);
  await expect(argerich).toHaveCount(0);
  await page.goBack();
  await expect(illia.getByRole('listitem')).toHaveCount(5);
  await page.goto('/#/organization?q=16H30202&country=AR');
  await expect(argerich).toContainText('16H30202');
  await expect(illia).toHaveCount(0);
  await page.goto('/#/products?q=Destiny+Plus&country=BR');
  await expect(panel).toHaveCount(0);
});
