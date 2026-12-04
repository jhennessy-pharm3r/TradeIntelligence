import {test,expect} from '@playwright/test';

const pages=[
  {path:'overview',title:'Stago group intelligence',nav:'Overview',crumb:'Overview'},
  {path:'organization',title:'Organization',nav:'Organization'},
  {path:'organization?org-view=facilities',title:'Facilities & Operations',nav:'Facilities & Operations'},
  {path:'products',title:'Products & materials',nav:'Product 360',crumb:'Product 360'},
  {path:'global-network',title:'Global knowledge graph',nav:'Global network',crumb:'Global network'},
  {path:'trade',title:'Global trade',nav:'Global trade'},
  {path:'partners',title:'Trading partners',nav:'Trading partners'},
  {path:'regulation',title:'Regulatory exposure',nav:'Regulatory exposure'},
  {path:'evidence',title:'Evidence library',nav:'Evidence & coverage',crumb:'Evidence & coverage'},
  {path:'market',title:'Market view retired',nav:'Market view retired',retired:true},
  {path:'market?view=companies',title:'Market view retired',nav:'Market view retired',retired:true},
  {path:'market?view=products',title:'Market view retired',nav:'Market view retired',retired:true},
  {path:'market?view=records',title:'Market view retired',nav:'Market view retired',retired:true},
  {path:'market?view=atlas',title:'Market view retired',nav:'Market view retired',retired:true},
  {path:'market?view=registry',title:'Market view retired',nav:'Market view retired',retired:true},
  {path:'market?view=sources',title:'Market view retired',nav:'Market view retired',retired:true},
  {path:'tariffs',title:'Tariff reference retired',nav:'Tariff reference retired',retired:true},
  {path:'tariff-reference',title:'Tariff reference retired',nav:'Tariff reference retired',retired:true},
  {path:'material-assessment',title:'Material exposure assessment',nav:'Material assessment'},
  {path:'regulatory-sources',title:'Regulatory source coverage',nav:'Regulatory sources'},
  {path:'organization?at-atlas-view=workspace',title:'Global atlas',nav:'Global atlas',crumb:'Global atlas'},
  {path:'organization?org-view=facilities&at-atlas-view=workspace',title:'Global atlas',nav:'Global atlas',crumb:'Global atlas'},
] as const;

const primaryNames=['Overview','Product 360','Global network','Global atlas','Regulatory exposure','Evidence & coverage'];
const moreNames=['Organization','Facilities & Operations','Global trade','Trading partners','Material assessment','Regulatory sources'];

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
  let mainPadding:string|undefined;
  for(const item of pages){
    await page.goto('/#/'+item.path);
    const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
    const main=page.locator('main#content');
    const heading=main.locator('.app-page-heading h1');
    const picker=page.locator('.app-shell .rail').getByRole('combobox',{name:'Go to section',exact:true,includeHidden:true});
    const more=page.locator('.app-more nav');
    // Exactly six workspaces in the main row; specialists stay on the same routes in More.
    await expect(nav.locator('a')).toHaveText(primaryNames);
    await expect(more.locator('a')).toHaveText(moreNames);
    await expect(page.locator('.app-location strong')).toHaveText('crumb' in item?item.crumb:item.title);
    await expect(heading).toHaveText(item.title);
    await expect(main.getByRole('heading',{level:1})).toHaveCount(1);
    if('retired' in item){
      await expect(page.locator('.app-navigation-row a[aria-current]')).toHaveCount(0);
      await expect(nav.getByRole('link',{name:'Global market intelligence',exact:true})).toHaveCount(0);
    }else{
      const current=page.locator('.app-navigation-row a[aria-current]');
      await expect(current).toHaveCount(1);
      await expect(current).toHaveText(item.nav);
      await expect(current).toHaveAttribute('aria-current','page');
    }
    if(item.path==='material-assessment'||item.path==='regulatory-sources')await expect(page.locator('.app-location')).toContainText('Public research');
    await expect(page.locator('.app-brand-strip')).toHaveCSS('background-color','rgb(20, 59, 67)');
    await expect(page.locator('.app-brand-strip')).toContainText('Stago Global Regulatory Intelligence');
    const narrowIntro=width<=520&&(item.path==='overview'||item.path==='regulation');
    const metrics=await heading.evaluate(e=>{
      const width=e.getBoundingClientRect().width;
      const box=e.closest('.app-page-heading')!;
      return {font:parseFloat(getComputedStyle(e).fontSize),width,parentWidth:box.getBoundingClientRect().width,compact:box.classList.contains('app-page-heading--compact')};
    });
    const padding=await main.evaluate(e=>getComputedStyle(e).paddingInlineStart);
    if(mainPadding===undefined)mainPadding=padding;
    // Main investigation pages use compact headings; legacy and public readers
    // retain their existing larger heading without creating a separate frame.
    if(narrowIntro)expect(metrics.font).toBeCloseTo(22.4);
    else if(item.nav==='Global atlas')expect(metrics.font).toBeCloseTo(Math.max(21.6,Math.min(width*.023,32)));
    else expect(metrics.font).toBeCloseTo(Math.max(metrics.compact?27:26,Math.min(width*(metrics.compact ? .0255 : .03),metrics.compact?36:39)));
    expect(metrics.width).toBeLessThanOrEqual(metrics.parentWidth);
    expect(padding).toBe(mainPadding);
    if(width<=900){
      await expect(picker).toBeVisible();await expect(picker.locator('option:checked')).toHaveText(item.nav);
      const {visible,intrinsic}=await picker.evaluate(pickerWidths);
      expect(visible+1,`native picker width for ${item.nav} at ${width}px`).toBeGreaterThanOrEqual(intrinsic);
      if(primaryNames.includes(item.nav))await expect.poll(()=>nav.evaluate(node=>{const a=node.querySelector('a[aria-current]')!;const n=node.getBoundingClientRect(),b=a.getBoundingClientRect();return b.left>=n.left-1&&b.right<=n.right+1;})).toBe(true);
    }
    else await expect(picker).toBeHidden();
    // Wait for the actual workspace data, not just its heading, when applicable.
    if('retired' in item){
      await expect(main.getByRole('search')).toHaveCount(0);
      await expect(main.getByRole('navigation',{name:'Market workspaces'})).toHaveCount(0);
      await expect(main.locator('a[href="#/products"]')).toBeVisible();
    }else if(item.path==='regulatory-sources')await expect(page.getByRole('region',{name:'Regulatory source coverage',exact:true}).getByRole('status')).toContainText('38 of 38');
    else if(item.path!=='material-assessment'){
      await expect(page.locator('.app-filter-band').getByRole('search')).toBeVisible();
      await expect(page.getByRole('search')).toHaveCount(1);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:info.outputPath('shell-'+width+'-'+item.path.replace('?view=','-').replace('?at-atlas-view=workspace','-atlas').replace('?org-view=facilities','-facilities').replace('&at-atlas-view=workspace','-atlas')+'.png')});
  }
});

