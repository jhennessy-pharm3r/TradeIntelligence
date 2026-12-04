import {test,expect} from '@playwright/test';

const pages=[
  {path:'overview',title:'Executive brief',nav:'Executive brief'},
  {path:'organization',title:'Organization',nav:'Organization'},
  {path:'products',title:'Products & materials',nav:'Products & materials'},
  {path:'trade',title:'Global trade',nav:'Global trade'},
  {path:'partners',title:'Trading partners',nav:'Trading partners'},
  {path:'regulation',title:'Regulatory exposure',nav:'Regulatory exposure'},
  {path:'evidence',title:'Evidence library',nav:'Evidence library'},
  {path:'market',title:'Import exposure intelligence',nav:'Global market intelligence',view:'Overview'},
  {path:'market?view=companies',title:'Reported manufacturers',nav:'Global market intelligence',view:'Manufacturers'},
  {path:'market?view=products',title:'FDA product codes',nav:'Global market intelligence',view:'FDA product codes'},
  {path:'market?view=records',title:'FDA line explorer',nav:'Global market intelligence',view:'Line explorer'},
  {path:'market?view=atlas',title:'Market geographic atlas',nav:'Global market intelligence',view:'Geographic atlas'},
  {path:'market?view=registry',title:'NDC product directory',nav:'Global market intelligence',view:'NDC directory'},
  {path:'market?view=sources',title:'Market source coverage',nav:'Global market intelligence',view:'Source coverage'},
  {path:'tariffs',title:'Tariff reference intelligence',nav:'Tariff reference'},
  {path:'tariff-reference',title:'Historical USITC reference',nav:'Historical schedules'},
  {path:'material-assessment',title:'Material exposure assessment',nav:'Material assessment'},
  {path:'regulatory-sources',title:'Regulatory source coverage',nav:'Regulatory sources'},
  {path:'organization?at-atlas-view=workspace',title:'Geographic workspace',nav:'Organization',sub:true},
] as const;

function pickerWidths(select:HTMLSelectElement){
  const copy=select.cloneNode(true) as HTMLSelectElement;
  copy.value=select.value;
  Object.assign(copy.style,{position:'fixed',visibility:'hidden',inlineSize:'max-content',minWidth:'0',maxWidth:'none'});
  // Measure the browser's native intrinsic control, including arrow and padding.
  // The widest option must fit, not just the shorter label selected today.
  select.after(copy);
  try{return {visible:select.getBoundingClientRect().width,intrinsic:copy.getBoundingClientRect().width};}
  finally{copy.remove();}
}

for(const width of [320,390,768,1440,1920])test('shared application shell and all workspace routes at '+width+'px',async({page},info)=>{
  test.setTimeout(180000);
  await page.setViewportSize({width,height:900});
  let headingFont:string|undefined, mainPadding:string|undefined;
  for(const item of pages){
    await page.goto('/#/'+item.path);
    const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
    const main=page.locator('main#content');
    const heading=main.locator('.app-page-heading h1');
    const picker=page.locator('.app-shell .rail').getByRole('combobox',{name:'Go to section',exact:true,includeHidden:true});
    await expect(nav.getByRole('link')).toHaveCount(12);
    await expect(page.locator('.app-location strong')).toHaveText(item.title);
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
      const {visible,intrinsic}=await picker.evaluate(pickerWidths);
      expect(visible+1,`native picker width for ${item.nav} at ${width}px`).toBeGreaterThanOrEqual(intrinsic);
      await expect.poll(()=>nav.evaluate(node=>{const a=node.querySelector('a[aria-current]')!;const n=node.getBoundingClientRect(),b=a.getBoundingClientRect();return b.left>=n.left-1&&b.right<=n.right+1;})).toBe(true);
    }
    else await expect(picker).toBeHidden();
    // Wait for the actual workspace data, not just its heading, when applicable.
    if('view' in item){
      const local=page.getByRole('navigation',{name:'Market workspaces',exact:true});
      await expect(local.getByRole('link')).toHaveCount(7);
      await expect(local.getByRole('link',{name:item.view,exact:true})).toHaveAttribute('aria-current','page');
      if(width<=900)await expect.poll(()=>local.evaluate(node=>{const a=node.querySelector('a[aria-current]')!;const n=node.getBoundingClientRect(),b=a.getBoundingClientRect();return b.left>=n.left-1&&b.right<=n.right+1;})).toBe(true);
      if(item.path.includes('view=registry'))await expect(page.getByRole('region',{name:'Registry metrics'})).toContainText('30,433');
      else await expect(page.locator('.market-kpis')).toContainText('291,602');
    }else if(item.path==='tariffs'||item.path==='tariff-reference'){
      const local=page.getByRole('navigation',{name:'Tariff workspaces',exact:true});
      await expect(local.getByRole('link')).toHaveCount(2);
      await expect(local.getByRole('link',{name:item.path==='tariffs'?'Pharmaceutical catalogue':'Historical USITC schedules'})).toHaveAttribute('aria-current','page');
      if(item.path==='tariffs')await expect(page.getByRole('region',{name:'Tariff catalogue metrics'})).toContainText('149');
      else await expect(page.getByLabel('Historical edition')).toBeVisible();
    }else if(item.path==='regulatory-sources')await expect(page.getByRole('region',{name:'Regulatory source coverage',exact:true}).getByRole('status')).toContainText('38 of 38');
    else if(item.path!=='material-assessment')await expect(page.getByRole('search')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:info.outputPath('shell-'+width+'-'+item.path.replace('?view=','-').replace('?at-atlas-view=workspace','-atlas')+'.png')});
  }
});

