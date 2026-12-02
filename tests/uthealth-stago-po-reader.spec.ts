import {test,expect} from '@playwright/test';

test('exact UT San Antonio PO is readable at 320px with keyboard scope, offline Back and source audit',async({page,context},info)=>{
  const external:string[]=[],local:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1'){local.push(u.pathname);return r.continue();}
    external.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:880});
  await page.goto('/#/products?q=0001360170');
  const panel=page.getByRole('region',{name:'U.S. purchase-order evidence',exact:true});
  const detail=panel.getByRole('article',{name:'PO 0001360170, line 1'});
  const search=page.getByRole('search');
  const q=search.getByLabel('Search published evidence');
  const jurisdiction=search.getByLabel('Evidence jurisdiction');
  const enter=panel.getByRole('link',{name:'View U.S. purchase-order evidence'});
  await expect(enter).toHaveAttribute('href','#/products?q=0001360170&country=US');
  await expect(detail).toHaveCount(0);
  const asset=local.find(p=>/^\/assets\/index-[\w-]+\.js$/.test(p));
  expect(asset).toBeTruthy();
  const module=await (await page.request.get(asset!)).text();
  expect(module).not.toMatch(/periodContextOnly|reportedIntegrationParticipants|samePoRowsChecked|fiscal-2024|3434086eb15ac50c13c49034dafee2af4c113735fad43a843512af140bd6c2df|d76bf713aa90190125a6d1157870c379e312cd930d2c797a1b0330b63ad2b43c/);
  await context.setOffline(true);

  await enter.focus();
  await enter.press('Enter');
  await expect(page).toHaveURL(/#\/products\?q=0001360170&country=US$/);
  await expect(q).toHaveValue('0001360170');
  await expect(jurisdiction).toHaveValue('US');
  await expect(panel).toContainText('separate from published finding totals and downloads');
  await expect(detail).toContainText('The University of Texas Health Science Center at San Antonio');
  await expect(detail).not.toContainText('Houston');
  await expect(detail).not.toContainText('2025-09-01');
  await expect(detail).toContainText('Vendor as filedDIAGNOSTICA STAGO INC');
  await expect(detail).toContainText('Item description as printedSTA-R Max3 with Cap Piercing');
  await expect(detail).toContainText('Quantity ordered on this line2 units (EA in the report)');
  await expect(detail).toContainText('Approval date on the order line2024-01-11');
  await expect(detail).toContainText('January 2024 PO Transparency Report, physical page 79, PO 0001360170, line 1');
  await expect(detail).toContainText('Line 2 (freight) and Line 3 (discount). Neither line is equipment.');
  await expect(detail).toContainText('records a quantity ordered, not goods received or delivered');
  await expect(detail).not.toContainText('$');
  await expect(page.getByRole('region',{name:'Findings you can verify'})).toContainText('0 records');
  await detail.getByText('Audit original university report').press('Enter');
  await expect(detail).toContainText('3255195b043cdb458cd597ee8fa55eb98dc0455a07b76d0967ed94c87fc97189');
  await expect(detail.getByRole('link',{name:'Open original report, page 79 (new tab)'})).toHaveAttribute('href',/JAN-PO-Transp-Report\.pdf#page=79$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const screenshot=info.outputPath('uthealth-po-320.png');
  await panel.screenshot({path:screenshot});
  await info.attach('scoped UT San Antonio order at 320px',{path:screenshot,contentType:'image/png'});

  await page.goBack();
  await expect(page).toHaveURL(/#\/products\?q=0001360170$/);
  await expect(q).toHaveValue('0001360170');
  await expect(jurisdiction).toHaveValue('');
  await expect(enter).toBeVisible();
  await expect(detail).toHaveCount(0);
  await enter.click();
  // A hash update can reach the browser before React commits the new form scope.
  // Wait for the controlled route and its rendered result before submitting another query.
  await expect(page).toHaveURL(/#\/products\?q=0001360170&country=US$/);
  await expect(q).toHaveValue('0001360170');
  await expect(jurisdiction).toHaveValue('US');
  await expect(detail).toBeVisible();

  await q.fill('03607450590265');
  await q.press('Enter');
  await expect(page).toHaveURL(/#\/products\?q=03607450590265&country=US$/);
  await expect(q).toHaveValue('03607450590265');
  await expect(jurisdiction).toHaveValue('US');
  await expect(page.getByRole('region',{name:'Findings you can verify'}).getByRole('link',{name:/STA R Max® 59026/})).toBeVisible();
  await expect(panel.getByRole('status')).toContainText('No reviewed purchase-order line matches this search');
  await expect(detail).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/#\/products\?q=0001360170&country=US$/);
  await expect(q).toHaveValue('0001360170');
  await expect(jurisdiction).toHaveValue('US');
  await expect(detail).toBeVisible();
  expect(external).toEqual([]);
  expect(local.every(p=>p==='/'||p==='/data/release.json'||/^\/assets\/index-[\w-]+\.(?:css|js)$/.test(p))).toBe(true);
});

test('PO evidence does not appear in other scopes, on a canonical detail, or in exports',async({page})=>{
  const panel=page.getByRole('region',{name:'U.S. purchase-order evidence',exact:true});
  for(const target of [
    'products?q=0001360170&country=BR','products?q=0001360170&country=US&record=gudid-03607450590265',
    'organization?country=US&q=0001360170','trade?country=US&q=0001360170','partners?q=0001360170','evidence?q=0001360170&country=US',
  ]){
    await page.goto('/#/'+target);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(panel).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
});
