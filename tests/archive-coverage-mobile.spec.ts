import {expect,test,type Locator} from '@playwright/test';

const scopeTitle='Historical FDA activity — reported manufacturer identities';
const tableTitle='Coverage by FDA archive month';
const scrollTitle='Archive coverage table scroll area';
const locationFor=(month:string)=>'/#/trade?at-stago-history-month='+month;
const headers=['Archive','Receipt','FDA source lines','FEI selections','Name review'];
const arrowHint='When the table is focused, use arrow keys to scroll.';
// A controlled fit fixture keeps the native table/fields intact. The natural
// table's min-content width depends on browser and system font metrics.
const fitCoverageCSS=`.history-coverage-table table{table-layout:fixed}
 .history-coverage-table :is(th,td){overflow-wrap:anywhere;padding-inline:4px}`;
const extent=(axis:HTMLElement)=>({horizontal:axis.scrollWidth-axis.clientWidth,vertical:axis.scrollHeight-axis.clientHeight});
const allVisible=(axis:HTMLElement)=>{
 const bounds=axis.getBoundingClientRect(),cells=axis.querySelectorAll('thead th,tbody td');
 const archive=axis.querySelector('thead th')?.getBoundingClientRect();
 const fits=(e:Element)=>{const b=e.getBoundingClientRect();return b.left>=bounds.left-1&&b.right<=bounds.right+1;};
 // At the right edge the pinned month must not obscure either count.
 const remaining=Array.from(axis.querySelectorAll('thead th:nth-last-child(-n+2),tbody td:nth-last-child(-n+2)'));
 return {all:Array.from(cells).every(fits),last:remaining.every(e=>fits(e)&&e.getBoundingClientRect().left>=(archive?.right??bounds.left)-1),
  left:axis.scrollLeft,top:axis.scrollTop,monthX:archive!.left,headerTop:archive!.top};
};

for(const width of [320,390,430,520,1440])test(`archive coverage columns stay discoverable through dates and Back at ${width}px`,async({page,context},info)=>{
 await page.setViewportSize({width,height:900});
 await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto(locationFor('2026-11'));
 const h=page.getByRole('region',{name:scopeTitle});
 await h.getByText('Source coverage and duplicate reconciliation',{exact:true}).press('Space');
 const table=h.getByRole('table',{name:tableTitle}),scroller=h.getByRole('region',{name:scrollTitle});
 const monthRow=(table:Locator,date:string)=>table.getByRole('row').filter({has:page.getByRole('rowheader',{name:date,exact:true})});
 const status=h.getByRole('status',{name:'Selected archive coverage'});
 const month=h.getByRole('combobox',{name:'Source archive month',exact:true});
 const goFirst=h.getByRole('button',{name:'First columns of archive coverage'});
 const goLast=h.getByRole('button',{name:'Last columns of archive coverage'});
 const hint=h.getByText(/^More columns:/);
 const csv=h.getByRole('button',{name:'Export filtered aggregate CSV'});
 await expect(table.getByRole('columnheader')).toHaveText(headers);
 await expect(monthRow(table,'2026-11').getByRole('cell')).toHaveText(['Unknown — not covered','Unknown','Unknown','Unknown']);
 await expect(status).toContainText('unknown, not zero');
 await expect(csv).toBeDisabled();
 await page.evaluate(()=>document.fonts.ready.then(()=>undefined));
 const natural=await scroller.evaluate(extent);
 if(width===320)expect(natural.horizontal).toBeGreaterThan(1);
 const described=natural.horizontal>1||natural.vertical>1;
 await expect(scroller).toHaveAccessibleDescription(described?arrowHint:'');
 if(width<=520&&natural.horizontal>1){
  await expect(goLast).toBeVisible();
  await expect(goFirst).toBeVisible();
  await expect(hint).toBeVisible();
  const start=await scroller.evaluate(allVisible);
  await scroller.focus();
  await scroller.press('ArrowRight');
  await expect.poll(async()=>(await scroller.evaluate(allVisible)).left).toBeGreaterThan(0);
  await goLast.press('Enter');
  await expect.poll(async()=>(await scroller.evaluate(allVisible)).last).toBe(true);
  expect((await scroller.evaluate(allVisible)).monthX).toBeCloseTo(start.monthX,0);
  await scroller.screenshot({path:info.outputPath('archive-last-'+width+'.png')});
  await goFirst.click();
  await expect.poll(async()=>(await scroller.evaluate(allVisible)).left).toBe(0);
  // Switch from the table's ArrowRight to the edge control within the
  // same keyboard event turn. An outstanding native scroll must not
  // move the table away from the first column after that action.
  await scroller.focus();
  await scroller.evaluate(element=>{
   const controls=document.querySelector<HTMLButtonElement>('button[aria-label="First columns of archive coverage"]')!;
   window.addEventListener('keydown',event=>{
    element.setAttribute('data-test-arrow-owned',String(event.defaultPrevented));
   },{once:true});
   element.addEventListener('keyup',()=>controls.click(),{once:true});
  });
  await scroller.press('ArrowRight');
  await expect(scroller).toHaveAttribute('data-test-arrow-owned','true');
  await expect.poll(()=>scroller.evaluate(element=>new Promise<number>(resolve=>{
   requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(element.scrollLeft)));
  }))).toBe(0);

 }else{
  await expect(goLast).toHaveCount(0);
  await expect(goFirst).toHaveCount(0);
  await expect(hint).toBeHidden();
  if(!described)await expect(scroller).not.toHaveAttribute('aria-describedby',/.+/);
  if(natural.horizontal===0)expect((await scroller.evaluate(allVisible)).all).toBe(true);
 }
 await scroller.screenshot({path:info.outputPath('archive-first-'+width+'.png')});
 if(width===430||width===520){
  const fit=await page.addStyleTag({content:fitCoverageCSS});
  await expect.poll(()=>scroller.evaluate(extent)).toEqual({horizontal:0,vertical:0});
  await expect(goFirst).toHaveCount(0);
  await expect(goLast).toHaveCount(0);
  await expect(hint).toBeHidden();
  await expect(scroller).toHaveAccessibleDescription('');
  await expect(scroller).not.toHaveAttribute('aria-describedby',/.+/);
  await fit.evaluate(node=>node.remove());
 }
 await month.selectOption('2026-10');
 await expect(monthRow(table,'2026-10').getByRole('cell')).toHaveText(['Reviewed upstream','12,883,298','41','1']);
 await expect(csv).toBeEnabled();
 await page.evaluate(hash=>{location.hash=hash;},locationFor('2027-01').slice(1));
 await expect(status).toContainText('No matching publisher-listed period');
 await expect(table).toHaveCount(0);
 await expect(goLast).toHaveCount(0);
 await expect(csv).toBeDisabled();
 await page.goBack();
 await expect(month).toHaveValue('2026-10');
 await expect(monthRow(table,'2026-10').getByRole('cell')).toHaveText(['Reviewed upstream','12,883,298','41','1']);
 await page.goBack();
 await expect(month).toHaveValue('2026-11');
 await expect(status).toContainText('unknown, not zero');
 await expect(monthRow(table,'2026-11').getByRole('cell')).toHaveText(['Unknown — not covered','Unknown','Unknown','Unknown']);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