test('320px native picker reserves enough width for larger system text',async({page},info)=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/products');
  const rail=page.locator('.app-shell .rail');
  const picker=rail.getByRole('combobox',{name:'Go to section',exact:true});
  await expect(picker.locator('option:checked')).toHaveText('Product 360');
  const original=await picker.evaluate(pickerWidths);
  // Model wider native font metrics without replacing the browser's arrow,
  // padding, intrinsic sizing or keyboard behavior with a custom control.
  await page.addStyleTag({content:'.frame.app-shell .rail .section-picker{font-size:11px}.frame.app-shell .rail .section-picker select{font-size:14px}'});
  const {visible,intrinsic}=await picker.evaluate(pickerWidths);
  expect(intrinsic).toBeGreaterThanOrEqual(original.intrinsic);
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
  await expect(page).toHaveURL('/#/global-network');
  await expect(picker).toHaveValue('global-network');
  await expect(page.getByRole('heading',{name:'Global knowledge graph',level:1})).toBeFocused();
  await expect(nav.getByRole('link',{name:'Global network',exact:true})).toHaveAttribute('aria-current','page');
  await picker.focus();
  await picker.press('ArrowDown');
  await expect(page).toHaveURL('/#/overview?at-atlas-view=workspace');
  await expect(picker).toHaveValue('global-atlas');
  await expect(nav.getByRole('link',{name:'Global atlas',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('heading',{name:'Global atlas',level:1})).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL('/#/global-network');
  await expect(picker).toHaveValue('global-network');
  await expect(nav.getByRole('link',{name:'Global network',exact:true})).toHaveAttribute('aria-current','page');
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
  await page.locator('.app-more summary').press('Enter');
  await expect(page.getByRole('navigation',{name:'More workspaces'}).getByRole('link',{name:'Organization',exact:true})).toHaveAttribute('href',/#\/organization\?q=Tcoag&country=US$/);
  const picker=page.locator('.app-shell .rail').getByRole('combobox',{name:'Go to section',exact:true,includeHidden:true});
  await page.evaluate(()=>{location.hash='#/market?view=registry&origin=IN&fei=3009530424';});
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
  await expect(picker).toHaveValue('market');
  // Chromium exposes the native disabled option; assert the actual HTML property.
  await expect(picker.locator('option:checked')).toHaveJSProperty('disabled',true);
  await expect(nav.getByRole('link',{name:'Product 360',exact:true})).toHaveAttribute('href','#/products');
  await page.evaluate(()=>{location.hash='#/tariff-reference?code=9018113000';});
  await expect(page.getByRole('heading',{name:'Tariff reference retired',level:1})).toBeVisible();
  await expect(picker).toHaveValue('market');
  await nav.getByRole('link',{name:'Product 360',exact:true}).click();
  await expect(page).toHaveURL(/#\/products$/);
  await page.goBack();
  await expect(picker.locator('option:checked')).toHaveText('Tariff reference retired');
});

for(const width of [320,390,1440])test('direct public research navigation preserves clean URLs and native history at '+width,async({page,context})=>{
  await page.setViewportSize({width,height:900});
  const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
  await page.goto('/?local=outer-sentinel#/organization?q=working-sentinel');
  await expect(page.getByRole('search').getByLabel('Search published evidence')).toHaveValue('working-sentinel');
  await page.locator('.app-more summary').press('Enter');
  const nav=page.getByRole('navigation',{name:'More workspaces',exact:true});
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

test('retired registry links preserve native Back without applying unrelated filters',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  const retired='/#/market?view=registry&origin=IN&fei=3009530424';
  await page.goto(retired);
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
  await expect(page.locator('main')).not.toContainText('3009530424');
  await page.locator('main a[href="#/products"]').click();
  await expect(page).toHaveURL('/#/products');
  await page.goBack();
  await expect(page).toHaveURL(retired);
  await expect(page.getByRole('heading',{name:'Market view retired',level:1})).toBeVisible();
});

