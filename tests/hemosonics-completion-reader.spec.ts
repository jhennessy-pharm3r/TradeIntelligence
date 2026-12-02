import {expect,test} from '@playwright/test';

test('HemoSonics historical statement stays separate from the milestone at 320px, offline and with keyboard Back',async({page,context})=>{
  const outbound:string[]=[],local:string[]=[];
  await context.route('**/*',route=>{
    const u=new URL(route.request().url());
    if(u.hostname==='127.0.0.1'){local.push(u.pathname);return route.continue();}
    outbound.push(u.href);return route.abort();
  });
  await page.setViewportSize({width:320,height:860});
  await page.goto('/#/organization?q=HemoSonics');
  const panel=page.getByRole('region',{name:'HemoSonics: dated completion statement'});
  const ledger=page.getByRole('region',{name:'Findings you can verify'});
  const opener=ledger.getByRole('link',{name:/Stago acquires HemoSonics/});
  await expect(panel).toHaveCount(0);
  await expect(opener).toHaveAttribute('href','#/organization?q=HemoSonics&record=org-hemosonics');
  const bundle=local.find(path=>/^\/assets\/index-[\w-]+\.js$/.test(path));
  expect(bundle).toBeTruthy();
  const js=await (await page.request.get(bundle!)).text();
  expect(js).not.toMatch(/capturedAtUtc|exactLegalBuyerVehicle\s*:\s*"[^"]+"|96b641169f8500fe905327b4c233cd3e2fab9c2567adc0003cd54c383def06a2|10f178846a1c704606ada7e72c802cb6504ac46e3e3302675af2ace21de061d4/);

  await context.setOffline(true);
  await opener.focus();
  await opener.press('Enter');
  await expect(page).toHaveURL(/#\/organization\?q=HemoSonics&record=org-hemosonics$/);
  const detail=page.getByRole('article',{name:'Stago acquires HemoSonics',exact:true});
  await expect(detail).toBeFocused();
  await expect(panel).toBeVisible();
  await expect(panel).toContainText('HemoSonics reported that Stago Group said it had completed the acquisition of HemoSonics LLC.');
  await expect(panel).toContainText('Existing Stago milestone2017 (year only)');
  await expect(panel).toContainText('Company statement date2017-05-30 (announcement date)');
  await expect(panel).toContainText('Exact legal closing or effective dateNot established');
  await expect(panel).toContainText('Exact legal buyer vehicleNot established');
  await expect(panel).toContainText('not a second acquisition or independent legal closing confirmation');
  await expect(panel).toContainText('do not establish a direct parent, ownership percentage, current owner, operations or a site');
  const audit=panel.getByText('Audit the completion statement sources',{exact:true});
  await audit.focus();
  await audit.press('Enter');
  await expect(panel.getByRole('link',{name:'Open the HemoSonics company statement (new tab)'}))
    .toHaveAttribute('href','https://hemosonics.com/news/stago-group-acquires-hemosonics-llc/');
  await expect(panel.getByRole('link',{name:/Open the adviser’s hosted announcement/})).toHaveAttribute('href',/StagoGroupAcquiresHemoSonicsLLC\.pdf#page=1$/);
  await expect(panel.locator('code')).toHaveCount(3);
  await expect(panel).toContainText('64d87b088dc32b125a293ad85dd7dfa79bf7bd81f440c7d05682ec6f5b71ef59');
  await expect(panel).toContainText('242cc953c87ff93702394c5ac8cdb68681278042fa67f39846c7635ca7869e1a');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goBack();
  await expect(page).toHaveURL(/#\/organization\?q=HemoSonics$/);
  await expect(opener).toBeFocused();
  await expect(page.getByLabel('Search published evidence')).toHaveValue('HemoSonics');
  await expect(panel).toHaveCount(0);
  expect(outbound).toEqual([]);
  expect(local.every(p=>p==='/'||p==='/data/release.json'||/^\/assets\/index-[\w-]+\.(?:css|js)$/.test(p))).toBe(true);
});

test('the statement is not exposed as a separate finding, date search, or another Organization or evidence record',async({page})=>{
  const panel=page.getByRole('region',{name:'HemoSonics: dated completion statement'});
  for(const path of ['organization?record=org-trinity-coagulation-assets',
    'organization?country=IE&record=org-tcoag-ie','organization?q=unmatched&record=org-hemosonics',
    'organization?country=US&record=org-hemosonics','evidence?q=HemoSonics&record=org-hemosonics',
    'partners?q=HemoSonics','evidence?q=2017-05-30']){
    await page.goto('/#/'+path);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(panel).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
});