for(const width of [320,1440])test(`archive table remains vertically scrollable with stationary column headings at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/trade');
 const h=page.getByRole('region',{name:scopeTitle});
 await h.getByText('Source coverage and duplicate reconciliation',{exact:true}).press('Space');
 const scroller=h.getByRole('region',{name:scrollTitle});
 const table=h.getByRole('table',{name:tableTitle});
 await expect(table.locator('tbody tr')).toHaveCount(131);
 await expect(scroller).toHaveAccessibleDescription(arrowHint);
 await scroller.focus();
 const start=await scroller.evaluate(allVisible);
 await scroller.press('ArrowDown');
 await expect.poll(async()=>(await scroller.evaluate(allVisible)).top).toBeGreaterThan(start.top);
 expect((await scroller.evaluate(allVisible)).headerTop).toBeCloseTo(start.headerTop,0);
});

test('archive scroll controls follow measured content and leave focus on a usable target',async({page})=>{
 await page.setViewportSize({width:430,height:900});
 const invalid=locationFor('2027-01');
 await page.goto(invalid);
 const h=page.getByRole('region',{name:scopeTitle});
 const disclosure=h.getByText('Source coverage and duplicate reconciliation',{exact:true});
 const goLast=h.getByRole('button',{name:'Last columns of archive coverage'});
 const scroller=h.getByRole('region',{name:scrollTitle});
 await disclosure.press('Space');
 await page.evaluate(hash=>{location.hash=hash;},locationFor('2026-11').slice(1));
 await expect(scroller).toBeVisible();
 // Start from a measured zero-extent table regardless of browser font metrics.
 const fit=await page.addStyleTag({content:fitCoverageCSS});
 await expect.poll(()=>scroller.evaluate(extent)).toEqual({horizontal:0,vertical:0});
 await expect(goLast).toHaveCount(0);
 // Widen the native table without changing its scrollport, then restore it.
 const content=await page.addStyleTag({content:'.history-coverage-table table{min-width:480px}'});
 await expect.poll(async()=>(await scroller.evaluate(extent)).horizontal).toBeGreaterThan(1);
 await expect(goLast).toBeVisible();
 await goLast.focus();
 await content.evaluate(node=>node.remove());
 await expect.poll(()=>scroller.evaluate(extent)).toEqual({horizontal:0,vertical:0});
 await expect(goLast).toHaveCount(0);
 await expect(scroller).toBeFocused();
 await expect(scroller).toHaveAccessibleDescription('');

 await fit.evaluate(node=>node.remove());
 await page.setViewportSize({width:320,height:900});
 await expect.poll(async()=>(await scroller.evaluate(extent)).horizontal).toBeGreaterThan(1);
 await expect(goLast).toBeVisible();
 await goLast.focus();
 await page.setViewportSize({width:520,height:900});
 await expect.poll(()=>scroller.evaluate(extent)).toEqual({horizontal:0,vertical:0});
 await expect(goLast).toHaveCount(0);
 await expect(scroller).toBeFocused();
 await page.setViewportSize({width:320,height:900});
 await expect(goLast).toBeVisible();
 await goLast.focus();
 await page.goBack();
 await expect(page).toHaveURL(invalid);
 await expect(goLast).toHaveCount(0);
 await expect(scroller).toHaveCount(0);
 await expect(disclosure).toBeFocused();
 await page.goForward();
 await expect(page).toHaveURL(locationFor('2026-11'));
 await expect(goLast).toBeVisible();
});
