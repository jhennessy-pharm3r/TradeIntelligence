import {expect,test} from '@playwright/test';
const pages=['overview','organization','products','trade','partners','regulation','evidence'];
for(const width of [320,375,1440]) test(`${width}px dashboard: seven responsive page entries render offline`,async({page,context},info)=>{
  const errors:string[]=[];const external:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1')return r.continue();
    external.push(u.href);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/overview');
  await expect(page.getByRole('region',{name:'Evidence monitor',exact:true})).toBeVisible();
  await context.setOffline(true);
  for(const group of pages){
    await page.evaluate(group=>{location.hash='/'+group;},group);
    const dash=page.getByRole('region',{name:'Evidence monitor',exact:true});
    await expect(dash).toBeVisible();
    await expect(dash.getByText('Evidence through')).toBeVisible();
    await expect(dash.getByText('How to read these numbers')).toBeVisible();
    const panel=dash.getByRole('region',{name:group==='partners'||group==='regulation'?'Evidence decision matrix':
      {overview:'What the evidence covers',organization:'Organization evidence by type',products:'Product evidence by record type',trade:'Observed FDA refusal lines by year',evidence:'Source validation coverage'}[group]});
    await expect(panel).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:info.outputPath(`dashboard-${width}-${group}.png`)});
  }
  expect(external).toEqual([]);expect(errors).toEqual([]);
});

test('overview drill and native Back preserve the filtered exact canonical topic count',async({page})=>{
  await page.goto('/#/overview?q=Stago&country=US');
  const chart=page.getByRole('region',{name:'What the evidence covers',exact:true});
  const org=chart.getByRole('button',{name:/Organization/});
  await org.press('Space');
  const amount=Number((await org.innerText()).split('\n').at(-1));
  await expect(org).toHaveAttribute('aria-pressed','true');
  await chart.getByRole('link',{name:'Open organization'}).press('Enter');
  await expect(page).toHaveURL(/#\/organization\?q=Stago&country=US$/);
  await expect(page.getByRole('button',{name:new RegExp('Organization findings '+amount)})).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue('Stago');
  await expect(page.getByRole('search').getByLabel('Evidence jurisdiction')).toHaveValue('US');
  await expect(chart).toBeVisible();
  await expect(org).toHaveAttribute('aria-pressed','true');
  await expect(page).toHaveURL(/at-chart-overview-topics=organization/);
});

test('six scoped executive KPIs distinguish evidence from unmeasured scope and drill to their pages',async({page,context})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/#/overview');
  const decisions=page.getByRole('region',{name:'Executive decision KPIs'});
  await expect(decisions.getByRole('link')).toHaveCount(6);
  const priorities=page.getByRole('table',{name:'Investigation priorities'});
  await expect(priorities.getByRole('row')).toHaveCount(4);
  await expect(priorities.getByRole('link')).toHaveCount(3);
  await expect(decisions.getByRole('link',{name:/Where is the group documented/})).toContainText('7 filed FDA establishment IDs');
  await expect(decisions.getByRole('link',{name:/Which products are documented/})).toContainText('30 distinct catalogue REFs');
  const archiveTrade=decisions.getByRole('link',{name:/What FDA activity is documented/});
  await expect(archiveTrade).toContainText('13,239 FEI-selected FDA line observations');
  await expect(archiveTrade).toContainText('128/131 publisher months with receipts');
  await expect(archiveTrade).toContainText('Company shipments, ownership and refusal rates not measured');
  await expect(archiveTrade).toHaveAttribute('href','#/trade');
  await expect(decisions.getByRole('link',{name:/Are any external firms verified/})).toContainText('Not verified');
  await expect(decisions.getByRole('link',{name:/Which rules apply/})).toContainText('Not assessed');
  const evidence=decisions.getByRole('link',{name:/How well is this evidence supported/});
  await expect(evidence).toContainText('50 contributing public sources');
  await expect(evidence).toContainText('37 with verified original bytes');
  await expect(evidence).toContainText('not a measure of company coverage');
  await context.setOffline(true);
  await page.evaluate(()=>{location.hash='#/overview?q=3009022753&country=US&geo=DE';});
  const trade=decisions.getByRole('link',{name:/What FDA activity is documented/});
  await expect(trade).toContainText('1 published FDA refusal line');
  await expect(trade).toContainText('Not measured');
  await expect(trade).not.toContainText('13,239');
  await expect(trade).toHaveAttribute('href','#/trade?q=3009022753&country=US&geo=DE');
  await expect(decisions.getByRole('link',{name:/How well is this evidence supported/})).toHaveAttribute('href','#/evidence?q=3009022753&country=US&at-view=sources');
  await trade.press('Enter');
  await expect(page.getByRole('region',{name:'Published FDA refusal records'}).locator('[data-analytical-row]')).toHaveCount(1);
  await page.goBack();
  await expect(trade).toBeVisible();
});
