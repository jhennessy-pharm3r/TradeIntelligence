import {expect,test} from '@playwright/test';
import {readdirSync,readFileSync} from 'node:fs';

test('shared procurement group keeps New Zealand notices separate from the US order, offline at 320px',async({page,context},info)=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outbound.push(r.request().url());return r.abort();
  });
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/products');
  const group=page.getByRole('region',{name:'Public procurement records',exact:true});
  const form=page.getByRole('search'), search=form.getByRole('textbox');
  const jurisdiction=form.getByLabel('Evidence jurisdiction');
  await expect(group).toHaveCount(1);
  await expect(group).toContainText('not included in published findings or downloads');
  await expect(group.getByRole('link',{name:'View U.S. purchase-order evidence'})).toBeVisible();
  await expect(jurisdiction.locator('optgroup[label="Supporting product records"] option[value="NZ"]')).toHaveText('New Zealand');
  await context.setOffline(true);
  await search.fill('Pharmac');await search.press('Enter');
  const entry=group.getByRole('link',{name:'View New Zealand listing evidence'});
  await expect(entry).toHaveAttribute('href','#/products?q=Pharmac&country=NZ');
  await expect(group.getByRole('link',{name:'View U.S. purchase-order evidence'})).toHaveCount(0);
  await entry.press('Enter');
  const pane=page.getByRole('group',{name:'Selected public procurement evidence'});
  await expect(pane).toBeFocused();
  await expect(page).toHaveURL(/#\/products\?q=Pharmac&country=NZ$/);
  await expect(search).toHaveValue('Pharmac');
  await expect(jurisdiction).toHaveValue('NZ');
  await expect(pane).toContainText('two publications, not two agreements');
  await expect(pane).toContainText('one nonexclusive national listing amendment');
  await expect(pane).toContainText('do not verify an Australian legal identifier, a New Zealand branch, ownership');
  await expect(pane).toContainText('do not establish a current contract, what a hospital purchased, delivery, shipment or product identity or authorization');
  const proposal=pane.getByRole('article',{name:'Consultation',exact:true});
  const decision=pane.getByRole('article',{name:'Listing decision announcement',exact:true});
  await expect(proposal.getByText('Diagnostica Stago Pty Ltd',{exact:true})).toBeVisible();
  await expect(decision.getByText('Diagnostica Stago Pty Limited',{exact:true})).toBeVisible();
  for(const [target,dates] of [[proposal,['2024-06-13','2024-07-25','2024-10-01','2024-06-12']],
    [decision,['2024-09-24','2024-10-01','2024-09-13']]] as const){
    for(const date of dates){await expect(target.getByText(date,{exact:true})).toBeVisible();}
  }
  await expect(pane).toContainText('Pharmac | Te Pātaka Whaioranga');
  await expect(decision).toContainText('Page heading and labelled page date');
  await expect(decision).toContainText('Part III of Section H of the Pharmaceutical Schedule');
  await decision.getByText('Audit original decision',{exact:true}).press('Enter');
  await expect(decision).toContainText('db2774766712eb3ce7441fe97a59f67237a93f82976bafdf3e5003875989c45b');
  await expect(decision.getByRole('link',{name:'Open original Pharmac decision (new tab)'})).toHaveAttribute('href',/^https:\/\/www\.pharmac\.govt\.nz\//);
  await expect(page.getByRole('region',{name:'Findings you can verify'})).toContainText('0 records');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await group.screenshot({path:info.outputPath('pharmac-procurement-320.png')});
  await page.goBack();
  await expect(search).toHaveValue('Pharmac');
  await expect(jurisdiction).toHaveValue('');
  await expect(entry).toBeFocused();
  await expect(decision).toHaveCount(0);
  await page.goForward();
  await expect(pane).toBeFocused();
  await expect(decision).toBeVisible();
  await search.fill('Triolab');await search.press('Enter');
  await expect(pane.getByRole('status')).toContainText('No reviewed New Zealand listing process matches this search');
  await expect(pane.getByRole('article')).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('national procurement records cannot leak to another page, country, canonical detail or export',async({page})=>{
  const group=page.getByRole('region',{name:'Public procurement records',exact:true});
  for(const route of ['products?country=IT','products?country=NZ&record=gudid-03607450590265',
    'organization?country=NZ','trade?country=NZ','partners?country=NZ','regulation?country=NZ','evidence?country=NZ']){
    await page.goto('/#/'+route);
    await expect(page.getByRole('region',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(group).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
});

test('only minimum rights-scoped source facts are shipped; canonical bytes are unchanged',()=>{
  const code=readdirSync('dist/assets').filter(n=>n.endsWith('.js')).map(n=>readFileSync('dist/assets/'+n,'utf8')).join('');
  expect(code).toContain('db2774766712eb3ce7441fe97a59f67237a93f82976bafdf3e5003875989c45b');
  expect(code).not.toMatch(/76130555949|130555949|655854|2caa7dd844137f6512b3e0502a286746d432eb8a05c5805cb06900e43070d46b|D9D8BB5D-B632-0C5A-AA98CB41E5BC61F0/);
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});

test('New Zealand is discoverable in the native Products picker at desktop width',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/#/products');
  const group=page.getByRole('region',{name:'Public procurement records',exact:true});
  const picker=page.getByLabel('Evidence jurisdiction');
  await expect(group).toHaveCount(1);
  await picker.focus();
  await picker.selectOption('NZ');
  await expect(page).toHaveURL(/#\/products\?country=NZ$/);
  await expect(group.getByRole('article')).toHaveCount(2);
  await expect(group.getByText('136730-2026',{exact:false})).toHaveCount(0);
  await expect(group.getByRole('region',{name:'U.S. purchase-order evidence'})).toHaveCount(0);
  await expect(picker).toBeFocused();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
  await page.goBack();
  await expect(picker).toHaveValue('');
  await expect(group.getByRole('link',{name:'View New Zealand listing evidence'})).toBeVisible();
});
