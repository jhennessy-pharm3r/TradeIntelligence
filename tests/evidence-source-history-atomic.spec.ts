import {expect,test} from '@playwright/test';

// Exercise the public route and its real source rows. The opener must be ready
// before the browser can hand control back to the user, not on a later task.
for(const width of [320,1440])test(`Evidence source detail binds its opener before an immediate Back at ${width}px`,async({page,context})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/evidence?at-view=sources&at-evidence-sources-size=10&at-evidence-sources-page=2');
  const region=page.getByRole('region',{name:'Published source records',exact:true});
  await expect(region).toContainText('Page 2 of 5');
  await context.setOffline(true);
  const opener=region.locator('a[data-finding-opener^="analytics:source:"]').first();
  const expected=await opener.getAttribute('data-finding-opener');
  expect(expected).toMatch(/^analytics:source:/);
  const start=page.url();
  const witness=await opener.evaluate(anchor=>{
    const a=anchor as HTMLAnchorElement;
    const start=location.href, destination=a.href, before=history.length;
    a.focus();
    a.click();
    const entry=history.state?.tradeIntelligenceFindingHistory;
    return {from:start,expected:destination,actual:location.href,opener:entry?.opener?.key,added:history.length-before};
  });
  expect(witness).toEqual({from:start,expected:witness.expected,actual:witness.expected,opener:expected,added:1});
  await page.goBack();
  await expect(page).toHaveURL(start);
  await expect(opener).toBeFocused();
  await expect(region).toContainText('Page 2 of 5');
  await page.goForward();
  await expect(page).toHaveURL(witness.expected);
  await expect(page.getByRole('article').filter({has:page.getByRole('link',{name:'Close detail',exact:true})})).toBeFocused();
  await page.goBack();
  await expect(opener).toBeFocused();
});
