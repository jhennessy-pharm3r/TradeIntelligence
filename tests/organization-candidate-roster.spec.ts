import {expect,test} from '@playwright/test';

const title='Organization and facility discovery roster';
const heading=(row:string)=>new RegExp('^'+row+' · ');
for(const width of [1440,320]){
  test(`${width}px roster scopes all 41 leads and navigates as-filed evidence and holds offline`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization');
    const roster=page.getByRole('region',{name:title});
    const summary=roster.getByText('Review roster evidence and gaps',{exact:true});
    const list=roster.getByRole('list',{name:'Roster candidates in view'});
    await expect(summary).toBeVisible();
    await expect(list).toBeHidden();
    await context.setOffline(true);
    await summary.press('Enter');
    await expect(list.getByRole('listitem')).toHaveCount(41);
    const filter=roster.getByLabel('Roster disposition');
    for(const [value,count] of [['supported_at_administrative_grain',9],['historical_or_context_only',9],
      ['held_or_unavailable',6],['not_admitted',17]] as const){
      await filter.selectOption(value);
      await expect(list.getByRole('listitem')).toHaveCount(count);
    }
    await filter.selectOption('supported_at_administrative_grain');
    const agro=list.getByRole('link',{name:'STAGO-012',exact:true});
    await expect(agro).toHaveAttribute('href','#/organization?q=STAGO-012');
    await agro.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=STAGO-012$/);
    const detail=roster.getByRole('article',{name:heading('STAGO-012')});
    await expect(detail.getByRole('heading',{name:heading('STAGO-012')})).toBeFocused();
    await expect(detail).toContainText('AGRO BIO');
    await expect(detail).toContainText('SIRET · 30457843800026');
    await expect(detail).toContainText('Registered legal unit (SIREN)');
    await expect(detail).toContainText('1975-01-01');
    await expect(detail).toContainText('1997-11-03');
    await expect(detail).toContainText('No operating-site or legal-control claim.');
    await detail.getByText('Audit facts for 30457843800026',{exact:true}).press('Space');
    await expect(detail.getByRole('link',{name:'Licence Ouverte 2.0 (new tab)'})).toBeVisible();
    await expect(detail.getByRole('link',{name:'Open official selector 30457843800026 (new tab)'})).toHaveAttribute('href','https://recherche-entreprises.api.gouv.fr/search?q=30457843800026');
    await detail.screenshot({path:info.outputPath(`organization-roster-${width}.png`)});
    await page.goBack();
    await expect(list.getByRole('listitem')).toHaveCount(9);
    await expect(agro).toBeVisible();
    await filter.selectOption('historical_or_context_only');
    await list.getByRole('link',{name:'STAGO-022',exact:true}).press('Enter');
    const arteion=roster.getByRole('article',{name:heading('STAGO-022')});
    await expect(arteion).toContainText('No address link accepted.');
    await expect(arteion).toContainText('SIRET · 51160398700021');
    await expect(arteion).not.toContainText('AVENUE DE SEGUR');
    await page.goBack();
    await filter.selectOption('held_or_unavailable');
    await list.getByRole('link',{name:'STAGO-034',exact:true}).press('Enter');
    const held=roster.getByRole('article',{name:heading('STAGO-034')});
    await expect(held).toContainText('restrict commercial use');
    await expect(held).toContainText('Evidence still needed');
    await expect(held.getByRole('link',{name:/previous scope/})).toHaveAttribute('href',/7343678860$/);
    expect(outbound).toEqual([]);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('stable exact key distinguishes FEI filings, historical name context and no roster links; exclusions remain',async({page})=>{
  const roster=page.getByRole('region',{name:title});
  await page.goto('/#/organization?q=STAGO-007');
  let detail=roster.getByRole('article',{name:heading('STAGO-007')});
  await expect(detail).toContainText('FDA FEI · 3009022753');
  await expect(detail).toContainText('Historical FDA refusal manufacturer label');
  await expect(detail).toContainText('Separate legal context only. No FEI-to-company join.');
  await page.goto('/#/organization?q=STAGO-009');
  detail=roster.getByRole('article',{name:heading('STAGO-009')});
  await expect(detail).toContainText('FDA FEI · 3008386529');
  await expect(detail).toContainText('Address country as filed');
  await expect(detail).toContainText('CRO company number · 482053');
  await expect(detail).not.toContainText('3009022753');
  await page.goto('/#/organization?q=fr-sirene%3Asiret%3A30515140900094');
  detail=roster.getByRole('article',{name:'Reviewed administrative observation'});
  await expect(detail).toContainText('This observation has no exact roster link.');
  await expect(detail).toContainText('SIRET · 30515140900094');
  await page.goto('/#/organization?q=STAGO-012&country=FR');
  await expect(roster.getByRole('link',{name:/all evidence jurisdictions/})).toHaveAttribute('href','#/organization?q=STAGO-012');
  await expect(roster.getByRole('article')).toHaveCount(0);
  await expect(page.getByRole('region',{name:'French Sirene register evidence'})).toBeVisible();
  await page.goto('/#/organization?country=US&q=2245451&record=fda-facility-2245451');
  await expect(page.getByRole('region',{name:'FDA facility address records'})).toBeVisible();
  await expect(roster).toHaveCount(0);
  for(const route of ['overview','trade','partners','products','evidence']){
    await page.goto('/#/'+route+'?q=STAGO-012');
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records|Executive brief/}).first()).toBeVisible();
    await expect(roster).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
});

