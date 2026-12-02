import {expect,test,type BrowserContext,type Page} from '@playwright/test';

const origin='http://127.0.0.1:4173';
const listRoute=(fei:string)=>'#/organization?q='+fei+'&country=US';
const detailRoute=(fei:string)=>listRoute(fei)+'&record=fda-facility-'+fei;
const facilities=(page:Page)=>page.getByRole('region',{name:'FDA facility address records',exact:true});
const link=(page:Page,fei:string)=>facilities(page).getByRole('list',{name:'FDA establishment IDs in view'}).getByRole('link',{name:new RegExp(fei)});
const hash=(page:Page,value:string)=>expect.poll(()=>new URL(page.url()).hash).toBe(value);

async function requestGuard(context:BrowserContext){
  const local:string[]=[],external:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.origin===origin){local.push(u.pathname);return r.continue();}
    external.push(u.href);return r.abort();
  });
  return ()=>({local:local.length,external:[...external]});
}
async function filters(page:Page,fei:string){
  await expect(page.getByLabel('Search published evidence')).toHaveValue(fei);
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
}

for(const width of [1440,320]){
  test(`${width}px native history refocuses only the exact filtered FEI opener`,async({page,context})=>{
    const requests=await requestGuard(context);
    await page.setViewportSize({width,height:880});
    const first='2245451',second='3001573851';
    await page.goto('/'+listRoute(first));
    await expect(link(page,first)).toBeVisible();
    const loaded=requests();
    await context.setOffline(true);

    for(const fei of [first,second]){
      const other=fei===first?second:first;
      const opener=link(page,fei),detail=facilities(page).getByRole('article');
      await hash(page,listRoute(fei));
      await expect(link(page,other)).toHaveCount(0);
      await opener.press('Enter');
      await hash(page,detailRoute(fei));
      await expect(detail).toBeFocused();
      await expect(detail).toContainText('FDA ESTABLISHMENT ID · '+fei);
      await page.goBack();
      await hash(page,listRoute(fei));
      await filters(page,fei);
      await expect(opener).toBeFocused();
      await page.goForward();
      await hash(page,detailRoute(fei));
      await expect(detail).toBeFocused();
      await page.goBack();
      await hash(page,listRoute(fei));
      await expect(opener).toBeFocused();
      await expect(detail).toHaveCount(0);
      if(fei===first){
        const q=page.getByLabel('Search published evidence');
        await q.fill(second);
        await q.press('Enter');
        await expect(link(page,second)).toBeVisible();
      }
    }
    expect(requests()).toEqual(loaded);
    expect(context.pages()).toHaveLength(1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });

  test(`${width}px a direct FEI deep link closed by keyboard does not guess an opener`,async({page,context})=>{
    const requests=await requestGuard(context);
    const fei='2245451';
    await page.setViewportSize({width,height:880});
    await page.goto('/'+detailRoute(fei));
    const detail=facilities(page).getByRole('article',{name:'DIAGNOSTICA STAGO, INC.',exact:true});
    await expect(detail).toBeFocused();
    const loaded=requests();
    await context.setOffline(true);
    await detail.getByRole('link',{name:'Close facility detail',exact:true}).press('Enter');
    await hash(page,listRoute(fei));
    await filters(page,fei);
    await expect(link(page,fei)).toBeVisible();
    await expect(link(page,fei)).not.toBeFocused();
    await page.goBack();
    await hash(page,detailRoute(fei));
    await expect(detail).toBeFocused();
    await page.goForward();
    await hash(page,listRoute(fei));
    await expect(link(page,fei)).not.toBeFocused();
    expect(requests()).toEqual(loaded);
    expect(context.pages()).toHaveLength(1);
  });
}

for(const width of [1440,320]){
  test(`${width}px a queued search notification does not erase the immediately opened FEI`,async({page,context})=>{
    const requests=await requestGuard(context);
    const initial='2245451',final='3001573851';
    await page.setViewportSize({width,height:880});
    await page.goto('/'+listRoute(initial));
    await expect(link(page,initial)).toBeVisible();
    const loaded=requests();
    await context.setOffline(true);
    const search=page.getByLabel('Search published evidence');
    await page.evaluate(()=>{
      const tracked=window as Window & {feiHashTrace?:Array<[string,string,string]>};
      const trace: Array<[string,string,string]>=[];
      tracked.feiHashTrace=trace;
      window.addEventListener('hashchange',event=>{
        trace.push([new URL(event.oldURL).hash,new URL(event.newURL).hash,location.hash]);
      },{capture:true});
    });
    await search.fill(final);
    // Real form + anchor navigation in a single task, before the prior native
    // hashchange is delivered. The ordinary keyboard path above is unchanged.
    await search.evaluate((node,target)=>{
      if(!(node instanceof HTMLInputElement)||!node.form)throw Error('Search form missing');
      node.form.requestSubmit();
      const next=Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-finding-opener]'))
        .find(a=>a.getAttribute('href')===target);
      if(!next)throw Error('Exact FEI opener missing after search');
      next.focus();
      next.click();
    },detailRoute(final));
    await hash(page,detailRoute(final));
    await expect(facilities(page).getByRole('article')).toBeFocused();
    const trace=()=>page.evaluate(()=>(window as Window & {feiHashTrace?:Array<[string,string,string]>}).feiHashTrace);
    await expect.poll(trace).toEqual([
      [listRoute(initial),listRoute(final),detailRoute(final)],
      [listRoute(final),detailRoute(final),detailRoute(final)],
    ]);
    await page.goBack();
    await hash(page,listRoute(final));
    await filters(page,final);
    await expect(link(page,final)).toBeFocused();
    await expect(link(page,initial)).toHaveCount(0);
    expect(requests()).toEqual(loaded);
  });
}

