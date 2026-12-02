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
  const panel=page.getByRole('region',{name:'Canada equipment source companions'});
  const rows=panel.getByRole('region',{name:'Reviewed MDALL equipment rows'});
  const controls=panel.getByRole('region',{name:'Checked Max 3 name searches'});
  const entry=page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Canada equipment source companions'});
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
  await expect(panel).toContainText('not included as separate findings, totals or downloads');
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
  expect(text).not.toMatch(/first_licence_status_cd|DESTINY MAX - CUVETTE TRAYS|DESTINY MAX - SYSTEM FLUID|ST GENESIA\&type=json|unselectedResponseRows|rightsSources/);
  expect(text).toContain("DESTINY MAX - INSTRUMENT");
});

test('Canada source companions stay scoped and do not disable canonical exports',async({page})=>{
  const panel=page.getByRole('region',{name:'Canada equipment source companions'});
  for(const path of ['/products?country=US','/products?country=CA&record=mdall-97027-812253',
    '/evidence?country=CA','/partners?country=CA','/organization?country=CA']){
    await page.goto('/#'+path);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(panel).toHaveCount(0);
    if(path.includes('evidence')){
      await expect(page.getByRole('button',{name:'Download CSV'})).toBeEnabled();
      await expect(page.getByRole('button',{name:'Download JSON'})).toBeEnabled();
    }
  }
});

test('CA scope adds eight explicit instruments without blending the twelve tuple records',async({page,context},info)=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
    outbound.push(r.request().url());return r.abort();
  });
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/products?q=STA+SATELLITE');
  const nav=page.getByRole('region',{name:'Equipment records by regulator',exact:true});
  const entry=nav.getByRole('link',{name:'View Canada equipment source companions'});
  const panel=page.getByRole('region',{name:'Canada equipment source companions'});
  const region=panel.getByRole('region',{name:'Additional MDALL instrument records'});
  const legacy=panel.getByRole('region',{name:'Reviewed MDALL equipment rows'});
  const search=page.getByRole('search').getByRole('textbox');
  await expect(nav).toContainText('2 of 12 reviewed licence–device records match this search');
  await context.setOffline(true);
  await entry.press('Enter');
  await expect(page.getByRole('group',{name:'Selected supporting register'})).toBeFocused();
  await expect(panel).toContainText('2 of 12 reviewed licence–device records in view');
  await expect(region.getByRole('article')).toHaveCount(2);
  await expect(legacy).toHaveCount(0);
  const a=region.getByRole('article',{name:'STA SATELLITE - ANALYZER · licence 81122'});
  const b=region.getByRole('article',{name:'STA SATELLITE - ANALYZER · licence 83441'});
  await expect(a).toContainText('MDALL internal device ID540434');
  await expect(b).toContainText('MDALL internal device ID543568');
  await expect(a).toContainText('Company ID recorded on parent licence103099');
  await expect(a).toContainText('Name in separate company recordDIAGNOSTICA STAGO SAS');
  await expect(a).toContainText('Device removal from this licence2019-01-10');
  await expect(a).toContainText('Licence end-date fieldNot shown in this row');
  await expect(b).toContainText('Device removal from this licence2019-03-05');
  await expect(a.getByRole('list',{name:'Label identifiers'})).toHaveCount(0);
  await a.getByText('Audit licence 81122, device 540434',{exact:true}).press('Enter');
  await expect(a.getByRole('link',{name:'Open exact device-ID response (new tab)'})).toHaveAttribute('href',/id=540434&type=json$/);
  await expect(a.getByRole('link',{name:'Open exact MDALL company-ID response (new tab)'})).toHaveAttribute('href',/id=103099&type=json$/);
  await expect(a).toContainText('Name response result 3 (1-based)');
  await expect(a).toContainText('SHA-256');
  await expect(panel).toContainText('not included as separate findings, totals or downloads');
  await expect(page.getByRole('region',{name:'Findings you can verify'})).toContainText('2 records in view');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await panel.screenshot({path:info.outputPath('canada-satellite-cohort.png')});
  await page.goBack();
  await expect(entry).toBeFocused();
  await expect(search).toHaveValue('STA SATELLITE');
  await page.goForward();
  await expect(page.getByRole('group',{name:'Selected supporting register'})).toBeFocused();
  const q=async (value:string)=>{await search.fill(value);await search.press('Enter');};
  await q('131868');
  await expect(legacy).toHaveCount(0);
  await expect(region.getByRole('article')).toHaveCount(2);
  const tcoag=region.getByRole('article',{name:/DESTINY MAX - INSTRUMENT/});
  await expect(tcoag).toContainText('Company ID recorded on parent licence131868');
  await expect(tcoag).toContainText('Name in separate company recordTCOAG IRELAND LIMITED');
  await expect(tcoag).toContainText('Licence first-issue date2010-03-02');
  await expect(tcoag).toContainText('Licence end-date field2020-09-30');
  await q('14329');
  await expect(legacy.getByRole('article')).toHaveCount(1);
  await expect(region.getByRole('article')).toHaveCount(1);
  await expect(region.getByRole('article')).toContainText('Device removal from this licenceNot shown in this row');
  await expect(region).toContainText('part of two printed names, not risk-class assessments');
  await q('');
  await expect(legacy.getByRole('article')).toHaveCount(4);
  await expect(legacy.getByRole('list',{name:'Label identifiers'}).getByRole('listitem')).toHaveCount(9);
  await expect(region.getByRole('article')).toHaveCount(8);
  await expect(panel).toContainText('12 of 12 reviewed licence–device records in view');
  await q('cuvette');
  await expect(region).toHaveCount(0);
  await expect(panel).toContainText('No supporting equipment rows match this search');
  expect(outbound).toEqual([]);
});
