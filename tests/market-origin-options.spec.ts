import {expect,test} from '@playwright/test';

test('Records retains the sorted full origin options across known scopes and an unknown native URL selection',async({page})=>{
 await page.goto('/#/market?view=records');
 const origin=page.getByRole('combobox',{name:'Reported origin',exact:true});
 const metrics=page.getByRole('region',{name:'Market cohort metrics',exact:true});
 const options=()=>origin.locator('option').evaluateAll(nodes=>nodes.map(node=>{
  const option=node as HTMLOptionElement;
  return {value:option.value,label:option.text};
 }));
 await expect(metrics).toContainText('291,602');
 const full=await options();
 expect(full).toHaveLength(138);
 expect(full[0]).toEqual({value:'',label:'All origins'});
 expect(full.map(o=>o.value)).toContain('IN');
 expect(full.map(o=>o.value)).not.toContain('ZZ');
 await origin.selectOption('IN');
 await expect(page).toHaveURL('/#/market?origin=IN&view=records');
 await expect(metrics).toContainText('57,765');
 expect(await options()).toEqual(full);
 await page.goBack();
 await expect(origin).toHaveValue('');
 await expect(metrics).toContainText('291,602');
 expect(await options()).toEqual(full);

 await page.goto('/#/market?origin=ZZ&view=records');
 await expect(origin).toHaveValue('ZZ');
 await expect(origin.locator('option:checked')).toHaveText(/ \(ZZ\)$/);
 await expect(page.locator('.market-pager')).toContainText('0 of 0 records');
 const retained=await options();
 expect(retained.filter(o=>o.value!=='ZZ')).toEqual(full);
 expect(retained).toHaveLength(139);
 await page.getByRole('button',{name:'Reset filters',exact:true}).click();
 await expect(page).toHaveURL('/#/market?view=records');
 await expect(metrics).toContainText('291,602');
 expect(await options()).toEqual(full);
});
