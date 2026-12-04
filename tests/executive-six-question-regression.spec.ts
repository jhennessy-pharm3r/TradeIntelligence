import {expect,test,type BrowserContext,type Page} from '@playwright/test';

const questions=[
  {route:'organization',name:'Who is in the group, and where do they operate?',heading:'Organization'},
  {route:'products',name:'What does the group make and sell?',heading:'Products & materials'},
  {route:'trade',name:'Where is trade publicly observable?',heading:'Global trade'},
  {route:'partners',name:'Which external partners are verified?',heading:'Trading partners'},
  {route:'regulation',name:'Which obligations may apply?',heading:'Regulatory exposure'},
  {route:'evidence',name:'How much of the picture can we verify?',heading:'Evidence library'},
] as const;
const viewports=[{label:'desktop',width:1440,height:900},{label:'320px',width:320,height:850}] as const;
const brief=(page:Page)=>page.getByRole('region',{name:'Executive questions',exact:true});
const question=(page:Page,name:string)=>brief(page).getByRole('link').filter({has:page.getByRole('heading',{name,exact:true})});
const filters=(page:Page)=>page.getByRole('search');
const findingList=(page:Page)=>page.getByRole('region',{name:'Findings you can verify',exact:true});
const field=(page:Page,name:string)=>filters(page).getByLabel(name);
const hashIs=async(page:Page,hash:string)=>await expect.poll(()=>new URL(page.url()).hash).toBe(hash);

async function openBrief(page:Page,context:BrowserContext,width:number,height:number,query=''){
  const external:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1')return r.continue();
    external.push(u.href);return r.abort();
  });
  await page.setViewportSize({width,height});
  const hash=query?'#/overview'+query:'#/overview';
  await page.goto('/'+hash);
  await expect(page.getByRole('heading',{name:'Stago group intelligence',exact:true})).toBeVisible();
  await expect(brief(page).getByRole('link')).toHaveCount(6);
  await hashIs(page,hash);
  await context.setOffline(true);
  return external;
}

