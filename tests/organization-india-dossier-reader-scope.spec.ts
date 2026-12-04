import {expect,test} from '@playwright/test';

const lei='335800EGSHHKVNY7G995';
const bare='in-gleif:lei:'+lei.toLowerCase();
const exact='/#/organization?q='+encodeURIComponent(bare);
const rosterName='Organization and facility discovery roster';
const legal='STAGO INDIA PRIVATE LIMITED';

for(const width of [320,1440])test(`exact India dossier omits the unrelated empty FDA reader at ${width}px`,async({page,context},testInfo)=>{
  const outbound:string[]=[];
  await context.route('**/*',request=>{
    const url=new URL(request.request().url());
    if(url.hostname==='127.0.0.1')return request.continue();
    outbound.push(url.href);return request.abort();
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/organization');
  const roster=page.getByRole('region',{name:rosterName});
  const fda=page.getByRole('region',{name:'FDA facility address records',exact:true});
  await expect(fda).toBeVisible();
  await roster.getByText('Review roster evidence and gaps',{exact:true}).press('Enter');
  await roster.getByRole('link',{name:'STAGO-031',exact:true}).press('Enter');
  const intake=roster.getByRole('link',{name:'Open exact GLEIF dossier '+lei});
  await expect(intake).toHaveAttribute('href',exact.slice(1));
  await context.setOffline(true);
  await intake.press('Enter');
  await expect(page).toHaveURL(exact);
  const detail=roster.getByRole('article',{name:'Reviewed registry dossier'});
  await expect(detail.getByRole('heading',{level:3})).toBeFocused();
  await expect(detail.getByRole('heading',{name:legal})).toBeVisible();
  await expect(fda).toHaveCount(0,{timeout:2000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await testInfo.attach('typed India dossier '+width,{body:await roster.screenshot(),contentType:'image/png'});
  await page.goBack();
  await expect(intake).toBeVisible();
  await expect(fda).toBeVisible();
  await page.goForward();
  await expect(roster.getByRole('heading',{name:legal})).toBeVisible();
  await expect(fda).toHaveCount(0);
  expect(outbound).toEqual([]);
});

test('other searches, explicit FDA scope/record, and a Swiss dossier retain normal FDA behavior',async({page})=>{
  const fda=page.getByRole('region',{name:'FDA facility address records',exact:true});
  const roster=page.getByRole('region',{name:rosterName});
  for(const url of [
    exact+'&country=US',
    exact+'&country=IN',
    '/#/organization?q='+encodeURIComponent(lei),
    '/#/organization?q='+encodeURIComponent(bare.slice(0,-1)),
    '/#/organization?q='+encodeURIComponent('ch-zefix:ehraid:1030571'),
  ]){
    await page.goto(url);
    await expect(fda).toBeVisible();
    await expect(fda.getByText('No FDA facility-address evidence matches these filters.')).toBeVisible();
  }
  await page.goto('/#/organization?q=Lemgo&country=US');
  const opener=fda.getByRole('link',{name:/3003943960/});
  await expect(opener).toBeVisible();
  await opener.press('Enter');
  await expect(fda.getByRole('article')).toBeFocused();
  await expect(fda.getByRole('article')).toContainText('3003943960');
  await page.goBack();
  await expect(opener).toBeFocused();
  await page.goto('/#/organization?country=US&record=fda-facility-2245451');
  await expect(fda.getByRole('article')).toContainText('2245451');
  await expect(roster).toHaveCount(0);
});
