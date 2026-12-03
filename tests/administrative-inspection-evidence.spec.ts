import {expect,test} from '@playwright/test';
import {readFileSync,readdirSync} from 'node:fs';

const key='30515140900078';
const exact='#/organization?q='+key+'&country=FR';
const name='French administrative inspection evidence';
for(const width of [320,1440]){
  test(`same-park registry and exact dated visit evidence separate offline at ${width}px`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
      outbound.push(r.request().url());return r.abort();
    });
    await page.setViewportSize({width,height:850});
    await page.goto('/#/organization?country=FR');
    const reader=page.getByRole('region',{name,exact:true});
    const entry=reader.getByRole('link',{name:'View inspection visits for SIRET '+key});
    const dates=reader.getByRole('list',{name:'Inspection visit dates',exact:true});
    const search=page.getByRole('search').getByRole('textbox');
    await expect(entry).toHaveAttribute('href',exact);
    await expect(dates).toHaveCount(0);
    await context.setOffline(true);
    await entry.press('Enter');
    await expect(reader).toBeFocused();
    await expect(page).toHaveURL(exact);
    await expect(search).toHaveValue(key);
    await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('FR');
    await expect(reader).toContainText('DIAGNOSTICA STAGO, Taverny, France');
    await expect(reader).toContainText('0006510732');
    await expect(reader).toContainText('Inspections table, Date inspection column');
    await expect(reader).toContainText('Numéro d’établissement (Géorisques establishment number)');
    const visits=dates.getByRole('listitem');
    const reportField=(scope:typeof reader,label:string)=>scope.getByText(label,{exact:true}).locator('xpath=following-sibling::dd[1]');
    await expect(visits).toHaveCount(2);
    for(const [i,visit,cover,prefix,reference] of [
      [0,'2025-03-25','2025-04-24','2025-04-29','UD95-2025-270'],
      [1,'2024-03-29','2024-04-22','2024-04-22','ud95-2024-0322']
    ] as const){
      const row=visits.nth(i);
      await expect(row.locator('strong time')).toHaveAttribute('datetime',visit);
      await expect(reportField(row,'Report date printed on cover').locator('time')).toHaveAttribute('datetime',cover);
      await expect(reportField(row,'Attachment label date, not a publication date')).toHaveText(prefix);
      await expect(reportField(row,'Attachment label date, not a publication date').locator('time')).toHaveCount(0);
      await expect(reportField(row,'Report reference')).toHaveText(reference);
      await expect(reportField(row,'Report publication date')).toHaveText('Not established from this source');
    }
    const locator=visits.nth(0).getByText('Where these dates are recorded',{exact:true});
    await locator.press('Space');
    await expect(locator).toBeFocused();
    await expect(visits.nth(0).getByText(/PDF p1.*2025-03-25.*Rapport column/)).toBeVisible();
    await expect(reportField(reader,'Publisher record update date')).toHaveText('Not established from this source');
    await expect(reader).toContainText('DRIEAT Île-de-France');
    await expect(reader).toContainText('retrieval is not a publisher update');
    await expect(reader).toContainText('not a complete inspection history');
    await expect(reader).toContainText('does not enter published counts or exports');
    await expect(reader).toContainText('Ministry for the Ecological Transition (France), Géorisques');
    await expect(page.getByRole('region',{name:'Selected establishment entries'}).getByRole('article',{name:'SIRET '+key,exact:true})).toHaveCount(1);
    const audit=reader.getByText('Audit the original Géorisques record',{exact:true});
    await audit.press('Space');
    await expect(audit).toBeFocused();
    const pins=reader.getByRole('list',{name:'Original detail checks'}).getByRole('listitem');
    await expect(pins.nth(0)).toContainText('e480369bd662df30bcb20f9b83ad77c277237d28a54dd3418762dde0839e2a8f');
    await expect(pins.nth(1)).toContainText('d9f8f87ed7469983fffcec20b296c173a036c472765cf7de28f04a7e62e2b722');
    await expect(reader.getByRole('link',{name:'Open the original Géorisques establishment record (new tab)'})).toHaveAttribute('href',/^https:\/\/www\.georisques\.gouv\.fr\/risques\/installations\/donnees\/details\/0006510732$/);
    await expect(reader.getByRole('link',{name:/Licence Ouverte/})).toHaveAttribute('href',/etalab-2-0$/);
    await expect(reader.locator('a[href*=".pdf"],a[href*="webappReport"],a[download]')).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await reader.screenshot({path:info.outputPath(`taverny-visits-${width}.png`)});
    await page.goBack();
    await expect(entry).toBeFocused();
    await expect(search).toHaveValue('');
    await expect(dates).toHaveCount(0);
    await page.goForward();
    await expect(reader).toBeFocused();
    await expect(visits).toHaveCount(2);
    await expect(reportField(visits.nth(0),'Report date printed on cover')).toHaveText('2025-04-24');
    await search.fill('30515140900144');await search.press('Enter');
    const negative=page.getByRole('article',{name:'SIRET 30515140900144',exact:true});
    await expect(negative).toContainText('TAVERNY');
    await expect(reader).toHaveCount(0);
    await expect(page.getByText('Date inspection column',{exact:false})).toHaveCount(0);
    await search.fill('Taverny');await search.press('Enter');
    await expect(negative).toContainText('TAVERNY');
    await expect(reader).toHaveCount(0);
    expect(outbound).toEqual([]);
  });
}

test('canonical links and exports stay outside the new exact inspection selection',async({page})=>{
  const result=page.getByRole('region',{name,exact:true});
  await page.goto('/'+exact);
  await expect(result.getByRole('list',{name:'Inspection visit dates'})).toBeVisible();
  for(const route of ['organization?country=FR&q=0006510732','organization?country=US&q='+key,
    'organization?q='+key,'organization?country=FR&q='+key+'&record=30515140900078',
    'products?country=FR&q='+key,'partners?country=FR&q='+key,'evidence?country=FR&q='+key]){
    await page.goto('/#/'+route);
    await expect(page.getByRole('region',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(result).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
});

test('production excludes source-only controls, report links, documents and leaves canonical release bytes unchanged',()=>{
  const files=readdirSync('dist',{recursive:true}).map(String);
  const codes=files.filter(p=>p.endsWith('.js')).map(p=>readFileSync('dist/'+p,'utf8')).join('');
  const markers=['0006510732','d9f8f87ed7469983fffcec20b296c173a036c472765cf7de28f04a7e62e2b722',
    '2025-04-24','2025-04-29','UD95-2025-270'];
  expect(markers.every(m=>codes.includes(m))).toBe(true);
  expect(['ARR2024-080_0.pdf','directDirectoryHttpStatus','separateSiret',
    'matchingOrdinaryCaptures','annexe6b-d_2024_143-listes-zae.pdf','www.georisques.gouv.fr/cgu',
    'webappReport/ws/installations/inspection','attributedHistoricalStatement','monthInReportedAccount',
    '2025-04-29-Diagnostica_Stago_RAP_INSP_GEORISQUE_0270',
    '40653f64087f43aea76c96b6e6ed9780eaa9272c9e16364eb5442b6d0d534d10',
    '0a77a28c0e3f3ac9344761547a4c5b1f9d11c1770e842fd4ba938b8e682f5d2e'].filter(m=>codes.includes(m))).toEqual([]);
  expect(files.some(p=>/\.(pdf|zip)$/.test(p))).toBe(false);
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});
