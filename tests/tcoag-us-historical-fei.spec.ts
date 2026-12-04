import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const title='Historical FDA recalling-firm evidence';
const heading=/^STAGO-041 · Held or unavailable$/;
const caseFei='3005261996';
const scope='Organization and facility discovery roster';
for(const width of [320,1440])test('historical FDA role only on its exact existing roster case '+width,async({page,context},info)=>{
  const outside:string[]=[];
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1')return r.continue();
    outside.push(url.href);return r.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization');
  const roster=page.getByRole('region',{name:scope});
  const summary=roster.getByText('Review roster evidence and gaps',{exact:true});
  await summary.press('Enter');
  await expect(roster.getByRole('list',{name:'Roster candidates in view'}).getByRole('listitem')).toHaveCount(41);
  await roster.getByLabel('Roster disposition').selectOption('held_or_unavailable');
  const list=roster.getByRole('list',{name:'Roster candidates in view'});
  await expect(list.getByRole('listitem')).toHaveCount(6);
  const opener=list.getByRole('link',{name:'STAGO-041',exact:true});
  await opener.focus();
  await opener.press('Enter');
  const detail=roster.getByRole('article',{name:heading});
  await expect(detail.getByRole('heading',{name:heading})).toBeFocused();
  await expect(detail).toContainText('from the frozen roster review');
  await expect(detail).not.toContainText('has not been independently replayed');
  await expect(detail).not.toContainText('Evidence still needed:');
  const region=detail.getByRole('region',{name:title});
  await expect(region).toHaveCount(1);
  await expect(region.locator('dt')).toHaveText(['Recalling firm as reported','Reported FDA FEI','Firm initiation date','FDA posting date','Source','openFDA source updated']);
  await expect(region.locator('dd')).toHaveText(['Tcoag Us, Incorporated',caseFei,'2011-06-13','2011-10-07','U.S. Food and Drug Administration · CDRH record 104078','2026-12-03']);
  await expect(region).toContainText('does not verify a manufacturing role, current registration or an operating site');
  await expect(region.getByRole('link')).toHaveAttribute('href',/3cc7c8066c93b1e50380d528ab4e6162895253a8\/lanes\/c02-us-tcoag-historical-fei\/README\.md$/);
  await region.screenshot({path:info.outputPath('tcoag-historical-roster-'+width+'.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  const route=page.url();
  await page.reload();
  await expect(page).toHaveURL(route);
  await expect(region).toBeVisible();

  const search=page.getByRole('search').getByLabel('Search published evidence');
  await search.fill('STAGO-004');await search.press('Enter');
  await expect(search).toBeFocused();
  await expect(page.getByRole('region',{name:title})).toHaveCount(0);
  await expect(roster.getByRole('article',{name:/^STAGO-004/})).toContainText('No exact facility-type row');
  await page.goBack();await expect(region).toBeVisible();
  await detail.getByRole('link',{name:'Return to the discovery roster'}).press('Enter');
  await expect(list).toBeVisible();
  await expect(page.getByRole('region',{name:title})).toHaveCount(0);

  for(const url of ['/organization?q=3005261996','/organization?q=FEI+3005261996','/organization?q=STAGO-041&country=US',
    '/organization?country=US&record=fda-facility-3004737529','/trade?at-stago-history-fei=3005261996',
    '/products?q=STAGO-041','/evidence?q=STAGO-041','/partners?q=STAGO-041']){
    await page.goto('/#'+url);
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('region',{name:title})).toHaveCount(0);
  }
  await page.goto('/#/evidence?country=US');
  const exporter=page.getByRole('region',{name:'Download evidence in view'});
  for(const type of ['CSV','JSON']){
    const button=exporter.getByRole('button',{name:'Download '+type,exact:true});
    await expect(button).toBeEnabled();
    const [download]=await Promise.all([page.waitForEvent('download'),button.click()]);
    const data=readFileSync((await download.path())!,'utf8');
    for(const text of [caseFei,'Tcoag Us, Incorporated','Z-0030-2012','STAGO-041'])expect(data).not.toContain(text);
  }
  expect(outside).toEqual([]);
  expect(errors).toEqual([]);
});

test('private full receipt and withheld product record attributes do not ship',()=>{
  const root=new URL('../dist/build-manifest.json',import.meta.url);
  const m=JSON.parse(readFileSync(root,'utf8'));
  const r=JSON.parse(readFileSync(new URL('../lanes/c02-us-tcoag-historical-fei/receipt.json',import.meta.url),'utf8'));
  const blobs=Object.keys(m.assets).filter(p=>p.endsWith('.js')).map(p=>readFileSync(new URL(p,root),'utf8'));
  expect(blobs.length).toBeGreaterThan(0);
  expect(blobs.some(b=>b.includes(title))).toBe(true);
  for(const token of ['Z-0030-2012','historicalReportedRecallingFirmRecord','matchingCaptureCountPerSelector',
    'rawMemberCrc32','cdrh-104078.html',...r.sources.flatMap((s:{url:string;sha256:string})=>[s.url,s.sha256])]){
    expect(blobs.some(b=>b.includes(token)),token).toBe(false);
  }
});
