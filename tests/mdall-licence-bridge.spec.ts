import {test,expect,type Locator} from '@playwright/test';
import {createServer,type Server} from 'node:http';
import {readFileSync} from 'node:fs';

const referenceHref='#/regulation?country=CA';
const first='product-ca-mdall-69138-812253';
const second='product-ca-mdall-97027-812253';
const details='Health Canada licence and device evidence';
const refTitle='Canadian device and establishment licence records';
const openingName='Compare Canadian device and establishment record types';
const backName='Back to the Health Canada licence–device evidence';
const stateKey='tradeIntelligenceMdallLicenceBridge';
const mount='/TradeIntelligence/';
const outerSentinel='?private=outer-cache-sentinel';
const resolved=(link:Locator)=>link.evaluate((a:HTMLAnchorElement)=>a.href);
const clean=(origin:string,path:string,hash:string)=>origin+path+hash;

let subpathServer:Server, subpathOrigin:string;
const documentRequests:{path:string;referer:string|undefined}[]=[];
test.beforeAll(async()=>{
  // Run the exact dist bytes at a real Pages-style HTTP mount. Request
  // interception would change document/history semantics in some browsers.
  const {assets}=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
  const media={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json'};
  subpathServer=createServer((request,response)=>{
    const pathname=new URL(request.url??'/', 'http://127.0.0.1').pathname;
    const asset=pathname===mount?'index.html':pathname.startsWith(mount)?pathname.slice(mount.length):'';
    if(!Object.hasOwn(assets,asset)){response.writeHead(404).end();return;}
    if(pathname===mount)documentRequests.push({path:request.url??'',referer:request.headers.referer});
    const type=asset.split('.').at(-1) as keyof typeof media;
    response.writeHead(200,{'Content-Type':media[type]}).end(readFileSync('dist/'+asset));
  });
  await new Promise<void>((resolve,reject)=>{
    subpathServer.once('error',reject).listen(0,'127.0.0.1',resolve);
  });
  const addr=subpathServer.address();
  if(!addr||typeof addr==='string')throw Error('No preview TCP address');
  subpathOrigin='http://127.0.0.1:'+addr.port;
});
test.afterAll(async()=>{
  if(subpathServer?.listening){
    subpathServer.closeAllConnections();
    await new Promise<void>((resolve,reject)=>subpathServer.close(err=>err?reject(err):resolve()));
  }
});

for(const width of [320,1440])test('MDALL record to general Canadian reference and back at '+width+'px',async({page,context})=>{
  await page.setViewportSize({width,height:900});
  const requests:string[]=[];
  page.on('request',req=>requests.push(req.url()));
  await page.goto(subpathOrigin+mount+outerSentinel+'#/products?q=DIAGNOSTICA%20STAGO&country=CA');
  const origin=new URL(page.url()).origin;
  const productRegister=page.getByRole('region',{name:'Canada · MDALL register'});
  const search=productRegister.getByRole('textbox',{name:'Search this table'});
  await search.fill('812253');await search.press('Enter');
  const result=productRegister.getByRole('link',{name:/Open evidence for 69138\/812253/});
  await result.press('Enter');
  const detail=page.getByRole('region',{name:details,exact:true});
  const original=await page.evaluate(()=>location.hash);
  const originEntry=await page.evaluate(()=>location.href);
  expect(originEntry).toContain(outerSentinel);
  expect(original).toContain('q=DIAGNOSTICA+STAGO');
  expect(original).toContain('record='+first);
  expect(original).toContain('812253');
  const opener=detail.getByRole('link',{name:openingName});
  expect(await resolved(opener)).toBe(clean(origin,mount,referenceHref));
  await expect(detail).toContainText('does not evaluate this device or establish a company’s establishment licence');
  await expect(detail).toContainText('2017-03-29');
  const count=requests.length;
  await context.setOffline(true);
  await opener.press('Enter');
  await expect.poll(()=>page.evaluate(()=>location.href)).toBe(clean(origin,mount,referenceHref));
  const reference=page.getByRole('region',{name:refTitle,exact:true});
  const heading=reference.getByRole('heading',{name:refTitle,exact:true});
  await expect(heading).toBeFocused();
  await expect(reference).toContainText('Medical device licence listing (MDALL)');
  await expect(reference).toContainText('Medical device establishment licence listing (MDEL)');
  await expect(reference).toContainText('No individual licence, product or company was evaluated');
  const cleanBack=reference.getByRole('link',{name:backName});
  expect(await resolved(cleanBack)).toBe(clean(origin,mount,'#/products?country=CA&record='+first));
  const state=await page.evaluate(k=>history.state[k],stateKey);
  expect(state).toEqual({id:first,side:'reference',ticket:expect.any(String)});
  expect(JSON.stringify(state)).not.toMatch(/DIAGNOSTICA|outer-cache-sentinel/);
  await page.goBack();
  await expect(opener).toBeFocused();
  await expect.poll(()=>page.evaluate(()=>location.href)).toBe(originEntry);
  await page.goForward();await expect(heading).toBeFocused();
  expect(page.url()).toBe(clean(origin,mount,referenceHref));
  await cleanBack.press('Enter');await expect(opener).toBeFocused();
  await expect.poll(()=>page.evaluate(()=>location.href)).toBe(originEntry);
  await page.goBack();
  await expect(result).toBeFocused();
  await expect(search).toHaveValue('812253');
  expect(requests).toHaveLength(count);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('shared target is generic, and neither unrelated scopes nor a same-device other licence inherit the bridge',async({page})=>{
  await page.goto('/'+referenceHref);
  const reference=page.getByRole('region',{name:refTitle,exact:true});
  await expect(reference).toBeVisible();
  await expect(page.getByRole('link',{name:backName})).toHaveCount(0);
  await page.goto('/#/evidence?country=CA&record='+first);
  await expect(page.getByRole('region',{name:details})).toBeVisible();
  await expect(page.getByRole('link',{name:openingName})).toHaveCount(0);
  await page.goto('/#/products?country=CA&record=product-ca-mdall-69138-999999');
  await expect(page.getByRole('link',{name:openingName})).toHaveCount(0);
  await page.goto('/#/products?country=US');
  await expect(page.getByRole('link',{name:openingName})).toHaveCount(0);
  await page.goto('/#/products?country=CA&record='+second);
  const opener=page.getByRole('link',{name:openingName});
  await opener.press('Enter');
  const link=reference.getByRole('link',{name:backName});
  expect(await resolved(link)).toBe(clean(new URL(page.url()).origin,'/','#/products?country=CA&record='+second));
  await page.goBack();await expect(opener).toBeFocused();
  await expect(page.getByRole('region',{name:details})).not.toContainText('2017-03-29');
  await page.goto('/#/regulation?country=CA&q=unreviewed');
  await expect(reference).toHaveCount(0);
  await expect(page.getByRole('link',{name:backName})).toHaveCount(0);
});

test('modifier new tabs share clean absolute targets and send no Referer',async({page,context})=>{
  const sourceUrl=clean(subpathOrigin,mount+outerSentinel,'#/products?q=DIAGNOSTICA+STAGO&country=CA&record='+first);
  await page.goto(sourceUrl);
  const opener=page.getByRole('link',{name:openingName});
  await expect(opener).toHaveAttribute('rel','noreferrer');
  // Positive control: this same-origin HTTP collector observes a source outer
  // query when a test-only link explicitly overrides the new document-wide
  // no-referrer policy. The real audited links must still send no Referer.
  const controlLabel='Test collector positive control';
  await page.evaluate(({href,label})=>{
    const control=document.createElement('a');
    control.href=href;control.referrerPolicy="strict-origin-when-cross-origin";control.textContent=label;document.body.append(control);
  },{href:clean(subpathOrigin,mount+'?control=default-policy',referenceHref),label:controlLabel});
  const control=page.getByRole('link',{name:controlLabel});
  const [controlTab]=await Promise.all([context.waitForEvent('page'),control.click({modifiers:['Control']})]);
  await control.evaluate(node=>node.remove());
  await expect(controlTab.getByRole('region',{name:refTitle,exact:true})).toBeVisible();
  expect(documentRequests.at(-1)).toEqual({path:mount+'?control=default-policy',referer:subpathOrigin+mount+outerSentinel});
  await controlTab.close();

  const beforeReference=documentRequests.length;
  const [referenceTab]=await Promise.all([context.waitForEvent('page'),opener.click({modifiers:['Control']})]);
  const reference=referenceTab.getByRole('region',{name:refTitle,exact:true});
  await expect(reference).toBeVisible();
  expect(referenceTab.url()).toBe(clean(subpathOrigin,mount,referenceHref));
  expect(documentRequests.slice(beforeReference)).toEqual([{path:mount,referer:undefined}]);
  await expect(referenceTab.getByRole('link',{name:backName})).toHaveCount(0);
  expect(page.url()).toBe(sourceUrl);
  await expect.poll(()=>page.evaluate(k=>history.state?.[k],stateKey)).toBeUndefined();
  await referenceTab.close();

  await opener.press('Enter');
  const back=page.getByRole('link',{name:backName});
  await expect(back).toHaveAttribute('rel','noreferrer');
  const beforeProduct=documentRequests.length;
  const [productTab]=await Promise.all([context.waitForEvent('page'),back.click({modifiers:['Control']})]);
  await expect(productTab.getByRole('region',{name:details})).toContainText('2017-03-29');
  expect(productTab.url()).toBe(clean(subpathOrigin,mount,'#/products?country=CA&record='+first));
  expect(documentRequests.slice(beforeProduct)).toEqual([{path:mount,referer:undefined}]);
  expect(page.url()).toBe(clean(subpathOrigin,mount,referenceHref));
});
