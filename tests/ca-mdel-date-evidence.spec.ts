import {test,expect} from '@playwright/test';
import type {AddressInfo} from 'node:net';
import {createServer,type Server} from 'node:http';
import {readFileSync} from 'node:fs';

const mount='/TradeIntelligence/';
const reference='#/regulation?country=CA';
const title='Why the Gazette and bulletin dates differ';
const parentTitle='Canadian device and establishment licence records';
const openQuestion='Try a hypothetical source-date question';
const openerName='Compare Canadian device and establishment record types';
let origin:string;
let server:Server;

test.beforeAll(async()=>{
  const {assets}=JSON.parse(readFileSync('dist/build-manifest.json','utf8'));
  const media:Record<string,string>={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json'};
  server=createServer((req,res)=>{
    const path=new URL(req.url??'/','http://127.0.0.1').pathname;
    const key=path===mount?'index.html':path.startsWith(mount)?path.slice(mount.length):'';
    if(!Object.hasOwn(assets,key)){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':media[key.split('.').at(-1)!]}).end(readFileSync('dist/'+key));
  });
  await new Promise<void>((resolve,reject)=>server.on('error',reject).listen(0,'127.0.0.1',resolve));
  origin='http://127.0.0.1:'+(server.address() as AddressInfo).port;
});
test.afterAll(async()=>{
  server?.closeAllConnections();
  if(server?.listening)await new Promise<void>((res,rej)=>server.close(err=>err?rej(err):res()));
});

for(const width of [320,1440])test('Canadian evidence-date provenance, offline and private at '+width,async({page,context},info)=>{
  await page.setViewportSize({width,height:900});
  const requests:string[]=[],errors:string[]=[];
  page.on('request',item=>requests.push(item.url()));
  page.on('pageerror',err=>errors.push(err.message));
  const product=origin+mount+'?private=source-history#/products?country=CA&record=product-ca-mdall-69138-812253';
  const generic=origin+mount+reference;
  await page.goto(product);
  const opener=page.getByRole('link',{name:openerName,exact:true});
  await expect(opener).toBeVisible();
  const count=requests.length;
  await context.setOffline(true);
  await opener.press('Enter');
  const leaf=page.getByRole('region',{name:parentTitle,exact:true});
  await expect(leaf.getByRole('heading',{name:parentTitle,exact:true})).toBeFocused();
  await expect(page).toHaveURL(generic);
  const initialState=await page.evaluate(()=>JSON.stringify(history.state));
  const card=leaf.getByRole('region',{name:title,exact:true});
  const timeline=card.getByRole('list',{name:'Four dated sources'});
  await expect(timeline.getByRole('listitem')).toHaveCount(4);
  await expect(timeline).toContainText('Registration starts the 180-day clock.');
  await expect(timeline).toContainText('Superseded',{ignoreCase:true});
  await expect(card.locator('time[datetime="2026-12-01"]')).toHaveText('1 Dec 2026');
  await expect(timeline.getByRole('link',{name:/registration and section 10/i})).toHaveAttribute('rel','noreferrer');
  await expect(timeline.getByRole('link',{name:/registration and section 10/i})).toHaveAttribute('target','_blank');
  await card.screenshot({path:info.outputPath('timeline-'+width+'.png'),animations:'disabled'});
  const summary=card.getByText(openQuestion,{exact:true});
  const kind=card.getByRole('combobox',{name:'Record type'});
  const source=card.getByRole('combobox',{name:'Source witness'});
  const day=card.getByRole('combobox',{name:'Scenario day'});
  await expect(kind).not.toBeVisible();
  await summary.press('Enter');
  await expect(summary).toBeFocused();
  await expect(kind).toBeVisible();
  const btn=card.getByRole('button',{name:'Check date witness'});
  const result=card.getByRole('status');
  await btn.press('Enter');await expect(result).toContainText('Insufficient evidence');
  await kind.selectOption('establishment-record');
  await source.selectOption('gazette-final');
  await day.selectOption('2026-06-16');
  await btn.press('Enter');await expect(result).toContainText('Insufficient evidence');
  await day.selectOption('2026-12-01');
  await expect(result).toBeEmpty();
  await btn.press('Enter');await expect(result).toContainText('Published instrument boundary');
  await expect(result).toContainText('not a finding');
  await card.locator('details').screenshot({path:info.outputPath('question-'+width+'.png'),animations:'disabled'});
  await source.selectOption('hc-earlier');
  await btn.press('Enter');await expect(result).toContainText('Superseded bulletin date');
  await day.selectOption('2026-10-29');
  await btn.press('Enter');await expect(result).toContainText('Earlier bulletin only');
  await source.selectOption('hc-correction');
  await btn.press('Enter');await expect(result).toContainText('Insufficient evidence');
  await day.selectOption('2026-10-30');
  await btn.press('Enter');await expect(result).toContainText('Agency corroboration only');
  await kind.selectOption('device-record');
  await btn.press('Enter');await expect(result).toContainText('Wrong record type');
  await expect(page).toHaveURL(generic);
  expect(await page.evaluate(()=>JSON.stringify(history.state))).toBe(initialState);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goBack();
  await expect(opener).toBeFocused();await expect(page).toHaveURL(product);
  await page.goForward();
  await expect(leaf.getByRole('heading',{name:parentTitle,exact:true})).toBeFocused();
  await expect(page).toHaveURL(generic);
  await expect(kind).not.toBeVisible();
  await summary.press('Enter');await expect(kind).toHaveValue('');
  expect(requests).toHaveLength(count);
  expect(requests.every(u=>u.startsWith(origin+mount))).toBeTruthy();
  expect(errors).toEqual([]);
});

test('date evidence is absent from the entry and unrelated filters/routes',async({page})=>{
  const card=page.getByRole('region',{name:title,exact:true});
  await page.goto(origin+mount+'#/regulation');
  await expect(page.getByRole('link',{name:'Read the Canadian licence record reference'})).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.getByRole('link',{name:'Read the Canadian licence record reference'}).press('Enter');
  await expect(card).toBeVisible();
  await expect(page.getByRole('link',{name:'Back to the Health Canada licence–device evidence'})).toHaveCount(0);
  for(const fragment of ['#/regulation?country=US','#/regulation?country=CA&q=an%20unreviewed%20query','#/evidence?country=CA','#/products?country=CA']){
    await page.evaluate(fragment=>{location.hash=fragment;},fragment);
    await expect(card).toHaveCount(0);
  }
});
