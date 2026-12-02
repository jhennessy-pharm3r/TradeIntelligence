import {expect,test} from '@playwright/test';

test('PK support at 320px offline keeps dates, roles, pages and identifier context apart; Back preserves search',async({page,context})=>{
  const outbound:string[]=[];
  const local:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1'){local.push(u.pathname);return r.continue();}
    outbound.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/organization?q=Martin+Dow');
  const reader=page.getByRole('region',{name:'Pakistan supporting source evidence'});
  const roles=reader.getByRole('region',{name:'DRAP meeting minutes: as-reported roles'});
  const cuin=reader.getByRole('region',{name:'Separate CUIN comparison: two source observations'});
  const entry=reader.getByRole('link',{name:'View Pakistan supporting evidence'});
  await expect(entry).toHaveAttribute('href','#/organization?q=Martin+Dow&country=PK');
  await expect(roles).toHaveCount(0);
  await entry.focus();
  await entry.press('Enter');
  await expect(page).toHaveURL(/#\/organization\?q=Martin\+Dow&country=PK$/);
  const search=page.getByRole('search');
  const query=search.getByLabel('Search published evidence');
  await expect(query).toHaveValue('Martin Dow');
  await expect(search.getByLabel('Evidence jurisdiction')).toHaveValue('PK');
  await expect(reader).toContainText('separate from published findings, totals and downloads');
  await expect(roles.getByRole('article')).toHaveCount(3);
  const first=roles.getByRole('article',{name:'Meeting 92 · printed row 6'});
  const later=roles.getByRole('article',{name:'Meeting 93 · printed row 20'});
  await expect(first).toContainText('PDF page 6, row 6. Agenda III(a); header on PDF page 4.');
  await expect(later).toContainText('PDF page 27, row 20. Agenda III; header on PDF page 18.');
  await expect(roles.getByRole('article',{name:'Meeting 93 · printed row 21'})).toBeVisible();
  await expect(first).toContainText('M/s Martin Dow Specialties (Pvt) Limited');
  await expect(first).toContainText('Diagnostic Stago S.A.S.');
  await expect(first).toContainText('DIAGNOSTICA STAGO S.A.S.');
  await expect(first).toContainText('Taverny');
  await expect(first).toContainText('Not labeled in the site block.');
  await expect(first).toContainText('2025-06-30');
  await expect(later).toContainText('2025-07-16');
  await first.getByText('DRAP meeting 92 audit source').click();
  await expect(first.getByRole('link',{name:/Open original DRAP meeting 92/})).toHaveAttribute('href',/document\.pdf#page=6$/);
  await expect(first.locator('code')).toHaveText('d82099caf4dc51e3256d131f6b25afa0b2fb0c17383104ddc700582a30b85738');
  await expect(cuin).toContainText('not a link to the DRAP rows');
  await expect(cuin).toContainText('CUIN 63262');
  await expect(cuin).toContainText('CUIN 0063262');
  await expect(cuin).toContainText('2019-04-30');
  await expect(cuin).toContainText('2007-10-29');
  await expect(cuin).toContainText('7 CUIN boxes');
  await expect(cuin).not.toContainText('ELI-00160');
  await expect(reader).not.toContainText(/Merck|2021|2245451/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.goBack();
  await expect(page).toHaveURL(/#\/organization\?q=Martin\+Dow$/);
  await expect(query).toHaveValue('Martin Dow');
  await expect(search.getByLabel('Evidence jurisdiction')).toHaveValue('');
  await expect(entry).toBeVisible();
  await expect(roles).toHaveCount(0);
  await expect(cuin).toHaveCount(0);
  await entry.click();
  await query.fill('ELI-00160');
  await search.getByRole('button',{name:'Search',exact:true}).click();
  await expect(roles.getByRole('article')).toHaveCount(3);
  await expect(cuin).toHaveCount(0);
  await query.fill('0063262');
  await search.getByRole('button',{name:'Search',exact:true}).click();
  await expect(roles).toHaveCount(0);
  await expect(cuin).toBeVisible();
  await query.fill('2245451');
  await search.getByRole('button',{name:'Search',exact:true}).click();
  await expect(reader.getByText('No supporting Pakistan records match this search.')).toBeVisible();

  expect(outbound).toEqual([]);
  expect(local.some(p=>/\.pdf$|runtime\.json|www\.secp|www\.dra/.test(p))).toBeFalsy();
  const bundle=local.find(p=>p.startsWith('/assets/')&&p.endsWith('.js'));
  expect(bundle).toBeTruthy();
  const text=await (await page.request.get(bundle!)).text();
  expect(text).toContain('49bba15dd1c4db77acd1a702f617165411032bb546a9e155c11499661608fb01');
  expect(text).not.toMatch(/%PDF-|registry_nonmatches|content_pin_excluding_single_xid|5af5eab33a28b290180334c1e8f3cf351a2cb1003c65eb3bd33157c184f9a9e5|MARTIN DOW MARKERS LIMITED/);
});

test('PK supporting rows never enter scope for partners, evidence export or other Organization records',async({page})=>{
  const reader=page.getByRole('region',{name:'Pakistan supporting source evidence'});
  for(const path of ['/organization?country=US','/organization?country=PK&record=drap-mdb-92-p6-r6-roles',
    '/partners?country=PK','/evidence?country=PK']){
    await page.goto('/#'+path);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(reader).toHaveCount(0);
    await expect(page.getByText('ELI-00160')).toHaveCount(0);
    if(path.includes('evidence')){
      await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
      await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
    }
  }
});
