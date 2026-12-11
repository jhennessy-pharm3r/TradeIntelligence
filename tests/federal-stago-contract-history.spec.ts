import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('federal procurement reader keeps a base contract and its amendments together '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/organization?country=CA');
 const start=page.getByRole('link',{name:'Review federal Stago Canada procurement',exact:true});
 await expect(start).toBeVisible();
 await start.press('Enter');
 const list=page.getByRole('region',{name:'Federal Stago Canada procurement'});
 await expect(list.getByRole('heading',{name:'Federal Stago Canada procurement'})).toBeFocused();
 await expect(list.getByRole('status')).toHaveText('8 contracts in view');
 await expect(list.getByRole('link',{name:/2017 analyzer award/})).toHaveCount(1);
 const search=list.getByRole('searchbox',{name:'Find a federal Stago Canada contract'});
 await search.fill('CW2405418');
 const card=list.getByRole('link',{name:/CW2405418/});
 await expect(list.getByRole('status')).toHaveText('1 contract in view');
 const idText=card.getByText('CW2405418',{exact:true});
 await expect(idText).toBeVisible();
 expect(await idText.evaluate(node=>{
  const r=document.createRange();r.selectNodeContents(node);return r.getClientRects().length;
 })).toBe(1);

 await card.press('Enter');
 const contract=page.getByRole('region',{name:'CanadaBuys contract CW2405418'});
 await expect(contract.getByRole('heading',{name:'CanadaBuys contract CW2405418'})).toBeFocused();
 await expect(contract).toContainText('one contract number with 2 published versions');
 await expect(contract).toContainText('CAD 11,247.60');
 await expect(contract).toContainText('CAD 22,495.20');
 await contract.getByText('Version 000 · award dated 2025-11-26',{exact:true}).press('Enter');
 await expect(contract).toContainText('“Amendment value,” but the download identifies this version as the original contract');
 await contract.getByText('Original download records (2)',{exact:true}).first().press('Enter');
 await expect(contract.getByText(/logical record/).first()).toBeVisible();
 await page.goBack();
 await expect(search).toHaveValue('CW2405418');
 await expect(card).toBeFocused();
 await page.goto('/#/organization?country=FR&q=CW2405418');
 await expect(contract).toHaveCount(0);
 await page.goto('/#/products?country=CA&q=canadabuys-cw2405418');
 await expect(contract).toHaveCount(0);
 await page.goto('/#/organization?country=CA&q=canadabuys-w6369-19a026%2F001%2Fpv');
 const stand=page.getByRole('region',{name:'CanadaBuys contract W6369-19A026/001/PV'});
 await expect(stand).toContainText('CAD 0.00 for this standing offer');
 await expect(stand).toContainText('does not mean no purchases were made');
 await expect(stand).toContainText('Version 008');
 await expect(stand).toContainText('Amend 007');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

for(const width of [320,430,520,768,1440])test('federal procurement keeps every contract identifier readable at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/organization?country=CA&q=canadabuys-stago-contracts');
 const region=page.getByRole('region',{name:'Federal Stago Canada procurement'});
 await expect(region.getByRole('status')).toHaveText('8 contracts in view');
 const ids=await region.locator('.records > li > a').evaluateAll(cards=>cards.map(card=>{
  const id=card.querySelector(':scope > span')??card.querySelector('strong')!;
  const range=document.createRange();
  range.selectNodeContents(id);
  const box=card.getBoundingClientRect();
  const rects=Array.from(range.getClientRects());
  return {id:id.textContent,lines:rects.length,inside:rects.every(r=>r.left>=box.left&&r.right<=box.right)};
 }));
 expect(ids).toHaveLength(8);
 expect(new Set(ids.map(r=>r.id)).size).toBe(8);
 expect(ids.filter(r=>r.lines!==1||!r.inside)).toEqual([]);
});
