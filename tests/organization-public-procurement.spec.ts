import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [320,1440]){
  test(`Organization procurement roles, source locators and native history offline at ${width}px`,async({page,context},info)=>{
    const allRequests:string[]=[],outside:string[]=[],errors:string[]=[];
    await context.route('**/*',r=>{
      const url=r.request().url();allRequests.push(url);
      if(new URL(url).hostname==='127.0.0.1')return r.continue();
      outside.push(url);return r.abort();
    });
    page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization');
    const region=page.getByRole('region',{name:'Public procurement chronology',exact:true});
    const table=region.getByRole('table',{name:'Dated public records naming a Stago organization'});
    const rows=table.locator('tbody tr');
    await expect(rows).toHaveCount(4);
    await expect(rows.locator('time')).toHaveText(['2024-01-11','2024-06-13','2024-09-24','2025-10-27']);
    await expect(region.getByRole('status')).toContainText('4 dated observations across 3 cases');
    await expect(region.getByRole('complementary',{name:'Separate third-party evidence'})).toContainText('no Stago legal party');
    await expect(table).not.toContainText('Triolab');
    await region.screenshot({path:info.outputPath(`organization-public-procurement-${width}.png`)});
    const baselineRequests=[...allRequests];
    await context.setOffline(true);
    const search=page.getByRole('search').getByLabel('Search published evidence');
    await search.fill('417384');await search.press('Enter');
    await expect(region.getByRole('status')).toContainText('1 dated observation across 1 case');
    const award=table.getByRole('link',{name:'UGAP public award 417384'});
    await award.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=417384&at-org-procurement=public-award-signature$/);
    const detail=region.getByRole('article',{name:'UGAP public award 417384'});
    await expect(detail.getByRole('heading')).toBeFocused();
    await expect(detail).toContainText('2025-10-27');
    await expect(detail).toContainText('signature on physical page 30');
    await expect(detail).toContainText('November 14 date belongs to contract 417383');
    await expect(detail).toContainText('DIAGNOSTICA STAGO · contract holder');
    await expect(detail).toContainText('STAGO BIOCARE · co-contractor');
    await expect(detail).toContainText('one composite notice organization ORG-0017');
    await expect(detail).not.toContainText('841025711');
    const audit=detail.getByRole('link',{name:/Audit the publisher/});
    await expect(audit).toHaveAttribute('href',new RegExp('^https://www\\.boamp\\.fr/'));
    await expect(audit).toHaveAttribute('target','_blank');
    await region.screenshot({path:info.outputPath(`organization-public-procurement-au-${width}.png`)});
    await page.goBack();
    await expect(award).toBeFocused();
    await expect(search).toHaveValue('417384');
    await page.goForward();
    await expect(detail.getByRole('heading')).toBeFocused();
    await page.goBack();
    await page.goBack();await expect(rows).toHaveCount(4);
    const nz=table.getByRole('link',{name:'Pharmac listing decision'});
    await nz.press('Enter');
    const pharmac=region.getByRole('article',{name:'Pharmac listing decision'});
    await expect(pharmac).toContainText('Diagnostica Stago Pty Limited');
    await expect(pharmac).toContainText('October 1, 2024 was the listing day as announced');
    await expect(pharmac).not.toContainText('Diagnostica Stago Pty Ltd');
    await page.goBack();await expect(nz).toBeFocused();
    await region.getByRole('link',{name:'TED third-party award 136730-2026'}).press('Enter');
    const ted=region.getByRole('article',{name:'TED third-party award 136730-2026'});
    await expect(ted).toContainText('2026-02-19+02:00');
    await expect(ted).toContainText('06297060');
    await expect(ted).toContainText('No Stago legal party is named');
    await page.goBack();
    const drop=page.getByRole('search').getByLabel('Evidence jurisdiction');
    await drop.selectOption('US');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('UT San Antonio approved order');
    await expect(region.getByRole('complementary')).toHaveCount(0);
    // An event parameter copied from another country cannot bypass the submitted scope.
    await page.evaluate(()=>{window.location.hash='/organization?country=US&at-org-procurement=public-award-signature';});
    await expect(region.getByRole('article')).toHaveCount(0);
    await expect(rows).toHaveCount(1);
    await rows.getByRole('link').press('Enter');
    const ut=region.getByRole('article',{name:'UT San Antonio approved order'});
    await expect(ut).toContainText('PO 0001360170; line 1');
    await expect(ut).toContainText('The University of Texas Health Science Center at San Antonio');
    await expect(ut).toContainText('September 1, 2025 integration, not the January 2024 buyer');
    await expect(ut).not.toContainText('Cap Piercing');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(allRequests).toEqual(baselineRequests);
    expect(outside).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('the chronology appears only in Organization and adds no partner/canonical row',async({page})=>{
  await page.goto('/#/organization?at-org-procurement=public-award-signature');
  const region=page.getByRole('region',{name:'Public procurement chronology'});
  await expect(region.getByRole('article',{name:'UGAP public award 417384'}).getByRole('heading')).toBeFocused();
  await page.evaluate(()=>{location.hash='/partners';});
  await expect(region).toHaveCount(0);
  await page.evaluate(()=>{location.hash='/products?country=US';});
  await expect(region).toHaveCount(0);
  await page.evaluate(()=>{location.hash='/evidence';});
  const exporter=page.getByRole('region',{name:'Download evidence in view'});
  const [d]=await Promise.all([page.waitForEvent('download'),exporter.getByRole('button',{name:'Download JSON'}).press('Enter')]);
  const result=JSON.parse(readFileSync((await d.path())!,'utf8'));
  expect(result.row_count).toBeGreaterThanOrEqual(110);
  expect(JSON.stringify(result)).not.toMatch(/UGAP public award 417384|TED third-party award 136730-2026|UT San Antonio approved order|Pharmac listing decision|516330-2026|28057968/);
});

for(const width of [320,1440]){
  test(`Netherlands tender intent remains scoped, keyboard reachable and separate at ${width}px`,async({page,context},info)=>{
    const requests:string[]=[],errors:string[]=[];
    await context.route('**/*',r=>{
      const url=r.request().url();requests.push(url);
      return new URL(url).hostname==='127.0.0.1'?r.continue():r.abort();
    });
    page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization');
    const region=page.getByRole('region',{name:'Public procurement chronology',exact:true});
    const section=region.getByRole('complementary',{name:'Separate tender intent evidence'});
    const link=section.getByRole('link',{name:'TED tender intent 516330-2026'});
    await expect(link).toHaveCount(1);
    await expect(region.getByRole('status')).toContainText('4 dated observations across 3 cases');
    await expect(region.getByRole('table')).not.toContainText('516330-2026');
    const baseline=[...requests];
    await context.setOffline(true);
    await link.press('Enter');
    const detail=region.getByRole('article',{name:'TED tender intent 516330-2026'});
    await expect(detail.getByRole('heading')).toBeFocused();
    await expect(detail.getByRole('heading')).toHaveText('TED tender intent 516330-2026');
    await expect(detail).toContainText('Stago BNL B.V. · tenderer as filed · Notice party reference ORG-0002');
    await expect(detail).not.toContainText(/notice ID ORG-0002/i);
    await expect(detail).toContainText('28057968 (BT-501)');
    await expect(detail).toContainText('Voluntary ex-ante transparency notice (VEAT)');
    await expect(detail).toContainText('Publications Office of the European Union (TED)');
    await expect(detail).toContainText('2026-07-23+02:00');
    await expect(detail).toContainText('2026-07-27+02:00');
    await expect(detail).toContainText('2026-12-04 UTC');
    await expect(detail).toContainText('No independent trade-register match is verified');
    await expect(detail).toContainText('Declared intent does not verify an award, a contract, delivery, a shipment, ownership');
    await expect(detail).not.toContainText(/LUMC|Leids Universitair|review body|KVK/);
    await expect(detail.locator('a[href^="http"]')).toHaveCount(0);
    await detail.screenshot({path:info.outputPath(`tender-intent-${width}.png`)});
    await page.goBack();await expect(link).toBeFocused();
    await page.goForward();await expect(detail.getByRole('heading')).toBeFocused();
    await detail.getByRole('link',{name:'Return to procurement chronology'}).press('Enter');
    await expect(link).toBeFocused();
    for(const query of ['28057968','516330-2026','LUMC']){
      await page.evaluate(q=>{location.hash='/organization?q='+q+'&at-org-procurement=tender-intent-publication';},query);
      await expect(section).toHaveCount(0);
      await expect(detail).toHaveCount(0);
    }
    await page.evaluate(()=>{location.hash='/organization?country=FR&q=TED+516330-2026&at-org-procurement=tender-intent-publication';});
    await expect(detail).toHaveCount(0);
    await page.evaluate(()=>{location.hash='/organization?country=NL&q=TED+516330-2026&at-org-procurement=tender-intent-publication';});
    await expect(detail.getByRole('heading')).toBeFocused();
    await page.evaluate(()=>{location.hash='/organization?country=NL&q=Stago+BNL+B.V.';});
    await expect(link).toHaveCount(1);
    await expect(region.getByRole('status')).toContainText('0 dated observations across 0 cases');
    await expect(region.getByText(/No dated rows match in the main procurement chronology/)).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(requests).toEqual(baseline);
    expect(errors).toEqual([]);
  });
}

for(const width of [320,1440]){
  test(`exact French administrative disclosure uses keyboard and remains outside procurement counts at ${width}px`,async({page,context},info)=>{
    const outside:string[]=[],errors:string[]=[];
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
      outside.push(r.request().url());return r.abort();
    });
    page.on('pageerror',e=>errors.push(e.message));
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?country=FR');
    const region=page.getByRole('region',{name:'Public procurement chronology',exact:true});
    const auxiliary=region.getByRole('complementary',{name:'Separate administrative procurement evidence'});
    const summary=auxiliary.getByText('DECP 2026F00222: administrative fields',{exact:true});
    const table=region.getByRole('table');
    await expect(auxiliary).toHaveCount(1);
    await expect(table.locator('tbody tr')).toHaveCount(1);
    await expect(table).toContainText('UGAP public award 417384');
    await expect(table).not.toContainText('2026F00222');
    await expect(region.getByRole('status')).toContainText('1 dated observation across 1 case');
    await expect(auxiliary.getByText('Notification receipt date as filed',{exact:true})).toBeHidden();
    await context.setOffline(true);
    await summary.press('Enter');
    await expect(summary).toBeFocused();
    const field=(label:string)=>auxiliary.getByText(label,{exact:true}).and(auxiliary.locator('dt')).locator('xpath=following-sibling::dd[1]');
    await expect(auxiliary.locator('dt')).toHaveCount(6);
    await expect(field('Contract key as filed')).toHaveText('2026F00222');
    await expect(field('Buyer identifier as filed')).toHaveText('13000501000033');
    await expect(field('Holder identifier in position 1 as filed')).toHaveText('84102571100018');
    await expect(field('Holder identifier type as filed')).toHaveText('SIRET');
    await expect(field('Notification receipt date as filed').locator('time')).toHaveAttribute('datetime','2026-01-08');
    await expect(field('Essential data publication date as filed').locator('time')).toHaveAttribute('datetime','2026-01-11');
    await expect(auxiliary).toContainText('not a sole-holder finding');
    await expect(auxiliary).toContainText('not prospecting or solicitation');
    await expect(auxiliary).not.toContainText(/UGAP|STAGO BIOCARE|Paris|product|adresse|€/i);
    await expect(auxiliary.getByRole('link')).toHaveCount(0);
    await auxiliary.screenshot({path:info.outputPath(`decp-role-${width}.png`)});
    await summary.press('Space');
    await expect(summary).toBeFocused();
    await expect(auxiliary.getByText('Notification receipt date as filed',{exact:true})).toBeHidden();
    const go=(q:string,country='FR')=>page.evaluate(({q,country})=>{
      location.hash='/organization?'+new URLSearchParams({q,country});
    },{q,country});
    for(const q of ['417384','STAGO BIOCARE','2026F00222','13000501000033','84102571100018']){
      await go(q);await expect(auxiliary).toHaveCount(0);
    }
    await go('DECP 2026F00222','US');await expect(auxiliary).toHaveCount(0);
    await go('decp 2026F00222');await expect(auxiliary).toHaveCount(1);
    await expect(region.getByRole('status')).toContainText('0 dated observations across 0 cases');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(outside).toEqual([]);expect(errors).toEqual([]);
  });
}

test('administrative exact keys do not enter canonical Evidence download bytes',async({page})=>{
  await page.goto('/#/evidence?q=DECP+2026F00222&country=FR');
  await expect(page.getByRole('complementary',{name:'Separate administrative procurement evidence'})).toHaveCount(0);
  for(const name of ['Download CSV','Download JSON'])await expect(page.getByRole('button',{name,exact:true})).toBeDisabled();
  await page.goto('/#/evidence?country=FR');
  for(const name of ['Download CSV','Download JSON']){
    const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name,exact:true}).press('Enter')]);
    expect(readFileSync((await download.path())!,'utf8')).not.toMatch(/2026F00222|13000501000033/);
  }
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});
