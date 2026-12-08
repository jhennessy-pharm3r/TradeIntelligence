import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`published source pagination commits before immediate drill at ${width}px`,async({page,context})=>{
  // Hold the native pagination notification (normally delivered independently
  // of the keyboard event) until after the next user action. Other hash
  // transitions, including native Back, remain active.
  await page.addInitScript(()=>{
    let delayed=false;
    window.addEventListener('hashchange',event=>{
      if(event.isTrusted&&!delayed&&new URLSearchParams(new URL(event.newURL).hash.split('?')[1]).get('at-evidence-sources-page')==='2'&&
         !new URL(event.oldURL).hash.includes('record=')){
        delayed=true;
        event.stopImmediatePropagation();
      }
    },true);
  });
  await page.setViewportSize({width,height:900});
  await page.goto('/#/evidence?at-view=sources&at-evidence-sources-size=10');
  const sources=page.getByRole('region',{name:'Published source records',exact:true});
  await expect(sources).toContainText('Page 1 of 5');
  await context.setOffline(true);
  await sources.getByRole('button',{name:'Next page',exact:true}).press('Enter');
  await expect(sources).toContainText('Page 2 of 5');
  const listUrl=page.url();
  const row=sources.locator('a[data-finding-opener^="analytics:source:"]').first();
  const key=await row.getAttribute('data-finding-opener');
  expect(key).toMatch(/^analytics:source:/);
  await row.press('Enter');
  await expect(page).toHaveURL(/record=/,{timeout:2000});
  await page.goBack();
  await expect(page).toHaveURL(listUrl);
  await expect(sources).toContainText('Page 2 of 5');
  await expect(row).toHaveAttribute('data-finding-opener',key!);
  await expect(row).toBeFocused();
});
