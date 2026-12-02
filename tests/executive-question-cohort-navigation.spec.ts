import {expect,test} from '@playwright/test';

for(const width of [1440,320]){
  test(width+'px executive answers navigate their exact evidence scope',async({page,context})=>{
    await page.setViewportSize({width,height:900});
    const outbound:string[]=[];
    await context.route('**/*',route=>{
      if(new URL(route.request().url()).origin==='http://127.0.0.1:4173')return route.continue();
      outbound.push(route.request().url());
      return route.abort();
    });
    await page.goto('/#/overview?q=3001573851&country=US');
    const answers=page.getByRole('region',{name:'Executive questions'});
    const organization=answers.getByRole('link').filter({hasText:'Who is in the group'});
    const trade=answers.getByRole('link').filter({hasText:'Where is trade publicly observable'});
    const partners=answers.getByRole('link').filter({hasText:'Which external partners'});
    const regulation=answers.getByRole('link').filter({hasText:'Which obligations'});
    await expect(organization).toContainText('1 filed FDA establishment ID');
    await expect(organization).toContainText('does not establish a currently operating site');
    await expect(trade).toContainText('does not show an absence');
    await expect(partners).toContainText('Not assessed');
    await expect(regulation).toContainText('hypothetical');
    await context.setOffline(true);
    await organization.press('Enter');
    await expect(page).toHaveURL(/#\/organization\?q=3001573851&country=US$/);
    const facilities=page.getByRole('region',{name:'FDA facility address records'});
    await facilities.getByRole('link',{name:/3001573851/}).press('Enter');
    const article=facilities.getByRole('article');
    await expect(article).toContainText('FDA ESTABLISHMENT ID · 3001573851');
    await expect(article).toContainText('Registration.txt');
    await page.goBack();
    await page.goBack();
    await expect(organization).toBeVisible();
    await expect(page.getByLabel('Search published evidence')).toHaveValue('3001573851');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(outbound).toEqual([]);
  });
}
