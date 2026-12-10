import {test,expect} from '@playwright/test';
for(const width of [320,1440])test('name-candidate checks stay separate from filtered trade totals at '+width,async({page,context})=>{
 const outbound:string[]=[],errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',r=>{if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();outbound.push(r.request().url());return r.abort();});
 await page.setViewportSize({width,height:900});
 await page.goto('/#/trade');
 const trade=page.getByRole('region',{name:'Historical FDA activity — reported manufacturer identities',exact:true});
 const disclosure=trade.getByText('Source coverage and duplicate reconciliation',{exact:true});
 const subset=trade.getByText('FDA lookup for eight historical name candidates',{exact:true});
 const result=trade.getByRole('region',{name:'Eight historical identifiers checked, none matched',exact:true});
 const manufacturer=trade.getByLabel('Reported manufacturer FEI',{exact:true});
 await expect(trade).toContainText('13,239');
 await expect(result).not.toBeVisible();
 await disclosure.press('Enter'); await subset.press('Enter');
 await expect(subset).toBeFocused();
 await expect(result).toContainText('no exact device registration or listing match for 8 of 8');
 await expect(result).toContainText('All eight remain unresolved');
 const links=result.getByRole('link',{name:/FDA lookup: /});await expect(links).toHaveCount(8);
 for(const id of ['3008746432','3009644491','3016017440','3017372954','3017818992','3018183191','3021016783','3021695086']){
  await expect(result.getByRole('link',{name:'FDA lookup: '+id,exact:true})).toHaveAttribute('href',new RegExp(id));
  await expect(manufacturer.locator('option[value="'+id+'"]')).toHaveCount(0);
 }
 await manufacturer.selectOption('2245451');
 await expect(result).toContainText('It stays the same when archive filters change');
 await expect(links).toHaveCount(8);
 await expect(trade.locator('.history-metrics strong').first()).toHaveText('57');
 await page.goBack();
 await expect(trade.locator('.history-metrics strong').first()).toHaveText('13,239');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 expect(outbound).toEqual([]);expect(errors).toEqual([]);
});