for(const width of [1440,320]){
  test(`${width}px direct SIRET and in-form SIREN reveal exact records without stealing Search focus`,async({page,context})=>{
    await page.setViewportSize({width,height:860});
    await page.goto('/#/organization?q=30457843800026');
    const panel=page.getByRole('region',{name:title});
    const detail=panel.getByRole('article',{name:'Reviewed administrative observation'});
    await expect(detail).toBeVisible();
    await expect(detail).toContainText('SIRET · 30457843800026');
    await context.setOffline(true);
    await panel.getByText('Review roster evidence and gaps',{exact:true}).press('Space');
    await expect(detail).toBeHidden();
    const field=page.getByRole('search').getByLabel('Search published evidence');
    await field.fill('304578438');
    await field.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=304578438$/);
    await expect(detail).toContainText('SIRET · 30457843800026');
    await expect(field).toBeFocused();
    await field.fill('305151409');
    await field.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=305151409$/);
    const related=panel.getByRole('region',{name:'Separate records for this key'});
    await expect(related.getByRole('listitem')).toHaveCount(5);
    await expect(related).toContainText('They are not one establishment');
    await expect(detail).toHaveCount(0);
    await expect(field).toBeFocused();
    await page.goBack();
    await expect(detail).toContainText('30457843800026');
  });
}

test('320px roster summary has one state writer and reopens the same observation on new routes',async({page,context})=>{
  await page.setViewportSize({width:320,height:860});
  await page.goto('/#/organization?q=30457843800026');
  const panel=page.getByRole('region',{name:title});
  const summary=panel.getByText('Review roster evidence and gaps',{exact:true});
  const detail=panel.getByRole('article',{name:'Reviewed administrative observation'});
  const field=page.getByRole('search').getByLabel('Search published evidence');
  await expect(detail).toBeVisible();
  await context.setOffline(true);
  // Observe the browser's actual keyboard-generated click after React handled it.
  // An uncancelled default action would leave a second writer to <details>.open.
  await summary.evaluate(summary=>{
    window.addEventListener('click',event=>{
      if(event.target===summary)summary.setAttribute('data-native-default',String(event.defaultPrevented));
    },{once:true});
  });
  await summary.press('Enter');
  await expect(summary).toHaveAttribute('data-native-default','true');
  await expect(detail).toBeHidden();
  await expect(summary).toBeFocused();
  for(const key of ['304578438','SIRET 30457843800026','siren 304578438']){
    await field.fill(key);
    await field.press('Enter');
    await expect(page).toHaveURL(url=>url.search===''&&new URLSearchParams(url.hash.split('?')[1]).get('q')===key);
    await expect(detail).toBeVisible();
    await expect(detail).toContainText('SIRET · 30457843800026');
    await expect(field).toBeFocused();
    await summary.press('Space');
    await expect(detail).toBeHidden();
  }
  await page.goBack();
  await expect(page).toHaveURL(/q=SIRET\+30457843800026$/);
  await expect(detail).toBeVisible();
  await page.goForward();
  await expect(page).toHaveURL(/q=siren\+304578438$/);
  await expect(detail).toBeVisible();
  await detail.getByRole('link',{name:'Return to the discovery roster'}).press('Enter');
  await expect(page).toHaveURL(/#\/organization$/);
  await expect(panel.getByRole('list',{name:'Roster candidates in view'}).getByRole('listitem')).toHaveCount(41);
});

test('320px closing and submitting a new exact key in the same browser task reveals the result',async({page,context})=>{
  await page.setViewportSize({width:320,height:860});
  await page.goto('/#/organization?q=30457843800026');
  const panel=page.getByRole('region',{name:title});
  const detail=panel.getByRole('article',{name:'Reviewed administrative observation'});
  const field=page.getByRole('search').getByLabel('Search published evidence');
  await expect(detail).toBeVisible();
  await context.setOffline(true);
  await field.evaluate(input=>{
    if(!(input instanceof HTMLInputElement)||!input.form)throw Error('Search form missing');
    const summary=Array.from(document.querySelectorAll('summary')).find(
      node=>node.textContent==='Review roster evidence and gaps');
    if(!summary)throw Error('Roster disclosure missing');
    // Keep activation and form submission within one task, as the old native
    // toggle notification could be delivered after the next query had committed.
    summary.click();
    input.focus();
    input.value='304578438';
    input.form.requestSubmit();
  });
  await expect(page).toHaveURL(/#\/organization\?q=304578438$/);
  await expect(detail).toBeVisible();
  await expect(detail).toContainText('SIRET · 30457843800026');
  await expect(field).toBeFocused();
});
