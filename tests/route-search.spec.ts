import {assertAssetInventory} from '../scripts/asset-profiles.mjs';
import {createHash} from 'node:crypto';
import {expect,test,type BrowserContext,type Page} from '@playwright/test';

const usList='#/products?q=GIR&country=US';
const single='#/products?q=K132076&country=US';
const query=(page:Page)=>page.getByLabel('Search published evidence');
const country=(page:Page)=>page.getByLabel('Evidence jurisdiction');
const list=(page:Page)=>page.getByRole('region',{name:'Selected historical FDA 510(k) decisions',exact:true});
const hashIs=async(page:Page,hash:string)=>await expect.poll(()=>new URL(page.url()).hash).toBe(hash);

async function observe(page:Page,context:BrowserContext){
  const outbound:string[]=[],requests:string[]=[];
  page.on('request',r=>requests.push(r.url()));
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin==='http://127.0.0.1:4173')return r.continue();
    outbound.push(u.href);
    return r.abort();
  });
  return {outbound,requests};
}

async function assertQuery(page:Page,hash:string,value:string){
  await hashIs(page,hash);
  await expect(query(page)).toHaveValue(value);
  const scope=new URLSearchParams(hash.slice(hash.indexOf('?')+1)).get('country')||'';
  await expect(country(page)).toHaveValue(scope);
}

async function enter(page:Page,value:string){
  await query(page).fill(value);
  await query(page).press('Enter');
}

for(const width of [1440,320]){
  for(const repetition of [1,2,3]){
    test(`${width}px native history never puts the single result’s text back into the three-result query, repetition ${repetition}`,async({page,context},info)=>{
      const {outbound,requests}=await observe(page,context);
      await page.setViewportSize({width,height:900});
      await page.goto('/'+usList);
      await assertQuery(page,usList,'GIR');
      await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
      if(width===1440&&repetition===1){
        const res=await page.request.get('/build-manifest.json');
        expect(res.ok()).toBe(true);
        const body=await res.body();
        const manifest=JSON.parse(body.toString());
        assertAssetInventory(Object.keys(manifest.assets),manifest.assetProfile);
        expect(Object.keys(manifest.assets).filter(p=>p.startsWith('data/')).sort()).toEqual(['data/market-2026-08.json','data/market-2026-09.json','data/market-2026-10.json','data/market-index.json','data/market-ndc-index.json','data/release.json']);
        for(const [path,pin] of Object.entries(manifest.assets) as [string,{bytes:number,sha256:string}][]){
          const source=await page.request.get('/'+path);
          expect(source.ok()).toBe(true);
          const bytes=await source.body();
          expect(bytes.length).toBe(pin.bytes);
          expect(createHash('sha256').update(bytes).digest('hex')).toBe(pin.sha256);
        }
        console.log('ROUTE SEARCH BUILD MANIFEST SHA-256 '+createHash('sha256').update(body).digest('hex'));
        await info.attach('route-search-build-manifest',{path:'dist/build-manifest.json',contentType:'application/json'});
      }
      const loaded=requests.length;
      await context.setOffline(true);
      for(let turn=0;turn<2;turn++){
        await enter(page,'K132076');
        await assertQuery(page,single,'K132076');
        await expect(query(page)).toBeFocused();
        await expect(list(page).getByRole('status')).toHaveText('1 selected decision in view');
        await expect(list(page).getByRole('article',{name:'K132076',exact:true})).toBeVisible();
        await page.goBack();
        await assertQuery(page,usList,'GIR');
        await expect(query(page)).toBeFocused();
        await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
        await page.goForward();
        await assertQuery(page,single,'K132076');
        await expect(query(page)).toBeFocused();
        await expect(list(page).getByRole('status')).toHaveText('1 selected decision in view');
        await page.goBack();
        await assertQuery(page,usList,'GIR');
        await expect(query(page)).toBeFocused();
        await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
      }
      expect(requests).toHaveLength(loaded);
      expect(outbound).toEqual([]);
    });
  }

  test(`${width}px active draft survives same-query scope/tab moves but not a different committed address`,async({page,context})=>{
    const {outbound,requests}=await observe(page,context);
    await page.setViewportSize({width,height:900});
    await page.goto('/'+usList);
    await assertQuery(page,usList,'GIR');
    const loaded=requests.length;
    await context.setOffline(true);
    const draft='not submitted';
    await query(page).fill(draft);
    await assertQuery(page,usList,draft);
    await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
    await country(page).selectOption('FR');
    await assertQuery(page,'#/products?q=GIR&country=FR',draft);
    const organization=page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:/Organization/});
    await organization.focus();
    await organization.press('Enter');
    await assertQuery(page,'#/organization?q=GIR&country=FR',draft);
    await page.goBack();
    await assertQuery(page,'#/products?q=GIR&country=FR',draft);
    await page.goBack();
    await assertQuery(page,usList,draft);
    await query(page).press('Enter');
    await assertQuery(page,'#/products?q=not+submitted&country=US',draft);
    await expect(query(page)).toBeFocused();
    await expect(list(page).getByRole('status')).toHaveText('0 selected decisions in view');
    await page.goBack();
    await assertQuery(page,usList,'GIR');
    await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
    await enter(page,'  GIR  ');
    await assertQuery(page,usList,'GIR');
    await expect(query(page)).toBeFocused();

    await enter(page,'K212183');
    const target='#/products?q=K212183&country=US';
    await assertQuery(page,target,'K212183');
    const link=page.getByRole('link',{name:/STA R Max 3, STA Compact Max 3/});
    await expect(link).toHaveCount(1);
    await link.focus();
    await link.press('Enter');
    await assertQuery(page,target+'&record=fda-decision-jpa-k212183','K212183');
    await expect(page.getByRole('article',{name:'STA R Max 3, STA Compact Max 3',exact:true})).toBeFocused();
    await expect(page.getByRole('region',{name:'FDA decision letter: page 1',exact:true})).toBeVisible();
    await page.goBack();
    await assertQuery(page,target,'K212183');
    await expect(link).toBeFocused();
    expect(requests).toHaveLength(loaded);
    expect(outbound).toEqual([]);
  });
}

