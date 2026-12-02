import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(`${width}px historical registration source context is readable and optional audit stays offline`,async({page,context})=>{
    const outbound:string[]=[];
    await context.route('**/*',r=>{
      const u=new URL(r.request().url());
      if(u.hostname==='127.0.0.1')return r.continue();
      outbound.push(u.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/regulation?q=807.39&country=US');
    const ref=page.getByRole('region',{name:'Registration is not FDA approval',exact:true});
    await expect(ref).toContainText('does not itself indicate approval');
    await expect(ref).toContainText('April 1, 2025 and November 27, 2026');
    await expect(ref).toContainText('do not establish a continuous effective period or current law');
    await expect(ref).toContainText('does not assess any company');
    const role=page.getByRole('region',{name:'FDA device role screening'});
    await expect(role.getByText('Open scenario screen')).toBeVisible();
    await expect(role.locator('details')).not.toHaveAttribute('open','');
    await context.setOffline(true);
    const audit=ref.getByText('Audit the archived U.S. source',{exact:true});
    await audit.focus();
    await page.keyboard.press('Space');
    await expect(audit).toBeFocused();
    await expect(ref.getByRole('link')).toHaveCount(4);
    await expect(ref.getByRole('link',{name:'Open GovInfo official annual PDF 2025-04-01 (new tab)'})).toHaveAttribute('href',/sec807-39\.pdf#page=1$/);
    await expect(ref.getByRole('link',{name:'Open eCFR editorial snapshot 2026-11-27 (new tab)'})).toHaveAttribute('href',/2026-11-27\/title-21\.xml\?section=807\.39$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const search=page.getByRole('search').getByLabel('Search published evidence');
    await search.fill('2245451');
    await search.press('Enter');
    await expect(ref).toHaveCount(0);
    await page.goBack();
    await expect(ref).toBeVisible();
    await expect(search).toHaveValue('807.39');
    expect(outbound).toEqual([]);
  });
}
