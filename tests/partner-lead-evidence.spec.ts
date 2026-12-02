import {expect,test} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';

const title='Source checks for potential trading partners';
const release:typeof import('../public/data/release.json')=JSON.parse(readFileSync('public/data/release.json','utf8'));
const claimCount=release.claims.length;
const verifiedPartnerCount=release.claims.filter(row=>row.topic==='partners').length;
for(const width of [1440,320]){
  test(`six held-role reasons and locators are keyboard-readable offline at ${width}px`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.hostname==='127.0.0.1')return r.continue();
      outbound.push(url.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/evidence');
    const region=page.getByRole('region',{name:title,exact:true});
    await expect(region.getByText(/6 role leads reviewed; none met the requirements/)).toBeVisible();
    await expect(region.getByText(/not evidence that Stago has no external partners/)).toBeVisible();
    const outer=region.getByText('Why the six role leads were not counted',{exact:true});
    await expect(region.getByRole('article')).toHaveCount(0);
    await context.setOffline(true);
    await outer.focus();
    await outer.press('Enter');
    await expect(outer).toBeFocused();
    const examples=[
      ['Martin Dow Specialities','physical page 6, row 6','ELI-00160'],
      ['MediServ','SA-07-09-25-1038','not appointment'],
      ['Medigroup Vietnam','Official index only; original not verified','Declaration 701567'],
      ['SD Innovation','SIREN 451465231','993815505; not a role match'],
      ['Triolab Oy','both relationship registrations are lapsed','Last relationship-record update'],
      ['Akers Biosciences','CIK 0001321834','RNS 8393I'],
    ];
    await expect(region.getByRole('article')).toHaveCount(examples.length);
    for(const [name,a,b] of examples){
      const lead=region.getByRole('article',{name,exact:true});
      await expect(lead.getByText('Why it is held:',{exact:true})).toBeVisible();
      await expect(lead.getByText('What would verify it:',{exact:true})).toBeVisible();
      const summary=lead.getByText('Source details for '+name,{exact:true});
      await summary.focus();
      await summary.press('Enter');
      await expect(summary).toBeFocused();
      await expect(lead.getByText(a,{exact:false}).first()).toBeVisible();
      await expect(lead.getByText(b,{exact:false}).first()).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    const medigroup=region.getByRole('article',{name:'Medigroup Vietnam',exact:true});
    await expect(medigroup.getByText('Official index only; original not verified',{exact:true})).toHaveCount(3);
    await expect(medigroup.getByText('Hosted by Vietnam Ministry of Health',{exact:true})).toHaveCount(3);
    await expect(medigroup.getByText('Stago · Filed authorization',{exact:true})).toBeVisible();
    await expect(medigroup.getByText('Medigroup Vietnam · Submitted declaration',{exact:true})).toHaveCount(2);
    const sd=region.getByRole('article',{name:'SD Innovation',exact:true});
    await expect(sd.getByText(/Frouard registration is an administrative lead.*link.*has not been verified/)).toBeVisible();
    await expect(sd.getByText('SD Innovation · First-party family page',{exact:true})).toBeVisible();
    await expect(sd.getByText('Medigroup Vietnam · Submitted declaration',{exact:true})).toBeVisible();
    await expect(sd.getByText('Official index only; original not verified',{exact:true})).toBeVisible();
    await expect(region.getByText(/Publications Office of the European Union.*Tenders Electronic Daily/)).toBeVisible();
    const link=region.getByRole('link',{name:'Open the reviewed cohort receipt (new tab)',exact:true});
    await expect(link).toHaveAttribute('href',/\/3adb1698af55f662b1f98a00215190a064a41642\//);
    await expect(link).toHaveAttribute('target','_blank');
    expect(outbound).toEqual([]);
  });
}

test('review suppresses on filters or detail and never alters the Trading Partners list or export payload',async({page})=>{
  await page.goto('/#/evidence');
  const region=page.getByRole('region',{name:title,exact:true});
  await expect(region).toBeVisible();
  const ledger=page.getByRole('region',{name:'Public evidence records',exact:true});
  await expect(ledger.getByText(`${claimCount} records in view`,{exact:true})).toBeVisible();
  const script=await page.locator('script[type="module"][src]').getAttribute('src');
  if(!script)throw Error('Missing built application script');
  const body=await (await page.request.get(new URL(script,page.url()).href)).text();
  for(const marker of ['personallyIdentifyingData','franceSameNameControl','sourceScopedIds','relationshipRegistrationStatus','recordsDataRaw']){
    expect(body.includes(marker),marker).toBe(false);
  }
  const exporter=page.getByRole('region',{name:'Download evidence in view'});
  await expect(exporter.getByRole('status')).toHaveText(`${claimCount} findings available to download.`);
  for(const format of ['JSON','CSV']){
    const [file]=await Promise.all([page.waitForEvent('download'),exporter.getByRole('button',{name:'Download '+format,exact:true}).click()]);
    const data=await readFile((await file.path())!,'utf8');
    if(format==='JSON')expect(JSON.parse(data).row_count).toBe(claimCount);
    else expect(data.trimEnd().split('\r\n')).toHaveLength(claimCount+1);
    for(const id of ['pk-martin-dow-specialities','sa-mediserv','vn-medigroup-vietnam','fi-triolab-oy','fr-sd-innovation','us-akers-biosciences']){
      expect(data.includes(id),id).toBe(false);
    }
  }
  const q=page.getByLabel('Search published evidence');
  await q.fill('00741');
  await page.getByRole('button',{name:'Search',exact:true}).click();
  await expect(region).toHaveCount(0);
  await page.goBack();
  await expect(region).toBeVisible();
  for(const route of ['#/evidence?country=VN','#/evidence?record=role-medigroup-authorization-2024','#/organization','#/partners']){
    await page.goto('/'+route);
    await expect(page.getByRole('heading',{name:/Public evidence records|Findings you can verify/})).toBeVisible();
    await expect(region).toHaveCount(0);
  }
  const partners=page.getByRole('region',{name:'Findings you can verify',exact:true});
  await expect(partners.getByText(`${verifiedPartnerCount} ${verifiedPartnerCount===1?'record':'records'} in view`,{exact:true})).toBeVisible();
});
