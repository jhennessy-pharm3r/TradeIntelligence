import {test,expect} from '@playwright/test';

const pages=[
  {path:'overview',title:'Executive brief',nav:'Executive brief'},
  {path:'organization',title:'Organization',nav:'Organization'},
  {path:'products',title:'Products & materials',nav:'Products & materials'},
  {path:'trade',title:'Global trade',nav:'Global trade'},
  {path:'partners',title:'Trading partners',nav:'Trading partners'},
  {path:'regulation',title:'Regulatory exposure',nav:'Regulatory exposure'},
  {path:'evidence',title:'Evidence library',nav:'Evidence library'},
  {path:'market',title:'Import exposure intelligence',nav:'Global market intelligence'},
  {path:'tariffs',title:'Tariff reference intelligence',nav:'Tariff reference'},
  {path:'tariff-reference',title:'Historical USITC reference',nav:'Historical schedules'},
  {path:'material-assessment',title:'Material exposure assessment',nav:'Products & materials',sub:true},
  {path:'regulatory-sources',title:'Regulatory source coverage',nav:'Regulatory exposure',sub:true},
  {path:'organization?at-atlas-view=workspace',title:'Geographic workspace',nav:'Organization',sub:true},
] as const;

for(const width of [320,390,768,1440,1920])test('shared application shell and all workspace routes at '+width+'px',async({page},info)=>{
  test.setTimeout(120000);
  await page.setViewportSize({width,height:900});
  let headingFont:string|undefined, mainPadding:string|undefined;
  for(const item of pages){
    await page.goto('/#/'+item.path);
    const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
    const main=page.locator('main#content');
    const heading=main.locator('.app-page-heading h1');
    const picker=page.locator('.app-shell .rail').getByRole('combobox',{name:'Go to section',exact:true,includeHidden:true});
    await expect(nav.getByRole('link')).toHaveCount(10);
    await expect(nav.locator('.app-nav-group')).toHaveText(['Company intelligence','Global intelligence','Research & assessment']);
    await expect(heading).toHaveText(item.title);
    await expect(main.getByRole('heading',{level:1})).toHaveCount(1);
    await expect(nav.getByRole('link',{name:item.nav,exact:true})).toHaveAttribute('aria-current','sub' in item&&item.sub?'location':'page');
    await expect(nav.locator('a[aria-current]')).toHaveCount(1);
    if(item.path==='material-assessment'||item.path==='regulatory-sources')await expect(page.locator('.app-location')).toContainText('Public research');
    await expect(page.locator('.app-shell .rail')).toHaveCSS('background-color','rgb(36, 67, 73)');
    const font=await heading.evaluate(e=>getComputedStyle(e).fontSize);
    const padding=await main.evaluate(e=>getComputedStyle(e).paddingInlineStart);
    if(headingFont===undefined){headingFont=font;mainPadding=padding;}
    expect(font).toBe(headingFont);expect(padding).toBe(mainPadding);
    if(width<=900){
      await expect(picker).toBeVisible();await expect(picker.locator('option:checked')).toHaveText(item.nav);
      await expect.poll(()=>nav.evaluate(node=>{const a=node.querySelector('a[aria-current]')!;const n=node.getBoundingClientRect(),b=a.getBoundingClientRect();return b.left>=n.left-1&&b.right<=n.right+1;})).toBe(true);
    }
    else await expect(picker).toBeHidden();
    // Wait for the actual workspace data, not just its heading, when applicable.
    if(item.path==='market')await expect(page.locator('.market-kpis')).toContainText('291,602');
    else if(item.path==='tariffs')await expect(page.getByRole('region',{name:'Tariff catalogue metrics'})).toContainText('149');
    else if(item.path==='tariff-reference')await expect(page.getByLabel('Historical edition')).toBeVisible();
    else if(!('sub' in item)||item.path.includes('at-atlas-view'))await expect(page.getByRole('search')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:info.outputPath('shell-'+width+'-'+item.path.split('?')[0]+('sub' in item&&item.path.includes('?')?'-atlas':'')+'.png')});
  }
});

test('primary navigation preserves company scope and isolates market and tariff routes',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/trade?q=Tcoag&country=US');
  const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  await expect(nav.getByRole('link',{name:'Organization',exact:true})).toHaveAttribute('href',/#\/organization\?q=Tcoag&country=US$/);
  const picker=page.locator('.app-shell .rail').getByRole('combobox',{name:'Go to section',exact:true,includeHidden:true});
  await picker.selectOption('market');
  await expect(page).toHaveURL(/#\/market$/);
  await expect(nav.getByRole('link',{name:'Global market intelligence',exact:true})).toHaveAttribute('aria-current','page');
  await picker.selectOption('tariff-reference');
  await expect(page.getByRole('heading',{name:'Historical USITC reference',level:1})).toBeFocused();
  await expect(picker).toHaveValue('tariff-reference');
  await nav.getByRole('link',{name:'Products & materials',exact:true}).click();
  await expect(page).toHaveURL(/#\/products$/);
  await page.goBack();
  await expect(picker).toHaveValue('tariff-reference');
});
