import {expect,test,type Locator} from '@playwright/test';

async function expectNativeOptionWidth(control:Locator,includeAll=false){
 const dimensions=await control.evaluate((node,all)=>{
  const select=node as HTMLSelectElement;
  const options=all?Array.from(select.options):[select.selectedOptions[0]];
  const measure=select.cloneNode(false) as HTMLSelectElement;
  Object.assign(measure.style,{position:'fixed',visibility:'hidden',inlineSize:'max-content',minWidth:'0',maxWidth:'none'});
  select.after(measure);
  try{
   const available=select.getBoundingClientRect().width;
   return options.map(option=>{
    measure.replaceChildren(option.cloneNode(true));
    return {text:option.text,available,required:measure.getBoundingClientRect().width};
   });
  }finally{measure.remove();}
 },includeAll);
 for(const {text,available,required} of dimensions)expect(available+1,text).toBeGreaterThanOrEqual(required);
}

for(const width of [320,390,1440])test(`Trade archive month remains readable and uses the same keyboard scope at ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/trade');
 const history=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities',exact:true});
 const month=history.getByRole('combobox',{name:'Source archive month',exact:true});
 const year=history.getByRole('combobox',{name:'Source archive year',exact:true});
 const scope=history.getByRole('status',{name:'Selected archive coverage'});
 const downloads=history.getByRole('group',{name:'Historical archive downloads'});
 await expect(month).toHaveValue('');
 await expect(history).toContainText('13,239');
 await expect(history).toContainText('This is not a confirmed historical Stago ownership or shipment cohort.');
 await history.locator('.history-filters').screenshot({path:info.outputPath('archive-native-default.png')});
 await expectNativeOptionWidth(month);
 if(width===1440){
  const [yearBox,monthBox]=await Promise.all([year.boundingBox(),month.boundingBox()]);
  expect(Math.abs(yearBox!.y-monthBox!.y)).toBeLessThanOrEqual(1);
 }
 // Use the real native arrow/padding with wider font metrics, not the option's DOM text width.
 await page.addStyleTag({content:'.history-filters select{font-size:14px;font-family:"DejaVu Sans",system-ui,sans-serif}'});
 await expectNativeOptionWidth(month);
 await expect(month.locator('option:checked')).toHaveText('All listed months');
 await year.focus();
 await page.keyboard.press('Tab');
 await expect(month).toBeFocused();
 await month.press('End');
 await expect(page).toHaveURL('/#/trade?at-stago-history-month=2026-11');
 await expect(month).toHaveValue('2026-11');
 await expect(month.locator('option:checked')).toHaveText('2026-11 · Not covered');
 await expectNativeOptionWidth(month);
 await expect(scope).toContainText('Activity is unknown, not zero.');
 await expect(downloads.getByRole('button',{name:'Export rows and coverage (JSON)',exact:true})).toBeDisabled();
 await expect(downloads.getByRole('button',{name:'Export filtered aggregate CSV (rows only)',exact:true})).toBeDisabled();
 await history.locator('.history-filters').screenshot({path:info.outputPath('archive-native-focused.png')});
 await page.goBack();
 await expect(month).toHaveValue('');
 await expect(downloads.getByRole('button',{name:'Export rows and coverage (JSON)',exact:true})).toBeEnabled();
 await expect(downloads.getByRole('button',{name:'Export filtered aggregate CSV (rows only)',exact:true})).toBeEnabled();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

const scopes=[
 {title:'Company-reported business addresses',id:'stago-issuer-addresses',first:'Issuer-reported name',firstOption:'Listed name ↑',firstKey:'name',last:'Source section ↓',lastKey:'locator'},
 {title:'Published findings',id:'published-evidence',first:'Finding',firstOption:'Finding ↑',firstKey:'record',last:'Date basis ↓',lastKey:'date_basis'},
];
for(const width of [320,390,430,530,531,1440])for(const scope of scopes)test(`Organization sort stays readable and preserves ${scope.title} at ${width}px`,async({page},info)=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/organization');
 const table=page.getByRole('region',{name:scope.title,exact:true});
 const toolbar=table.locator('.analytical-toolbar');
 const sort=toolbar.locator('.analytical-sort-control select');
 const count=table.locator('.analytical-count');
 await expect(count).toHaveText(/^[1-9]\d* of [1-9]\d* rows match$/);
 const originalCount=await count.textContent();
 if(width===1440){
  await expect(sort).toBeHidden();
  const heading=table.getByRole('columnheader',{name:new RegExp('^'+scope.first)});
  await heading.getByRole('button').press('Enter');
  await expect(heading).toHaveAttribute('aria-sort','ascending');
  await expect(page).toHaveURL(`/#/organization?at-${scope.id}-sort=${scope.firstKey}&at-${scope.id}-direction=asc`);
 }else{
  await expect(toolbar.getByRole('combobox',{name:'Sort by',exact:true})).toBeVisible();
  await expect(sort.locator('option:checked')).toHaveText('Source order');
  await toolbar.screenshot({path:info.outputPath('sort-native-default.png')});
  const issuerTable=scope.id==='stago-issuer-addresses';
  if(issuerTable){
   const keys=['name','address','country','category','roster','source','locator'];
   expect(await sort.locator('option').evaluateAll(nodes=>nodes.map(node=>(node as HTMLOptionElement).value)))
    .toEqual(['',...keys.flatMap(key=>[key+':asc',key+':desc'])]);
  }
  await expectNativeOptionWidth(sort,issuerTable);
  await sort.focus();
  await expect(sort).toBeFocused();
  await sort.press('ArrowDown');
  await expect(sort).toHaveValue(scope.firstKey+':asc');
  await expect(page).toHaveURL(`/#/organization?at-${scope.id}-sort=${scope.firstKey}&at-${scope.id}-direction=asc`);
  await expectNativeOptionWidth(sort);
  await expect(sort.locator('option:checked')).toHaveText(scope.firstOption);
  await page.addStyleTag({content:'.analytical-sort-control select{font-size:14px;font-family:"DejaVu Sans",system-ui,sans-serif}'});
  await expectNativeOptionWidth(sort,issuerTable);
  await toolbar.screenshot({path:info.outputPath('sort-native-first-option.png')});
  await sort.press('End');
  await expect(sort.locator('option:checked')).toHaveText(scope.last);
  await expect(page).toHaveURL(`/#/organization?at-${scope.id}-sort=${scope.lastKey}&at-${scope.id}-direction=desc`);
  await expectNativeOptionWidth(sort);
  await toolbar.screenshot({path:info.outputPath('sort-native-focused.png')});
  await page.goBack();
  await expect(sort).toHaveValue(scope.firstKey+':asc');
 }
 await expect(count).toHaveText(originalCount!);
 await page.goBack();
 await expect(page).toHaveURL('/#/organization');
 await expect(sort).toHaveValue('');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
