import {readFileSync,readdirSync} from 'node:fs';
import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
  test(`Canadian two-grain administrative reference opens, audits and returns offline at ${width}px`,async({page,context,baseURL})=>{
    const outward:string[]=[],errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).origin===new URL(baseURL!).origin)return r.continue();
      outward.push(r.request().url());return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/regulation');
    const reference=page.getByRole('region',{name:'Canadian device and establishment licence records',exact:true});
    const opener=reference.getByRole('link',{name:'Read the Canadian licence record reference',exact:true});
    const heading=reference.getByRole('heading',{name:'Canadian device and establishment licence records',exact:true});
    const search=page.getByRole('search').getByRole('textbox',{name:'Search published evidence',exact:true});
    const summary=reference.getByText('Canadian source evidence and reuse',{exact:true});
    await expect(opener).toHaveAttribute('href','#/regulation?country=CA');
    await expect(summary).toHaveCount(0);
    await context.setOffline(true);
    await opener.press('Enter');
    await expect(page).toHaveURL('#/regulation?country=CA');
    await expect(heading).toBeFocused();
    await expect(reference.getByText('Medical device licence listing (MDALL)',{exact:true})).toBeVisible();
    await expect(reference.getByText('Medical device establishment licence listing (MDEL)',{exact:true})).toBeVisible();
    await expect(reference).toContainText('An archived entry is historical evidence, not a current-status check.');
    await expect(reference).toContainText('A list of specific devices or product approval');
    await expect(reference).toContainText('not effective dates or licence-validity intervals');
    await expect(reference).toContainText('outside canonical findings, source counts and exports');
    for(const d of ['2026-11-12','2026-10-01','2026-11-26','2009-02-05','2021-03-30']){
      await expect(reference.locator('time[datetime="'+d+'"]')).toHaveText(d);
    }
    const originalCapture=reference.getByRole('paragraph').filter({hasText:'The MDALL overview displays page date'});
    await expect(originalCapture).toHaveCount(1);
    await expect(originalCapture.locator('time[datetime="2026-12-02"]')).toHaveText('2026-12-02');
    const chronology=reference.getByRole('region',{name:'Why the Gazette and bulletin dates differ',exact:true});
    const chronologyCapture=chronology.getByRole('paragraph').filter({hasText:'Source snapshot:'});
    await expect(chronologyCapture).toHaveCount(1);
    await expect(chronologyCapture.locator('time[datetime="2026-12-02"]')).toHaveText('2 Dec 2026');
    await summary.press('Space');
    await expect(summary).toBeFocused();
    await expect(reference.getByRole('link',{name:/section 26 \(new tab\)/})).toHaveAttribute('href',/#s-26$/);
    await expect(reference.getByRole('link',{name:/subsection 44\(1\)/})).toHaveAttribute('href',/#s-44$/);
    await expect(reference.getByRole('link',{name:'Federal law reproduction terms (new tab)'})).toHaveAttribute('href',/SI-97-5/);
    await expect(reference.getByRole('link',{name:'Canada.ca content terms (new tab)'})).toHaveAttribute('href',/transparency\/terms/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(summary).toHaveCount(0);
    await page.goForward();
    await expect(heading).toBeFocused();
    await search.fill('Stago');await search.press('Enter');
    await expect(reference).toHaveCount(0);
    await page.goBack();
    await expect(reference).toBeVisible();
    for(const h of ['#/regulation?country=US','#/regulation?country=CA&record=ca-device',
                    '#/products?country=CA','#/evidence?country=CA']){
      await page.evaluate(hash=>location.hash=hash,h);
      await expect(page).toHaveURL(h);
      await expect(reference).toHaveCount(0);
    }
    await page.evaluate(()=>location.hash='#/evidence');
    await expect(page.getByRole('button',{name:'Download JSON',exact:true})).toBeEnabled();
    const [dl]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download JSON',exact:true}).press('Enter')]);
    expect(JSON.parse(readFileSync((await dl.path())!,'utf8')).row_count).toBe(122);
    expect(outward).toEqual([]);expect(errors).toEqual([]);
  });
}
test('only scoped public source context is bundled; canonical bytes and no raw archive / offline harness',()=>{
  const filenames=readdirSync('dist',{recursive:true}).map(String);
  const body=filenames.filter(p=>p.endsWith('.js')).map(p=>readFileSync('dist/'+p,'utf8')).join('');
  expect(body).toContain('Canadian device and establishment licence records');
  expect(body).toContain('9deccfe768b63e934f81c8762dc1700099d1fef3eed898d525030e539e8708b1');
  for(const value of ['hypothetical-ordinary-equipment','explicit-source-observation-day','No person shall import or sell a medical device unless',
    'f2053908447655ee61b631431cbfa0c5ddd0c82ef4ca13575003f996af157add','wrong capture allowlist']){
    expect(body).not.toContain(value);
  }
  expect(readFileSync('dist/data/release.json')).toEqual(readFileSync('public/data/release.json'));
});
