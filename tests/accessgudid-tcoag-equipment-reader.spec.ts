import {expect,test} from '@playwright/test';

const labels=[
  ['Destiny Plus','05391521421029','9ab81f03-ba11-49cd-9896-013c2f2459d4','H01000P','4, dated 2026-01-07','5009fe7a'],
  ['KC® 1 Delta','05391521421005','0115ba91-3a29-426a-b0be-d4059fb16af3','G05000','2, dated 2018-03-29','84989354'],
  ['KC® 4 Delta','05391521421012','7e1a7306-3a70-4a60-9f41-9f8a4f404c27','N04000','2, dated 2018-03-29','6e96d0d3'],
] as const;
const home='/#/products?country=US';
const linkFor=(q:string)=>'/#/products?'+new URLSearchParams({q,country:'US'});
for(const width of [1440,320]){
  test(`${width}px supplemental equipment labels remain separate across exact offline searches and audits`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto(home);
    const region=page.getByRole('region',{name:'AccessGUDID equipment and software labels'});
    const result=region.getByRole('status');
    const query=page.getByRole('search').getByLabel('Search published evidence');
    const cards=region.getByRole('article');
    await expect(result).toHaveText('18 selected label records in view');
    const roster=region.getByRole('list',{name:'Individual AccessGUDID label records'});
    await expect(roster.getByRole('listitem')).toHaveCount(18);
    await expect(roster.locator('summary').first()).toContainText('Destiny MAX Analyzer');
    await context.setOffline(true);
    for(const [brand,di,key,model,version,sha] of labels){
      await query.fill(key);
      await query.press('Enter');
      await expect(page).toHaveURL(linkFor(key));
      await expect(query).toHaveValue(key);
      await expect(result).toHaveText('1 selected label record in view');
      await expect(cards).toHaveCount(1);
      const card=region.getByRole('article',{name:brand,exact:true});
      await expect(card).toBeVisible();
      const value=(title:string)=>card.getByText(title,{exact:true}).and(card.locator('dt')).locator('xpath=following-sibling::dd[1]');
      await expect(value('Primary DI')).toHaveText(di);
      await expect(value('Public record key')).toHaveText(key);
      await expect(value('Labeler name as filed')).toHaveText('TCOAG IRELAND LIMITED');
      await expect(value('Labeler name as filed').getByRole('link')).toHaveCount(0);
      await expect(value('Version or model text as filed')).toHaveText(model);
      await expect(value('Catalogue number')).toHaveText('Explicitly null in the original record');
      await expect(value('Device publication date')).toHaveText('2016-09-12');
      await expect(value('Public version')).toHaveText(version);
      const audit=card.locator('summary');
      await audit.press('Space');
      await expect(audit).toBeFocused();
      await expect(value('Original SHA-256')).toHaveText(new RegExp('^'+sha+'[0-9a-f]{56}$'));
      await expect(value('Original locator')).toContainText('deviceIdType=Primary');
      await expect(card.getByRole('link',{name:'Open original by primary DI (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di='+di);
      await expect(card.getByRole('link',{name:'Open original by public record key (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?record_key='+key);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      if(di==='05391521421005')await info.attach('exact-accessgudid-label-'+width,{body:await card.screenshot(),contentType:'image/png'});
    }
    await query.fill('2018-03-29');
    await query.press('Enter');
    await expect(page).toHaveURL(linkFor('2018-03-29'));
    await expect(result).toHaveText('2 selected label records in view');
    await expect(cards).toHaveCount(2);
    await expect(region.getByRole('article',{name:'KC® 1 Delta',exact:true})).toBeVisible();
    await expect(region.getByRole('article',{name:'KC® 4 Delta',exact:true})).toBeVisible();
    await query.fill('Tcoag Ireland Ltd');
    await query.press('Enter');
    await expect(page).toHaveURL(linkFor('Tcoag Ireland Ltd'));
    await expect(result).toHaveText('0 selected label records in view');
    await expect(cards).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(linkFor('2018-03-29'));
    await expect(query).toHaveValue('2018-03-29');
    await expect(cards).toHaveCount(2);
    await page.goForward();
    await expect(page).toHaveURL(linkFor('Tcoag Ireland Ltd'));
    await expect(query).toHaveValue('Tcoag Ireland Ltd');
    await expect(cards).toHaveCount(0);
    expect(outbound).toEqual([]);
    await info.attach('alias-empty-'+width,{body:await region.screenshot(),contentType:'image/png'});
  });
}