test('320px immediate Back restores the exact FEI when the earlier search notification renders the detail',async({page,context})=>{
  const requests=await requestGuard(context);
  await page.setViewportSize({width:320,height:880});
  const initial='2245451',target='3001573851';
  await page.addInitScript(({targetList,targetDetail})=>{
    let delayed:HashChangeEvent|undefined;
    let heldOnce=false;
    const trace: Array<[string,string,string,string]>=[];
    Object.assign(window,{feiHistoryBackTrace:trace});
    window.addEventListener('hashchange',event=>{
      const oldHash=new URL(event.oldURL).hash,newHash=new URL(event.newURL).hash;
      const held=!heldOnce&&event.isTrusted&&oldHash===targetList&&newHash===targetDetail;
      trace.push([oldHash,newHash,location.hash,held?'held':event.isTrusted?'native':'delayed']);
      // Deliver this notification later, after Back. The preceding search
      // notification still renders the actual detail using the live URL.
      if(held){
        heldOnce=true;
        event.stopImmediatePropagation();
        delayed=new HashChangeEvent('hashchange',{oldURL:event.oldURL,newURL:event.newURL});
      }
      if(delayed&&oldHash===targetDetail&&newHash===targetList){
        const prior=delayed;delayed=undefined;
        queueMicrotask(()=>window.dispatchEvent(prior));
      }
    },{capture:true});
  },{targetList:listRoute(target),targetDetail:detailRoute(target)});
  await page.goto('/'+listRoute(initial));
  await expect(link(page,initial)).toBeVisible();
  const loaded=requests();
  await context.setOffline(true);
  const search=page.getByLabel('Search published evidence');
  await search.fill(target);
  await search.evaluate((node,targetHref)=>{
    if(!(node instanceof HTMLInputElement)||!node.form)throw Error('Search form missing');
    node.form.requestSubmit();
    const next=Array.from(document.querySelectorAll<HTMLAnchorElement>('a[data-finding-opener]'))
      .find(a=>a.getAttribute('href')===targetHref);
    if(!next)throw Error('Exact FEI opener missing after search');
    next.focus();
    next.click();
  },detailRoute(target));
  await hash(page,detailRoute(target));
  await expect(facilities(page).getByRole('article')).toBeFocused();
  const trace=()=>page.evaluate(()=>(window as Window & {feiHistoryBackTrace:string[][]}).feiHistoryBackTrace);
  await expect.poll(trace).toEqual([
    [listRoute(initial),listRoute(target),detailRoute(target),'native'],
    [listRoute(target),detailRoute(target),detailRoute(target),'held'],
  ]);
  await page.goBack();
  await hash(page,listRoute(target));
  await filters(page,target);
  await expect.poll(async()=>(await trace()).slice(-2)).toEqual([
    [detailRoute(target),listRoute(target),listRoute(target),'native'],
    [listRoute(target),detailRoute(target),listRoute(target),'delayed'],
  ]);
  await expect(link(page,target)).toBeFocused();
  await expect(link(page,initial)).toHaveCount(0);
  await page.goForward();
  await hash(page,detailRoute(target));
  await expect(facilities(page).getByRole('article')).toBeFocused();
  await page.goBack();
  await hash(page,listRoute(target));
  await expect(link(page,target)).toBeFocused();
  expect(requests()).toEqual(loaded);
});
