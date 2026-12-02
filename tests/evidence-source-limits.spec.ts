import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(`${width}px the Evidence Guide distinguishes missing archives, unverified partners and reuse limits offline`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).origin==='http://127.0.0.1:4173')return r.continue();
      outbound.push(r.request().url());
      return r.abort();
    });
    await page.setViewportSize({width,height:900});
    const original=/#\/evidence\?q=NO_SOURCE_LIMIT_MATCH&country=VN$/;
    await page.goto('/#/evidence?q=NO_SOURCE_LIMIT_MATCH&country=VN');
    const guide=page.getByRole('region',{name:'How to read the data'});
    const sourceRegister=page.getByRole('region',{name:'Public sources in view'});
    const opener=guide.getByText('Why evidence may be missing',{exact:true});
    const disclosure=opener.locator('..');
    const query=page.getByLabel('Search published evidence');
    const country=page.getByLabel('Evidence jurisdiction');
    await expect(guide).toBeVisible();
    await expect(sourceRegister).toContainText('0 sources');
    await expect(page.getByRole('region',{name:'Public evidence records'})).toContainText('0 records in view');

    await context.setOffline(true);
    await expect(disclosure.getByText('National archive unavailable',{exact:true})).toBeHidden();
    await opener.focus();
    await opener.press('Enter');
    await expect(opener).toBeFocused();
    await expect(disclosure).toHaveAttribute('open','');
    for(const heading of ['National archive unavailable','External affiliation not verified','Public source, reuse not verified'])
      await expect(disclosure.getByText(heading,{exact:true})).toBeVisible();
    await expect(disclosure).toContainText('narrower searches separately; they do not fill the national gaps');
    await expect(disclosure).toContainText('does not count as a verified external partner');
    await expect(disclosure).toContainText('does not confirm that we can republish its contents');
    await expect(disclosure).toContainText('adds no published finding or source to the counts');
    await expect(disclosure.getByRole('link')).toHaveCount(2);
    await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
    await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await disclosure.screenshot({path:info.outputPath(`evidence-source-limits-${width}.png`)});

    const archive=disclosure.getByRole('link',{name:'Read FDA archive coverage'});
    await archive.focus();
    await archive.press('Enter');
    await expect(page).toHaveURL(/#\/trade\?q=NO_SOURCE_LIMIT_MATCH&country=VN$/);
    await expect(page.getByRole('region',{name:'What the FDA records cover'})).toContainText('2014-2018 and 2019-2023 groups were unavailable');
    await expect(page.getByRole('region',{name:'FDA legacy report: two manufacturer identities checked'})).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(original);
    await expect(query).toHaveValue('NO_SOURCE_LIMIT_MATCH');
    await expect(country).toHaveValue('VN');
    await expect(disclosure).not.toHaveAttribute('open','');
    await opener.press('Space');
    await disclosure.getByRole('link',{name:'View Trading Partners'}).press('Enter');
    await expect(page).toHaveURL(/#\/partners\?q=NO_SOURCE_LIMIT_MATCH&country=VN$/);
    await expect(page.getByRole('region',{name:'Findings you can verify'})).toContainText('0 records in view');
    await page.goBack();
    await expect(page).toHaveURL(original);
    await expect(sourceRegister).toContainText('0 sources');
    expect(outbound).toEqual([]);
  });
}

test('source-limit help leaves existing role findings, distinct sources and exports intact',async({page})=>{
  await page.goto('/#/evidence?q=00801&country=VN&record=role-medigroup-submits-00801');
  const url=/#\/evidence\?q=00801&country=VN&record=role-medigroup-submits-00801$/;
  const records=page.getByRole('region',{name:'Public evidence records'});
  const sources=page.getByRole('region',{name:'Public sources in view'});
  const downloads=page.getByRole('region',{name:'Download evidence in view'});
  const role=page.getByRole('region',{name:'Documented role and affiliation'});
  await expect(role).toContainText("External affiliation not verified; evidence retained without a partner listing");
  const [, beforeRecords,beforeSources,beforeExports]=await Promise.all([
    expect(page).toHaveURL(url),records.locator('.ledger-title span').innerText(),
    sources.locator('.ledger-title span').innerText(),downloads.getByRole('status').innerText(),
  ]);
  expect(beforeRecords).not.toContain('0 records');
  expect(beforeSources).not.toContain('0 sources');
  const mark=page.getByText('Why evidence may be missing',{exact:true});
  await mark.press('Space');
  await expect(mark.locator('..')).toHaveAttribute('open','');
  await expect(records.locator('.ledger-title span')).toHaveText(beforeRecords);
  await expect(sources.locator('.ledger-title span')).toHaveText(beforeSources);
  await expect(downloads.getByRole('status')).toHaveText(beforeExports);
  await expect(role).toContainText("External affiliation not verified; evidence retained without a partner listing");
  await expect(page).toHaveURL(url);
});
