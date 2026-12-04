import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('full-screen graph retains the same view and keyboard navigation at '+width+'px',async({page,context,baseURL})=>{
 const origin=new URL(baseURL!).origin,errors:string[]=[],outside:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await context.route('**/*',r=>{
  const observed=new URL(r.request().url()).origin;
  if(observed===origin)return r.continue();
  outside.push(observed);return r.abort();
 });
 await page.setViewportSize({width,height:900});
 await page.goto('/#/global-network');
 const workspace=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
 const opener=workspace.getByRole('button',{name:'Open full-screen graph',exact:true});
 const modal=page.getByRole('dialog',{name:'Full-screen Stago relationship graph',exact:true});
 const diagram=page.getByRole('region',{name:'Evidence group diagram',exact:true});
 const layer=page.getByRole('combobox',{name:'Connection layer',exact:true});
 await layer.selectOption('listing-application-primary-code');
 await workspace.getByRole('button',{name:'Zoom in knowledge graph',exact:true}).press('Enter');
 await diagram.evaluate(el=>{el.scrollLeft=20;});
 const url=page.url();
 await opener.press('Enter');
 await expect(modal).toBeVisible();
 await expect(modal.getByRole('region',{name:'Evidence group diagram',exact:true})).toHaveCount(1);
 await expect(diagram).toHaveCount(1);
 await expect(modal.getByRole('button',{name:'Exit full screen',exact:true})).toBeFocused();
 await expect(layer).toHaveValue('listing-application-primary-code');
 await expect(modal.getByText('125%',{exact:true})).toBeVisible();
 await expect.poll(()=>diagram.evaluate(el=>el.scrollLeft)).toBe(20);
 const bounds=await modal.boundingBox();
 expect(bounds?.width).toBe(width);
 expect(bounds?.height).toBe(900);
 await diagram.getByRole('button',{name:/FDA applications/}).press('Enter');
 await diagram.evaluate(el=>{el.scrollLeft=35;});
 await page.keyboard.press('Escape');
 await expect(modal).toHaveCount(0);
 await expect(opener).toBeFocused();
 await expect(page).toHaveURL(url);
 await expect(layer).toHaveValue('listing-application-primary-code');
 await expect(workspace.getByText('125%',{exact:true})).toBeVisible();
 await expect.poll(()=>diagram.evaluate(el=>el.scrollLeft)).toBe(35);

 await opener.press('Enter');
 await modal.getByRole('button',{name:'Browse records in a table',exact:true}).press('Enter');
 await expect(modal).toHaveCount(0);
 await expect(workspace.getByRole('heading',{name:'FDA applications',exact:true})).toBeFocused();
 await expect(workspace.getByRole('table',{name:'Records in this group',exact:true})).toBeVisible();
 await opener.press('Enter');
 await modal.getByRole('button',{name:'Exit full screen',exact:true}).evaluate(exit=>{
  const open=exit.closest('.network-graph-viewport')!.querySelector<HTMLButtonElement>('.network-graph-launch button')!;
  exit.click();
  open.click();
 });
 await expect(modal).toBeVisible();
 await expect(modal.getByRole('region',{name:'Evidence group diagram',exact:true})).toHaveCount(1);
 await expect.poll(()=>diagram.evaluate(el=>el.scrollLeft)).toBe(35);
 await modal.getByRole('button',{name:'Exit full screen',exact:true}).click();
 await expect(opener).toBeFocused();
 await workspace.getByRole('button',{name:'Expand canvas',exact:true}).press('Enter');
 await expect(workspace.getByRole('button',{name:'Standard size',exact:true})).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

 await opener.press('Enter');
 await page.evaluate(()=>{location.hash='#/global-network?country=US';});
 await expect(modal).toHaveCount(0);
 await expect(page).toHaveURL('/#/global-network?country=US');
 await page.goto('/#/overview');
 await expect(page.getByRole('button',{name:'Open full-screen graph',exact:true})).toHaveCount(0);
 expect(outside).toEqual([]);expect(errors).toEqual([]);
});

test('the existing Expand canvas works when a browser cannot open a modal',async({page})=>{
 await page.addInitScript(()=>{HTMLDialogElement.prototype.showModal=()=>{throw new Error('not available');};});
 await page.goto('/#/global-network');
 const graph=page.getByRole('region',{name:'Explore the Stago evidence network',exact:true});
 await graph.getByRole('button',{name:'Open full-screen graph',exact:true}).press('Enter');
 await expect(graph.getByText(/Full-screen view is unavailable here/)).toBeVisible();
 await graph.getByRole('button',{name:'Expand canvas',exact:true}).press('Enter');
 await expect(graph.getByRole('button',{name:'Standard size',exact:true})).toBeVisible();
});