for(const width of [1440,320]){
  test(`${width}px two tightly spaced form submissions commit the live field and keep native history`,async({page,context})=>{
    const {outbound,requests}=await observe(page,context);
    await page.setViewportSize({width,height:900});
    await page.goto('/'+usList);
    await assertQuery(page,usList,'GIR');
    await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
    const loaded=requests.length;
    await context.setOffline(true);
    const alias='Tcoag Ireland Ltd';
    const aliasHash='#/products?q=Tcoag+Ireland+Ltd&country=US';
    await query(page).fill('K132076');
    // Exercise real Chromium's native form and edit events in one task, before
    // either of the queued hashchange events can settle the React tree.
    const immediate=await query(page).evaluate((node,text)=>{
      if(!(node instanceof HTMLInputElement)||!node.form)throw Error('Missing search form');
      const form=node.form;
      const productsHref=()=>document.querySelector('nav a[aria-current="page"]')?.getAttribute('href');
      const snapshot=()=>({hash:location.hash,href:productsHref(),value:node.value,focused:document.activeElement===node});
      const events:string[]=[];
      const observe=(e:Event)=>events.push(e.type);
      for(const type of ['beforeinput','input','submit'])form.addEventListener(type,observe,true);
      form.requestSubmit();
      const first=snapshot();
      node.select();
      if(!document.execCommand('insertText',false,text))throw Error('Native edit failed');
      form.requestSubmit();
      const second=snapshot();
      for(const type of ['beforeinput','input','submit'])form.removeEventListener(type,observe,true);
      return {first,second,events};
    },alias);
    expect(immediate.events).toContain('input');
    expect(immediate.events.filter(x=>x==='submit')).toHaveLength(2);
    expect(immediate.first).toEqual({hash:single,href:single,value:'K132076',focused:true});
    expect(immediate.second).toEqual({hash:aliasHash,href:aliasHash,value:alias,focused:true});
    await assertQuery(page,aliasHash,alias);
    await expect(list(page).getByRole('status')).toHaveText('0 selected decisions in view');
    await page.goBack();
    await assertQuery(page,single,'K132076');
    await expect(query(page)).toBeFocused();
    await expect(list(page).getByRole('status')).toHaveText('1 selected decision in view');
    await page.goBack();
    await assertQuery(page,usList,'GIR');
    await expect(query(page)).toBeFocused();
    await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
    await page.goForward();
    await assertQuery(page,single,'K132076');
    await page.goForward();
    await assertQuery(page,aliasHash,alias);
    await expect(query(page)).toBeFocused();
    expect(requests).toHaveLength(loaded);
    expect(outbound).toEqual([]);
  });
}

for(const width of [1440,320]){
  test(`${width}px native history discards a prior-query draft without taking focus from Search`,async({page,context})=>{
    const {outbound,requests}=await observe(page,context);
    await page.setViewportSize({width,height:900});
    await page.goto('/'+usList);
    await assertQuery(page,usList,'GIR');
    await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
    const loaded=requests.length;
    await context.setOffline(true);
    const submit=page.getByRole('search').getByRole('button',{name:'Search',exact:true});
    await query(page).fill('K132076');
    await query(page).press('Tab');
    await expect(submit).toBeFocused();
    await submit.press('Enter');
    await assertQuery(page,single,'K132076');
    await expect(submit).toBeFocused();
    await expect(list(page).getByRole('status')).toHaveText('1 selected decision in view');
    await query(page).fill('unsent edit');
    await query(page).press('Tab');
    await expect(submit).toBeFocused();
    await assertQuery(page,single,'unsent edit');
    await page.goBack();
    await assertQuery(page,usList,'GIR');
    await expect(submit).toBeFocused();
    await expect(list(page).getByRole('status')).toHaveText('3 selected decisions in view');
    await page.goForward();
    await assertQuery(page,single,'K132076');
    await expect(submit).toBeFocused();
    await expect(list(page).getByRole('status')).toHaveText('1 selected decision in view');
    expect(requests).toHaveLength(loaded);
    expect(outbound).toEqual([]);
  });
}