test('320px native picker reserves enough width for larger system text',async({page},info)=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/market');
  const rail=page.locator('.app-shell .rail');
  const picker=rail.getByRole('combobox',{name:'Go to section',exact:true});
  await expect(picker.locator('option:checked')).toHaveText('Global market intelligence');
  // Model wider native font metrics without replacing the browser's arrow,
  // padding, intrinsic sizing or keyboard behavior with a custom control.
  await page.addStyleTag({content:'.frame.app-shell .rail .section-picker{font-size:11px}.frame.app-shell .rail .section-picker select{font-size:14px}'});
  const {visible,intrinsic}=await picker.evaluate(pickerWidths);
  expect(intrinsic).toBeGreaterThanOrEqual(228);
  expect(visible+1,'native picker width with larger system text').toBeGreaterThanOrEqual(intrinsic);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await rail.screenshot({path:info.outputPath('picker-320-larger-system-text.png')});
});

test('narrow native picker supports arrow keys and keeps the current rail link revealed through Back',async({page})=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/products');
  const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  const picker=page.getByRole('combobox',{name:'Go to section',exact:true});
  await picker.focus();
  await expect(picker).toBeFocused();
  await picker.press('ArrowDown');
  await expect(page).toHaveURL('/#/trade');
  await expect(picker).toHaveValue('trade');
  await expect(nav.getByRole('link',{name:'Global trade',exact:true})).toHaveAttribute('aria-current','page');
  await page.goBack();
  await expect(page).toHaveURL('/#/products');
  await expect(picker).toHaveValue('products');
  await expect.poll(()=>nav.evaluate(node=>{
    const current=node.querySelector('a[aria-current]')!;
    const rail=node.getBoundingClientRect(),link=current.getBoundingClientRect();
    return link.left>=rail.left-1&&link.right<=rail.right+1;
  })).toBe(true);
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

for(const width of [320,390,1440])test('direct public research navigation preserves clean URLs and native history at '+width,async({page,context})=>{
  await page.setViewportSize({width,height:900});
  const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
  await page.goto('/?local=outer-sentinel#/organization?q=working-sentinel');
  await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue('working-sentinel');
  const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  const link=nav.getByRole('link',{name:'Material assessment',exact:true});
  const picker=page.locator('.app-shell .rail').getByRole('combobox',{name:'Go to section',exact:true,includeHidden:true});
  const destination=await link.evaluate((a:HTMLAnchorElement)=>a.href);
  expect(destination).toMatch(/\/#\/material-assessment$/);
  expect(destination).not.toContain('sentinel');
  const original=page.url(),baseline=[...requests];
  await context.setOffline(true);
  if(width<=900){await picker.focus();await picker.selectOption('material-assessment');}else await link.press('Enter');
  await expect(page).toHaveURL(destination);
  await expect(page.getByRole('heading',{name:'Material exposure assessment',level:1})).toBeFocused();
  await expect(link).toHaveAttribute('aria-current','page');
  expect(JSON.stringify(await page.evaluate(()=>history.state))).not.toContain('sentinel');
  await page.goBack();await expect(page).toHaveURL(original);
  await expect(width<=900?picker:link).toBeFocused();
  await page.goForward();await expect(page).toHaveURL(destination);
  await expect(page.getByRole('heading',{name:'Material exposure assessment',level:1})).toBeFocused();
  await nav.getByRole('link',{name:'Regulatory sources',exact:true}).press('Enter');
  await expect(page.getByRole('heading',{name:'Regulatory source coverage',level:1})).toBeFocused();
  await expect(nav.getByRole('link',{name:'Regulatory sources',exact:true})).toHaveAttribute('aria-current','page');
  expect(requests).toEqual(baseline);
});

test('market registry keeps all sibling tabs and independent market filter context',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/market?view=registry&origin=IN&fei=3009530424');
  const nav=page.getByRole('navigation',{name:'Market workspaces',exact:true});
  await expect(nav.getByRole('link')).toHaveCount(7);
  await expect(page.getByRole('heading',{level:1,name:'NDC product directory'})).toBeVisible();
  await expect(page.getByText('Name-only candidate FEI 3009530424',{exact:true})).toBeVisible();
  await nav.getByRole('link',{name:'Line explorer',exact:true}).click();
  await expect(page).toHaveURL(/origin=IN&fei=3009530424&view=records$/);
  await expect(page.getByRole('heading',{level:1,name:'FDA line explorer'})).toBeVisible();
  await page.goBack();
  await expect(nav.getByRole('link',{name:'NDC directory',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.getByText('Name-only candidate FEI 3009530424',{exact:true})).toBeVisible();
});

test('dated and historical tariff references share local navigation without implying applicability',async({page})=>{
  await page.goto('/#/tariffs?code=2918.99.3000');
  const nav=page.getByRole('navigation',{name:'Tariff workspaces',exact:true});
  await expect(nav.getByRole('link',{name:'Pharmaceutical catalogue'})).toHaveAttribute('aria-current','page');
  await nav.getByRole('link',{name:'Historical USITC schedules'}).click();
  await expect(page).toHaveURL(/#\/tariff-reference$/);
  await expect(page.getByLabel('Historical edition')).toBeVisible();
  await expect(nav.getByRole('link',{name:'Historical USITC schedules'})).toHaveAttribute('aria-current','page');
  await page.goBack();
  await expect(page).toHaveURL(/#\/tariffs\?code=2918.99.3000$/);
  await expect(page.getByRole('heading',{name:'2918.99.3000 · Drugs'})).toBeVisible();
});
