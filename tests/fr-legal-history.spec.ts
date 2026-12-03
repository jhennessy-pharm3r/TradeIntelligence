import {readFileSync} from 'node:fs';
import {expect,test} from '@playwright/test';

const shell='French Sirene register evidence';
const history='Legal names and registered-seat history';
const canonical='Common legal unit: SIREN 305151409';
const org=(q:string,country?:string)=>'/#/organization'+(q||country?'?'+new URLSearchParams({...q&&{q},...country&&{country}}):'');

for(const width of [320,1440]){
  test(`${width}px France keeps name, seat, source dates and old Sirene rows distinct offline`,async({page,context},info)=>{
    const calls:string[]=[];
    const outside:string[]=[];
    const errors:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      calls.push(u.href);
      if(u.hostname==='127.0.0.1')return r.continue();
      outside.push(u.href);return r.abort();
    });
    page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width,height:900});
    await page.goto(org(''));
    const root=page.getByRole('region',{name:shell});
    const panel=root.getByRole('region',{name:history});
    const link=root.getByRole('link',{name:'View French Sirene evidence',exact:true});
    const search=page.getByRole('search').getByLabel('Search published evidence');
    const filter=page.getByRole('search').getByLabel('Evidence jurisdiction');
    const title=panel.getByText('GOSTA · SIREN 401011168',{exact:true});
    const timeline=panel.getByRole('list',{name:'Dated observations for SIREN 401011168'});
    await expect(link).toHaveAttribute('href','#/organization?country=FR');
    await expect(panel).toHaveCount(0);
    const online=[...calls];
    await context.setOffline(true);
    await link.press('Enter');
    await expect(page).toHaveURL(org('','FR'));
    await expect(filter).toHaveValue('FR');
    await expect(root.getByRole('article',{name:canonical})).toBeVisible();
    await expect(root.getByRole('region',{name:'Selected establishment entries'}).getByRole('article')).toHaveCount(13);
    await expect(title).toBeVisible();
    await expect(timeline).toHaveCount(0);
    await title.press('Space');
    await expect(title).toBeFocused();
    await expect(timeline).toBeVisible();
    const events=timeline.getByRole('listitem');
    await expect(events).toHaveCount(6);
    await expect(events.locator('time')).toHaveText(['2025-07-24','2026-10-28','2026-11-02','2026-11-18','2026-11-25','2026-12-02']);
    await expect(events.nth(0)).toContainText('STAGO INTERNATIONAL');
    await expect(events.nth(0)).toContainText('issue 20250140, notice 2276');
    const seat=events.nth(1);
    for(const text of ['Registered-seat transfer effect reported','40101116800028','40101116800036','is marked closed','administrative start date','not a name-change date'])await expect(seat).toContainText(text);
    await expect(events.nth(2)).toContainText('3 deposits');
    await expect(events.nth(2)).toContainText('HTTP 500');
    await expect(events.nth(3)).toContainText('profile update');
    await expect(events.nth(4)).toContainText('Name in the published notice: GOSTA');
    await expect(events.nth(4)).toContainText('issue 20260226, notice 3205');
    await expect(events.nth(5)).toContainText('GOSTA');
    await expect(panel).toContainText('precise rename adoption, signature and legal effective dates');
    await expect(panel).not.toContainText(/850331356|989844345|231 RUE|Theresa|Saint-Honoré/);
    const audit=panel.getByText('Audit BODACC A issue 20260226, notice 3205',{exact:true});
    await audit.press('Enter');
    await expect(audit).toBeFocused();
    await expect(panel.getByRole('link',{name:'Open official source (new tab)'})).toHaveAttribute('href',/A202602263205$/);
    await expect(panel.getByText('767e883f6b75bfdb8d3f4257a7ad749fb7deb1c604df7af05c9c8994ad39052b')).toBeVisible();
    await expect(panel.getByRole('link',{name:'reuse terms (new tab)'})).toHaveAttribute('href',/licences_reutilisation_donnees_inpi$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await panel.screenshot({path:info.outputPath('fr-legal-history-'+width+'.png')});
    await search.fill('STAGO INTERNATIONAL');
    await search.press('Enter');
    await expect(page).toHaveURL(org('STAGO INTERNATIONAL','FR'));
    await expect(search).toBeFocused();
    await expect(timeline).toBeVisible();
    await expect(root.getByRole('article',{name:canonical})).toHaveCount(0);
    await search.fill('SIRET 40101116800036');await search.press('Enter');
    await expect(page).toHaveURL(org('SIRET 40101116800036','FR'));
    await expect(timeline).toBeVisible();
    await search.fill('850331356');await search.press('Enter');
    await expect(page).toHaveURL(org('850331356','FR'));
    await expect(panel).toHaveCount(0);
    await page.goBack();
    await expect(search).toHaveValue('SIRET 40101116800036');
    await expect(filter).toHaveValue('FR');
    await expect(timeline).toBeVisible();
    await page.goForward();
    await expect(search).toHaveValue('850331356');
    await expect(panel).toHaveCount(0);
    await search.fill('401011168');await search.press('Enter');
    await expect(page).toHaveURL(org('401011168','FR'));
    await expect(timeline).toBeVisible();
    await filter.selectOption('US');
    await expect(root).toHaveCount(0);
    await page.goBack();
    await expect(search).toHaveValue('401011168');
    await expect(timeline).toBeVisible();
    expect(calls).toEqual(online);
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('France exact deep links and exports expose no alternate identity, global alias or new canonical row',async({page})=>{
  await page.goto(org('SIREN 401011168','FR'));
  const panel=page.getByRole('region',{name:history});
  await expect(panel.getByRole('list',{name:'Dated observations for SIREN 401011168'})).toBeVisible();
  for(const scope of ['/organization?q=GOSTA&country=US','/organization?q=401011168&country=FR&record=401011168',
    '/partners?q=GOSTA&country=FR','/products?q=401011168&country=FR','/evidence?q=401011168&country=FR']){
    await page.evaluate(s=>{location.hash=s;},scope);
    await expect(page).toHaveURL('/#'+scope);
    await expect(panel).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await page.evaluate(()=>{location.hash='/evidence';});
  const exporter=page.getByRole('region',{name:'Download evidence in view'});
  await expect(exporter.getByRole('status')).toHaveText('122 findings available to download.');
  const [download]=await Promise.all([page.waitForEvent('download'),exporter.getByRole('button',{name:'Download JSON'}).press('Enter')]);
  const text=readFileSync(await download.path(),'utf8');
  expect(JSON.parse(text).row_count).toBe(122);
  expect(text).not.toMatch(/401011168|GOSTA|A202602263205/);
});