async function openRecord(page:Page,scope:'finding'|'source',anchor:string,claim:string,title:string,publisher:string,locator:string){
  const register=scope==='source'?page.getByRole('region',{name:'Public sources in view',exact:true}):findingList(page);
  const link=register.locator('a[data-finding-opener="'+scope+':'+anchor+'"]');
  const from=new URL(page.url()).hash;
  await expect(link).toHaveAttribute('href',from+(from.includes('?')?'&':'?')+'record='+claim);
  await link.focus();
  await link.press('Enter');
  await hashIs(page,from+(from.includes('?')?'&':'?')+'record='+claim);
  const article=page.getByRole('article',{name:title,exact:true});
  await expect(article).toBeFocused();
  const value=(label:string)=>article.getByText(label,{exact:true}).and(article.locator('dt')).locator('xpath=following-sibling::dd[1]');
  await expect(value('Publisher')).toHaveText(publisher);
  await expect(value('Source location')).toHaveText(locator);
  await expect(article.getByRole('link',{name:'Open original source (new tab)',exact:true})).toHaveAttribute('href',/^https:\/\//);
  await page.goBack();
  await hashIs(page,from);
  await expect(article).toHaveCount(0);
  await expect(link).toBeFocused();
}

for(const viewport of viewports){
  for(const q of questions){
    test(viewport.label+' executive question: '+q.route,async({page,context})=>{
      const external=await openBrief(page,context,viewport.width,viewport.height);
      const card=question(page,q.name);
      await expect(card).toHaveAttribute('href','#/'+q.route);
      if(q.route==='partners'||q.route==='regulation')await expect(card).toContainText('Not assessed');
      await card.focus();
      await card.press('Enter');
      await hashIs(page,'#/'+q.route);
      await expect(page.getByRole('heading',{name:q.heading,exact:true,level:1})).toBeVisible();
      switch(q.route){
        case 'organization':
          await openRecord(page,'finding','stago-lemgo-site','stago-lemgo-site','Lemgo instruments and consumables site','Stago','Tcoag Deutschland GmbH');
          break;
        case 'products':
          await openRecord(page,'finding','gudid-03607450589900','gudid-03607450589900','STA Compact Max® 58990','NLM AccessGUDID (FDA GUDID)','Lookup API: gudid.device, Primary identifier and public record fields');
          break;
        case 'trade':
          await expect(page.getByText(/No Shipment Details observations or refusal rates are published/)).toBeVisible();
          await openRecord(page,'finding','fda-refusal-line-ca5a98fe036e92e7ea23','fda-refusal-line-ca5a98fe036e92e7ea23','Tcoag Ireland Limited','U.S. Food and Drug Administration','REFUSAL_ENTRY_2024-Oct2026.csv, data row 50318 (line 50319 at end of record)');
          break;
        case 'partners':
          await expect(page.getByText(/No verified external partners are admitted yet/)).toBeVisible();
          await expect(findingList(page)).toContainText('No evidence for this topic has been published in the pilot. This is not evidence of absence.');
          break;
        case 'regulation': {
          await expect(page.getByText(/No company-specific regulatory assessments are published/)).toBeVisible();
          const eof=page.getByRole('region',{name:'Public regulatory notices'}).getByRole('article',{name:'Greece · EOF recall decision 89087'});
          await expect(eof).toContainText('National Organization for Medicines (EOF)');
          await expect(eof).toContainText('Decision date2026-07-17');
          await eof.getByText('Audit EOF sources',{exact:true}).press('Space');
          await expect(eof.getByRole('link',{name:'Open the EOF decision PDF (new tab)'})).toHaveAttribute('href',/89087\.pdf#page=1$/);
          break;
        }
        case 'evidence':
          await openRecord(page,'source','sfda-wu2608','evidence-sfda-sa-09-02-26-1249','Saudi SFDA notice names Medical Supplies & Services Co. Ltd (MediServ)','Saudi Food and Drug Authority','PDF p. 2, safety alert no. 2; issue and publication date on PDF p. 1');
          break;
      }
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      await page.goBack();
      await hashIs(page,'#/overview');
      await expect(card).toBeVisible();
      expect(external).toEqual([]);
    });
  }

  test(viewport.label+' all executive questions preserve a known search and jurisdiction',async({page,context})=>{
    const query='?q=00801&country=VN';
    const external=await openBrief(page,context,viewport.width,viewport.height,query);
    const checkFilter=async()=>{
      await expect(field(page,'Search published evidence')).toHaveValue('00801');
      await expect(field(page,'Evidence jurisdiction')).toHaveValue('VN');
    };
    await checkFilter();
    for(const q of questions){
      const card=question(page,q.name);
      await expect(card).toHaveAttribute('href','#/'+q.route+query);
      await card.focus();
      await card.press('Enter');
      await hashIs(page,'#/'+q.route+query);
      await expect(page.getByRole('heading',{name:q.heading,exact:true,level:1})).toBeVisible();
      await checkFilter();
      if(q.route==='organization'){
        await expect(findingList(page).locator('[data-finding-opener="finding:partner-tcoag-makes-00801"]')).toBeVisible();
      }else if(q.route==='products'){
        await expect(findingList(page).locator('[data-finding-opener="finding:product-vn-indexed-insert-00801"]')).toBeVisible();
        await expect(findingList(page).locator('[data-finding-opener="finding:product-sta-maxi-reducer"]')).toHaveCount(0);
      }else if(q.route==='evidence'){
        await expect(page.getByRole('region',{name:'Public sources in view',exact:true}).locator('[data-finding-opener="source:vn-declaration-632785"]')).toBeVisible();
        await expect(page.getByRole('region',{name:'Public sources in view',exact:true}).locator('[data-finding-opener="source:sfda-wu2608"]')).toHaveCount(0);
      }else{
        await expect(findingList(page)).toContainText('No published records match these filters. This is not evidence of absence.');
      }
      await page.goBack();
      await hashIs(page,'#/overview'+query);
      await checkFilter();
      await expect(card).toBeVisible();
    }
    expect(external).toEqual([]);
  });
}
