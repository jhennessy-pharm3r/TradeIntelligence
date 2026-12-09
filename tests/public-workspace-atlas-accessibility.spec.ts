import {expect,test} from '@playwright/test';

const relativeLuminance=(rgb:number[])=>rgb.reduce((sum,channel,index)=>{
 const s=channel/255;return sum+[.2126,.7152,.0722][index]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
},0);
for(const width of [320,1440]){
 test('map context labels are visual and regulation links retain contrast at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  for(const hash of ['#/overview','#/overview?at-atlas-view=workspace']){
   await page.goto('/'+hash);
   const labels=page.locator('.atlas-map .atlas-context-label');
   await expect(labels.first()).toBeVisible();
   expect(await labels.evaluateAll(nodes=>nodes.every(node=>node.getAttribute('aria-hidden')==='true'&&Boolean(node.textContent?.trim())))).toBe(true);
  }
  await page.goto('/#/regulation');
  const links=page.getByRole('navigation',{name:'Public research workspaces',exact:true}).getByRole('link');
  await expect(links).toHaveCount(2);
  for(const link of await links.all()){
   for(const state of ['initial','hover','keyboard'] as const){
    if(state==='hover')await link.hover();
    if(state==='keyboard'){await page.mouse.move(0,0);await link.focus();await expect(link).toBeFocused();}
    const colors=await link.evaluate(node=>{const style=getComputedStyle(node);return [style.color,style.backgroundColor].map(s=>s.match(/\d+/g)!.slice(0,3).map(Number));});
    const [a,b]=colors.map(relativeLuminance).sort((a,b)=>b-a);
    expect((a+.05)/(b+.05)).toBeGreaterThanOrEqual(4.5);
   }
  }
 });
}
