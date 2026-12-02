import{expect,test}from'@playwright/test';
import{readdirSync,readFileSync}from'node:fs';

const di='05391521421081',key='615eaf5a-e567-46db-9cb0-291253395b04',labeler='Filter by labeler as filed';
for(const width of [320,1440]){
  test(`unified AccessGUDID exact identity register at ${width}px keeps its own evidence and scope`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).hostname==='127.0.0.1')return route.continue();
      outbound.push(route.request().url());return route.abort();
    });
    await page.setViewportSize({width,height:850});
    await page.goto('/#/products?country=US');
    const panel=page.getByRole('region',{name:'AccessGUDID equipment and software labels'});
    const query=page.getByRole('search').getByLabel('Search published evidence');
    const list=panel.getByRole('list',{name:'Individual AccessGUDID label records'});
    await expect(panel.getByRole('status')).toHaveText('17 selected label records in view');
    await expect(list.getByRole('listitem')).toHaveCount(17);
    await panel.getByText('Read the checked scope and gaps',{exact:true}).press('Enter');
    await expect(panel).toContainText('No new identity was approved');
    await expect(panel).toContainText('2 leads remain held; 3 were previously excluded; 18 were screened by the operator only');
    await expect(panel).toContainText('NLM is not responsible for and does not endorse this application');
    await expect(panel.getByRole('link',{name:'AccessGUDID Terms of Use (new tab)'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/terms');
    await expect(panel).toContainText('122 were not assessed for publication');
    await panel.getByLabel(labeler).selectOption('TCOAG IRELAND LIMITED');
    await expect(panel.getByRole('status')).toHaveText('4 selected label records in view');
    await expect(list.getByText(/HEMOSONICS/)).toHaveCount(0);
    await panel.getByLabel(labeler).selectOption('');
    await context.setOffline(true);
    await query.fill(key); await query.press('Enter');
    await expect(page).toHaveURL(new RegExp('q='+key+'&country=US$'));
    const row=panel.getByRole('article',{name:'Destiny MAX Analyzer',exact:true});
    await expect(row).toBeVisible();
    for(const v of [di,key,'M01000','2016-09-12','2026-01-07','TCOAG IRELAND LIMITED','Explicitly null in the original record']){
      await expect(row.getByText(v,{exact:true})).toBeVisible();
    }
    const audit=row.getByText('Audit the original record',{exact:true});
    await audit.press('Space');
    await expect(row).toContainText('same 2,545 bytes');
    await expect(row).toContainText('faefc3c0692b4b980046eaf1de376ab4039173de82a04ce53f36f206754b9a0a');
    await expect(row.getByRole('link',{name:/Open original by public record key/})).toHaveAttribute('href',new RegExp('record_key='+key+'$'));
    await expect(row.getByRole('link',{name:/Open this existing published DI finding/})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await info.attach('exact approved Destiny record '+width,{body:await row.screenshot(),contentType:'image/png'});
    await query.fill('00000000000000'); await query.press('Enter');
    await expect(panel.getByRole('status')).toHaveText('0 selected label records in view');
    await expect(panel.getByRole('article')).toHaveCount(0);
    await page.goBack();
    await expect(query).toHaveValue(key);
    await expect(row).toBeVisible();
    await query.fill('03607450000030'); await query.press('Enter');
    const published=panel.getByRole('link',{name:'Open this existing published DI finding'});
    await expect(published).toBeVisible();
    await published.press('Enter');
    await expect(page).toHaveURL(/record=gudid-03607450000030$/);
    await expect(page.getByRole('heading',{name:'AccessGUDID device identity'})).toBeVisible();
    await page.goBack();
    await expect(published).toBeVisible();
    expect(outbound).toEqual([]);
  });
}

test('packaged registry excludes raw and rejected receipts, canonical release bytes are unchanged',()=>{
  const distFiles=readdirSync('dist',{recursive:true}).map(String);
  const js=distFiles.filter(p=>p.endsWith('.js')).map(p=>readFileSync('dist/'+p,'utf8')).join('');
  expect(distFiles.some(p=>/\.(zip|txt)$/.test(p))).toBe(false);
  expect(js).toContain(di);
  for(const marker of ['historical_capture','843299860ffeb085cc008f49c1574a1d97acd2b81b65bf72a36bd0226c958163',
    'held_review_lead','deviceHCTP','primary record id for unreviewed'])
    expect(js).not.toContain(marker);
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});
