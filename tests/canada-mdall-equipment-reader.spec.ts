import {expect,test} from '@playwright/test';

test('CA MDALL reader keeps dated licence, device and identifier rows separate offline at 320px',async({page,context})=>{
  const external:string[]=[];
  const local:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1'){local.push(u.pathname);return r.continue();}
    external.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:880});
  await page.goto('/#/products?q=812253');
  const panel=page.getByRole('region',{name:'Canada supporting equipment evidence'});
  const rows=panel.getByRole('region',{name:'Reviewed MDALL equipment rows'});
  const controls=panel.getByRole('region',{name:'Checked Max 3 name searches'});
  const entry=page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Canada supporting equipment evidence'});
  const search=page.getByRole('search');
  const jurisdiction=search.getByLabel('Evidence jurisdiction');
  const q=search.getByLabel('Search published evidence');
  await expect(entry).toHaveAttribute('href','#/products?q=812253&country=CA');
  await expect(rows).toHaveCount(0);
  await entry.focus();
  await entry.press('Enter');
  await expect(page).toHaveURL(/#\/products\?q=812253&country=CA$/);
  await expect(jurisdiction).toHaveValue('CA');
  await expect(q).toHaveValue('812253');
  await expect(panel).toContainText('not included in published findings, totals or downloads');
  await expect(panel).toContainText('DIAGNOSTICA STAGO SAS (MDALL company ID 103099)');
  await expect(panel).toContainText('Contains information licensed under the Open Government Licence – Canada.');
  await expect(rows.getByRole('article')).toHaveCount(2);
  await expect(controls).toHaveCount(0);
  const old=rows.getByRole('article',{name:'STA R MAX · licence 69138'});
  const newer=rows.getByRole('article',{name:'STA R MAX · licence 97027'});
  await expect(old).toContainText('Licence first-issue date2005-08-22');
  await expect(old).toContainText('Device added to this licence2015-12-31');
  await expect(old).toContainText('Device removal from this licence2017-03-29');
  await expect(old).toContainText('archived name response, result 1');
  await expect(newer).toContainText('exact device-ID response (single record)');
  await expect(newer).toContainText('Device added to this licence2020-01-06');
  await expect(newer).toContainText('Device removal from this licenceNot shown in this row');
  await expect(newer).toContainText('does not establish a transfer or continuity between licences');
  await expect(old.getByRole('list',{name:'Label identifiers'})).toContainText('59010 · Added 2015-12-31 · Removal: 2017-03-29');
  await expect(newer.getByRole('list',{name:'Label identifiers'})).toContainText('59030 · Added 2020-01-06');
  await old.getByText('Audit sources for licence 69138').click();
  await expect(old.getByRole('link',{name:'Open archived name response (new tab)'})).toHaveAttribute('href',/state=archived/);
  await panel.getByText('Audit company identity source').click();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.goBack();
  await expect(page).toHaveURL(/#\/products\?q=812253$/);
  await expect(q).toHaveValue('812253');
  await expect(jurisdiction).toHaveValue('');
  await expect(entry).toBeVisible();
  await expect(rows).toHaveCount(0);
  await entry.click();
  await expect(jurisdiction).toHaveValue('CA');
  await expect(page.getByRole('group',{name:'Selected supporting register'})).toBeFocused();
  const update=async(text:string)=>{
    await q.fill(text); await search.getByRole('button',{name:'Search',exact:true}).click();
  };
  await update('');
  await expect(rows.getByRole('article')).toHaveCount(4);
  await expect(rows.getByRole('list',{name:'Label identifiers'}).getByRole('listitem')).toHaveCount(9);
  await expect(controls.getByRole('listitem')).toHaveCount(2);
  await update('58989');
  await expect(rows.getByRole('article')).toHaveCount(2);
  await expect(rows.getByRole('article',{name:/STA COMPACT MAX/})).toHaveCount(2);
  await expect(controls).toHaveCount(0);
  await update('STA R MAX 3');
  await expect(rows).toHaveCount(0);
  await expect(controls).toContainText('STA R MAX 3 · 0 rows returned');
  await expect(controls).toContainText('only for the literal MDALL substring requests');
  await expect(controls.getByRole('listitem')).toHaveCount(1);
  await update('Max 3');
  await expect(rows).toHaveCount(0);
  await expect(controls).toHaveCount(0);

  expect(external).toEqual([]);
  expect(local.some(x=>/medical-devices|runtime\.json|\.pdf$|\.zip$/.test(x))).toBeFalsy();
  const bundle=local.find(x=>x.startsWith('/assets/')&&x.endsWith('.js'));
  expect(bundle).toBeTruthy();
  const text=await (await page.request.get(bundle!)).text();
  expect(text).not.toMatch(/nameSearchReceipts|capturedAtUtc|company_status|addr_line_1/);
});

test('Canada support does not appear outside the exact Products scope or enter exports',async({page})=>{
  const panel=page.getByRole('region',{name:'Canada supporting equipment evidence'});
  for(const path of ['/products?country=US','/products?country=CA&record=mdall-97027-812253',
    '/evidence?country=CA','/partners?country=CA','/organization?country=CA']){
    await page.goto('/#'+path);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(panel).toHaveCount(0);
    if(path.includes('evidence')){
      await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
      await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
    }
  }
});
