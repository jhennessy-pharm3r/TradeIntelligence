import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';

for(const width of [1440,320]){
  test(`Organization acquisition reporting is inspectable by keyboard offline at ${width}px`,async({page,context},info)=>{
    const outbound:string[]=[];
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).origin==='http://127.0.0.1:4173')return route.continue();
      outbound.push(route.request().url());return route.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/organization?q=Thrombinoscope');
    const card=page.getByRole('region',{name:'Thrombinoscope: reported acquisition'});
    const search=page.getByLabel('Search published evidence');
    const audit=card.getByText('Audit the acquisition sources',{exact:true});
    const findings=page.getByRole('region',{name:'Findings you can verify'});
    await expect(card).toHaveCount(1);
    await expect(findings).toContainText('0 records in view');
    await expect(card).toContainText('Diagnostica Stago, Inc. had finalized the acquisition of Thrombinoscope BV');
    await expect(card).toContainText('Stago U.S. publication dateline2011-07-01');
    await expect(card).toContainText('Issuer-attributed press copy dateline2010-09-23');
    await expect(card).toContainText('Stago Group timeline year2009 · Synapse and Thrombinoscope (combined milestone; year only)');
    await expect(card).toContainText('Exact legal closing or effective dateNot established');
    await expect(card).toContainText('not independent corroboration');
    await expect(card).toContainText('not two acquisitions');
    await expect(card).toContainText('does not date this transaction');
    await expect(card).toContainText('do not establish the transaction form, ownership percentage, control or current owner, business activity, a site, an external partner or a trade link');
    await expect(card.locator('code').first()).toBeHidden();

    await context.setOffline(true);
    await audit.focus();
    await audit.press('Enter');
    await expect(audit).toBeFocused();
    const source=JSON.parse(readFileSync('lanes/b-i-thrombinoscope-acquisition/receipt.json','utf8'));
    for(const upstream of source.sources){
      await expect(card.getByText(upstream.sha256,{exact:true})).toBeVisible();
      await expect(card).toContainText(upstream.locator);
    }
    await expect(card.locator('code')).toHaveCount(3);
    await expect(card.getByRole('link',{name:'Open the pinned source receipt (new tab)'})).toHaveAttribute('href',/9942df52c61eea5176b0cfd6765a14563cef2539\/lanes\/b-i-thrombinoscope-acquisition\/receipt\.json$/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await card.screenshot({path:info.outputPath(`thrombinoscope-${width}.png`)});

    await search.fill('Thrombinoscope B.V.');
    await search.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=Thrombinoscope\+B\.V\.$/);
    await expect(card).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/#\/organization\?q=Thrombinoscope$/);
    await expect(search).toHaveValue('Thrombinoscope');
    await expect(card).toBeVisible();

    const country=page.getByLabel('Evidence jurisdiction');
    await country.selectOption('US');
    await expect(page).toHaveURL(/#\/organization\?q=Thrombinoscope&country=US$/);
    await expect(card).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/#\/organization\?q=Thrombinoscope$/);
    await expect(card).toBeVisible();

    for(const [destination,group] of [
      ['Trading partners','More workspaces'],['Evidence & coverage','Main navigation'],
      ['Product 360','Main navigation'],['Global trade','More workspaces'],
    ]){
      if(group==='More workspaces'){
        const menu=page.locator('.app-more');
        if(!await menu.evaluate(details=>(details as HTMLDetailsElement).open))await menu.locator('summary').press('Enter');
      }
      const navigation=page.getByRole('navigation',{name:group,exact:true}).getByRole('link',{name:destination,exact:true});
      await navigation.focus();
      await navigation.press('Enter');
      await expect(page).not.toHaveURL(/#\/organization/);
      await expect(card).toHaveCount(0);
      if(destination==='Evidence & coverage'){
        await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
        await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
      }
      await page.goBack();
      await expect(page).toHaveURL(/#\/organization\?q=Thrombinoscope$/);
      await expect(card).toBeVisible();
    }
    expect(outbound).toEqual([]);
  });
}
