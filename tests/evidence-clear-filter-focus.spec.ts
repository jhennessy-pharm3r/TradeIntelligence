import {expect,test} from '@playwright/test';

const views=[
  {page:'organization',tableState:'at-published-evidence-search=Tcoag'},
  {page:'evidence',tableState:'at-view=sources&at-evidence-sources-search=Tcoag'},
] as const;

for(const width of [320,1440])for(const {page:view,tableState} of views){
  test(`${view} keyboard filter reset keeps focus in the search form at ${width}px`,async({page,context})=>{
    const external:string[]=[], errors:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',r=>{
      const url=new URL(r.request().url());
      if(url.hostname==='127.0.0.1')return r.continue();
      external.push(url.href);return r.abort();
    });
    await page.setViewportSize({width,height:900});
    await page.goto('/#/'+view+'?q=Tcoag&country=DE&'+tableState);
    const input=page.getByLabel('Search published evidence',{exact:true});
    const form=page.getByRole('search').filter({has:input});
    const clear=form.getByRole('link',{name:'Clear filters',exact:true});
    const searchButton=form.getByRole('button',{name:'Search',exact:true});
    const jurisdiction=form.getByRole('combobox',{name:'Evidence jurisdiction',exact:true});
    const baseline=page.url();
    const historyLength=()=>page.evaluate(()=>window.history.length);
    const beforeReset=await historyLength();
    await expect(input).toHaveValue('Tcoag');
    await expect(jurisdiction).toHaveValue('DE');
    await context.setOffline(true);
    await clear.press('Enter');
    await expect(clear).toHaveCount(0);
    await expect(input).toHaveValue('');
    await expect(jurisdiction).toHaveValue('');
    await expect(input).toBeFocused();
    const cleared=page.url();
    expect(new URL(cleared).hash).toBe('#/'+view+'?'+tableState);
    expect(await historyLength()).toBe(beforeReset+1);
    await input.press('Escape');
    await expect(input).toBeFocused();
    await expect(page).toHaveURL(cleared);
    expect(await historyLength()).toBe(beforeReset+1);
    await page.keyboard.press('Tab');
    await expect(searchButton).toBeFocused();

    await page.goBack();
    await expect(page).toHaveURL(baseline);
    await expect(input).toHaveValue('Tcoag');
    await expect(jurisdiction).toHaveValue('DE');
    await page.goForward();
    await expect(page).toHaveURL(cleared);
    await expect(input).toHaveValue('');

    await page.goBack();
    await expect(clear).toBeVisible();
    await clear.click();
    await expect(page).toHaveURL(cleared);
    await expect(input).not.toBeFocused();

    // A programmatic activation uses the same zero click count as keyboard/AT.
    await page.goBack();
    await expect(clear).toBeVisible();
    await clear.evaluate((link:HTMLAnchorElement)=>link.click());
    await expect(page).toHaveURL(cleared);
    await expect(input).toBeFocused();
    expect(await historyLength()).toBe(beforeReset+1);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(external).toEqual([]);
    expect(errors).toEqual([]);
  });
}
