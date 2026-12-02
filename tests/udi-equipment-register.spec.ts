import{expect,test}from'@playwright/test';
import{readdirSync,readFileSync}from'node:fs';

const di='03607450582307',key='9f0d0195-cd64-41d6-b391-425a3da26565',labeler='Filter by labeler as filed';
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
    await expect(panel.getByRole('status')).toHaveText('18 selected label records in view');
    await expect(list.getByRole('listitem')).toHaveCount(18);
    await panel.getByText('Read the checked scope and gaps',{exact:true}).press('Enter');
    await expect(panel).toContainText('1 has unresolved scope, 21 are outside');
    await expect(panel).toContainText('122 were not assessed for publication');
    await panel.getByLabel(labeler).selectOption('TCOAG IRELAND LIMITED');
    await expect(panel.getByRole('status')).toHaveText('4 selected label records in view');
    await expect(list.getByText(/ST art/)).toHaveCount(0);
    await panel.getByLabel(labeler).selectOption('');
    await context.setOffline(true);
    await query.fill(key); await query.press('Enter');
    await expect(page).toHaveURL(new RegExp('q='+key+'&country=US$'));
    const row=panel.getByRole('article',{name:'ST art®',exact:true});
    await expect(row).toBeVisible();
    for(const v of [di,key,'58230','2016-09-15','2018-07-06','GKP','DIAGNOSTICA STAGO','Explicitly null in the original record']){
      await expect(row.getByText(v,{exact:true})).toBeVisible();
    }
    const audit=row.getByText('Audit the original record',{exact:true});
    await audit.press('Space');
    await expect(row).toContainText('same 2,705 bytes');
    await expect(row).toContainText('cee216a5da23d568982ee650718303318bf4971d98a08465c52e2a126e380b3d');
    await expect(row.getByRole('link',{name:/Open original by public record key/})).toHaveAttribute('href',new RegExp('record_key='+key+'$'));
    await expect(row.getByRole('link',{name:/Open this existing published DI finding/})).toHaveCount(0);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await info.attach('exact ST art record '+width,{body:await row.screenshot(),contentType:'image/png'});
    await query.fill('03607450589788'); await query.press('Enter');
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
  for(const marker of ['excluded_filed_as_kit','843299860ffeb085cc008f49c1574a1d97acd2b81b65bf72a36bd0226c958163',
    '791154e7-f8f0-4a55-b811-bdbdeb55dc75','deviceHCTP','primary record id for unreviewed'])
    expect(js).not.toContain(marker);
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});
