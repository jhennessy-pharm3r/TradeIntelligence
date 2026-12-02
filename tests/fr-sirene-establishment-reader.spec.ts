import {expect,test} from '@playwright/test';

test('French registry receipts are exact, keyboard-readable at 320px, and require no outbound request',async({page,context})=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1')return r.continue();
    outbound.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/organization?q=Gennevilliers');
  const reader=page.getByRole('region',{name:'French Sirene register evidence'});
  const entry=reader.getByRole('link',{name:'View French Sirene evidence'});
  await expect(entry).toHaveAttribute('href','#/organization?q=Gennevilliers&country=FR');
  await expect(reader.getByRole('article')).toHaveCount(0);
  await entry.focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/organization\?q=Gennevilliers&country=FR$/);
  const search=page.getByRole('search');
  await expect(search.getByLabel('Evidence jurisdiction')).toHaveValue('FR');
  const rows=reader.getByRole('region',{name:'Selected establishment entries'});
  await expect(rows.getByRole('article')).toHaveCount(2);
  const unit=reader.getByRole('article',{name:'Common legal unit: SIREN 305151409'});
  await expect(unit).toContainText('SAS (registry code 5710)');
  const first=rows.getByRole('article',{name:'SIRET 30515140900094'});
  const second=rows.getByRole('article',{name:'SIRET 30515140900128'});
  await expect(first).toContainText('GENNEVILLIERS');
  await expect(first).toContainText('2006-01-01');
  await expect(first).toContainText('21.20Z');
  await expect(first).toContainText('21.20Y');
  await expect(second).toContainText('Secondary establishment');
  await expect(second).toContainText('2012-05-01');
  await expect(second).toContainText('82.19Z');
  await expect(second).toContainText('82.10Y');
  await expect(rows).not.toContainText('TAVERNY');
  await expect(reader).toContainText('2027-01-01');
  await expect(reader).toContainText('underlying Sirene dataset');
  await expect(reader).toContainText('their HTML was not captured or hashed');
  const foldout=second.locator('summary');
  await foldout.focus();
  await page.keyboard.press('Space');
  await expect(foldout).toBeFocused();
  await expect(second.locator('code').nth(0)).toHaveText('results[siren=305151409].matching_etablissements[siret=30515140900128]');
  await expect(second.locator('code').nth(1)).toHaveText('14add624f0d10ebf06f6d3e02cb8984a77bdec58dfde0be627b9a8ba48e8ab76');
  await expect(second.getByRole('link',{name:'Open indexed Annuaire locator (new tab)'}))
    .toHaveAttribute('href','https://annuaire-entreprises.data.gouv.fr/etablissement/30515140900128');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page).toHaveURL(/#\/organization\?q=Gennevilliers$/);
  await expect(search.getByLabel('Search published evidence')).toHaveValue('Gennevilliers');
  await expect(search.getByLabel('Evidence jurisdiction')).toHaveValue('');
  await expect(entry).toBeVisible();
  await expect(rows).toHaveCount(0);
  await page.goForward();
  await expect(rows.getByRole('article')).toHaveCount(2);

  const q=search.getByLabel('Search published evidence');
  await q.fill('30515140900144');
  await q.press('Enter');
  const third=rows.getByRole('article',{name:'SIRET 30515140900144'});
  await expect(rows.getByRole('article')).toHaveCount(1);
  await expect(third).toContainText('TAVERNY');
  await expect(third).toContainText('2023-07-17');
  await expect(third).toContainText('72.19Z');
  await expect(third).toContainText('72.10H');
  await q.fill('2245451');
  await q.press('Enter');
  await expect(reader).toContainText('No selected Sirene records match this search');
  await expect(rows).toHaveCount(0);
  await expect(reader).not.toContainText(/AVENUE|125|1900-01-01|2245451/);
  expect(outbound).toEqual([]);
});

test('French supporting evidence stays out of other jurisdictions, source routes, FEI and downloads',async({page})=>{
  const reader=page.getByRole('region',{name:'French Sirene register evidence'});
  await page.goto('/#/organization?country=PK');
  await expect(page.getByRole('region',{name:'Pakistan supporting source evidence'})).toBeVisible();
  await expect(reader).toHaveCount(0);
  for(const url of [
    '/organization?country=US','/organization?country=FR&record=30515140900128',
    '/partners?country=FR','/evidence?country=FR&q=30515140900128',
  ]){
    await page.goto('/#'+url);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(reader).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:/Download CSV/})).toBeDisabled();
  await expect(page.getByRole('button',{name:/Download JSON/})).toBeDisabled();
});
