import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

const title='Spain historical registered-office evidence';
const name='Spanish corporate notices, not office records';
const summary='Review separate corporate appointment notices';
const cards=[
  ['457984','2023-10-19','2023-10-27','BORME-A-2023-206-08','48860','25','45'],
  ['529673','2024-11-29','2024-12-09','BORME-A-2024-236-08','55800','26','49'],
  ['365918','2025-08-05','2025-08-12','BORME-A-2025-152-08','38164','13','51'],
  ['437301','2026-09-23','2026-10-01','BORME-A-2026-190-08','46058','17','52'],
];

for(const width of [320,1440]){
  test(`${width}px separate Barcelona corporate notices have keyboard and native Back paths offline`,async({page,context},info)=>{
    const outside:string[]=[];
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await context.route('**/*',request=>{
      const url=new URL(request.request().url());
      if(url.hostname==='127.0.0.1')return request.continue();
      outside.push(url.href);return request.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?q=H+B+414823');
    const region=page.getByRole('region',{name:title});
    const entry=region.getByRole('link',{name:'View Spain registered-office evidence'});
    await expect(entry).toBeVisible();
    await expect(region.getByText(summary,{exact:true})).toHaveCount(0);
    await context.setOffline(true);
    await entry.press('Enter');
    const office=region.getByRole('article',{name:'DIAGNOSTICA STAGO SL.'});
    await expect(office).toContainText('Notice 4990 explicitly corrects notice 451417');
    const toggle=region.getByText(summary,{exact:true});
    const modern=region.getByRole('region',{name});
    await expect(toggle).toBeVisible();
    await expect(modern).not.toBeVisible();
    await toggle.press('Space');
    await expect(toggle).toBeFocused();
    await expect(modern).toBeVisible();
    await expect(modern.getByRole('region',{name:/Gazette notice/})).toHaveCount(4);
    for(const [notice,recorded,published,cve,printed,physical,entry] of cards){
      const card=modern.getByRole('region',{name:'Gazette notice '+notice});
      await expect(card.locator('time')).toHaveText([recorded,published]);
      await expect(card).toContainText('Nombramientos (appointments)');
      await expect(card).toContainText(cve);
      await expect(card).toContainText(`printed page ${printed}, PDF page ${physical}, I/A ${entry}`);
    }
    await expect(modern).toContainText('not an officer’s identity or tenure');
    await expect(modern).not.toContainText(/TORRE INBISA|451417|4990/);
    await expect(modern.locator('a[href*=".pdf"]')).toHaveCount(0);
    await expect(modern.getByRole('link',{name:/Basado en datos/})).toHaveAttribute('href','https://www.boe.es');
    await expect(modern.getByRole('link',{name:/Read AEBOE reuse terms/})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await modern.screenshot({path:info.outputPath(`es-borme-corporate-${width}.png`)});
    const open=modern.getByRole('link',{name:'View only notice 529673'});
    await expect(open).toHaveAttribute('href','#/organization?q=BORME+notice+529673&country=ES');
    await open.press('Enter');
    await expect(page).toHaveURL(/q=BORME\+notice\+529673&country=ES/);
    await expect(modern.getByRole('region',{name:/Gazette notice/})).toHaveCount(1);
    await expect(modern.getByRole('heading',{name})).toBeFocused();
    await expect(modern.getByRole('region',{name:'Gazette notice 529673'})).toBeVisible();
    await expect(office).toHaveCount(0);
    await expect(region.getByText('No selected Spanish registry evidence matches this search.',{exact:false})).toHaveCount(0);
    await page.goBack();
    await expect(office).toBeVisible();
    await expect(toggle).toBeVisible();
    await expect(modern).toBeVisible();
    await expect(open).toBeFocused();
    await page.goForward();
    await expect(modern.getByRole('region',{name:'Gazette notice 529673'})).toBeVisible();
    await modern.getByRole('link',{name:'Return to the selected notices for sheet H B 414823'}).press('Enter');
    await expect(office).toBeVisible();
    await expect(modern).toBeVisible();
    await expect(open).toBeFocused();
    await toggle.press('Space');
    await expect(modern).not.toBeVisible();
    await expect(toggle).toBeFocused();
    await toggle.press('Space');
    await expect(modern).toBeVisible();
    await expect(toggle).toBeFocused();
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
  });

  test(`${width}px Spanish source disclosure does not restore from Search scopes and a direct Return reopens its exact row`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?q=H+B+414823&country=ES');
    const region=page.getByRole('region',{name:title});
    const modern=region.getByRole('region',{name});
    const toggle=region.getByText(summary,{exact:true});
    const input=page.getByRole('search').getByLabel('Search published evidence');
    await toggle.press('Space');
    await expect(modern).toBeVisible();
    await input.fill('BORME notice 437301');
    await input.press('Enter');
    await expect(input).toBeFocused();
    await expect(modern.getByRole('region',{name:'Gazette notice 437301'})).toBeVisible();
    await page.goBack();
    await expect(toggle).toBeVisible();
    await expect(modern).not.toBeVisible();
    await expect(input).toBeFocused();
    await toggle.press('Space');
    await page.evaluate(()=>{
      // Capture the router state at the real keyboard-generated link click, after React's handler
      // but before a deferred native hashchange can overwrite an input draft.
      document.addEventListener('click',event=>{
        const expected='/organization?q=BORME+notice+529673&country=ES';
        const finder=document.getElementById('es-borme-appointment-heading');
        const exact=!!finder?.parentElement?.querySelector('a[href="#/organization?q=H+B+414823&country=ES"]');
        const search=document.querySelector<HTMLInputElement>('form[role="search"] input');
        document.documentElement.dataset.esNoticeRouteReady=String(event.defaultPrevented&&
          location.hash==='#'+expected&&exact&&search?.value==='BORME notice 529673');
      },{once:true});
    });
    await modern.getByRole('link',{name:'View only notice 529673'}).press('Enter');
    // Immediately type and submit without waiting for the route or notice to settle.
    await input.fill('BORME notice 529674');
    await input.press('Enter');
    await expect(page.locator('html')).toHaveAttribute('data-es-notice-route-ready','true');
    await expect(page).toHaveURL(/q=BORME\+notice\+529674&country=ES/);
    await expect(input).toBeFocused();
    await expect(toggle).toHaveCount(0);
    await input.fill('DIAGNOSTICA STAGO SL.');
    await input.press('Enter');
    await expect(input).toBeFocused();
    await expect(toggle).toHaveCount(0);
    await input.fill('H B 414823');
    await input.press('Enter');
    await expect(input).toBeFocused();
    await expect(toggle).toBeVisible();
    await expect(modern).not.toBeVisible();
    await page.goto('/#/organization?q=BORME+notice+365918&country=ES');
    await page.reload();
    await expect(modern.getByRole('region',{name:'Gazette notice 365918'})).toBeVisible();
    await modern.getByRole('link',{name:'Return to the selected notices for sheet H B 414823'}).press('Enter');
    await expect(modern).toBeVisible();
    await expect(modern.getByRole('link',{name:'View only notice 365918'})).toBeFocused();
  });
}

test('No broad-match, wrong-country, wrong page or canonical export for modern Spanish notices',async({page})=>{
  await page.goto('/#/organization?q=BORME-A-2024-236-08&country=ES');
  const region=page.getByRole('region',{name:title});
  const modern=region.getByRole('region',{name});
  await expect(modern.getByRole('region',{name:'Gazette notice 529673'})).toBeVisible();
  const search=page.getByRole('search').getByLabel('Search published evidence');
  await search.fill('BORME notice 437301');
  await search.press('Enter');
  await expect(modern.getByRole('region',{name:'Gazette notice 437301'})).toBeVisible();
  await expect(search).toBeFocused();
  for(const q of ['529673','BORME notice 529674','2024-12-09','DIAGNOSTICA STAGO SL.','4990']){
    await search.fill(q);
    await search.press('Enter');
    await expect(region.getByText(summary,{exact:true})).toHaveCount(0);
  }
  await expect(region.getByRole('article',{name:'DIAGNOSTICA STAGO SL.'})).toBeVisible();
  for(const path of ['/organization?country=FR','/products?country=ES','/atlas?country=ES','/trade?country=ES',
    '/partners?country=ES','/evidence?country=ES']){
    await page.goto('/#'+path+'&q=BORME+notice+529673');
    await expect(region.getByText(summary,{exact:true})).toHaveCount(0);
  }
  await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
  await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
});

test('No historical source file pins for modern Spain notices ship in any production JavaScript asset',()=>{
  const source=JSON.parse(readFileSync(new URL('../lanes/c02-es-borme-modern/receipt.json',import.meta.url),'utf8'));
  const manifestUrl=new URL('../dist/build-manifest.json',import.meta.url);
  const manifest=JSON.parse(readFileSync(manifestUrl,'utf8'));
  const assets=Object.keys(manifest.assets).filter(path=>path.startsWith('assets/')&&path.endsWith('.js'));
  expect(assets.length).toBeGreaterThan(0);
  const withheld:string[]=source.events.flatMap((event:{file:string;url:string;sha256:string})=>{
    const path=new URL(event.url).pathname;
    return [event.file,event.url,path,path.split('/').at(-1)!,event.sha256];
  });
  withheld.push(source.rights.file,source.rights.sha256);
  const bodies=assets.map(asset=>({asset,text:readFileSync(new URL(asset,manifestUrl),'utf8')}));
  for(const {asset,text} of bodies){
    const exposed=withheld.reduce((count,token)=>Number(text.includes(token))+count,0);
    expect(exposed,asset+' must exclude modern Spain source URLs and archive pins').toBe(0);
  }
  for(const row of source.events)expect(bodies.some(({text})=>text.includes(row.cve))).toBe(true);
});

test('Modified notice links retain the native new-tab URL without switching the current sheet',async({page,context})=>{
  await page.goto('/#/organization?q=H+B+414823&country=ES');
  const region=page.getByRole('region',{name:title});
  await region.getByText(summary,{exact:true}).press('Space');
  const link=region.getByRole('link',{name:'View only notice 529673'});
  const opened=context.waitForEvent('page');
  await link.click({modifiers:['Control']});
  const tab=await opened;
  await expect(tab).toHaveURL(/q=BORME\+notice\+529673&country=ES/);
  await expect(page).toHaveURL(/q=H\+B\+414823&country=ES/);
  await expect(link).toBeVisible();
  await tab.close();
});
