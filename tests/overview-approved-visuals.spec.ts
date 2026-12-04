import {expect,test} from '@playwright/test';

for(const width of [320,1440]){
  test(`Overview shows admitted network edges and geographic context at ${width}px`,async({page},info)=>{
    await page.setViewportSize({width,height:900});
    await page.goto('/#/overview');
    const graph=page.getByRole('region',{name:'Global relationship network',exact:true});
    const atlas=page.getByRole('region',{name:'Global evidence map',exact:true});
    const types=graph.locator('.pn-clusters');
    await expect(types.getByRole('button')).toHaveCount(9);
    await expect(graph.locator('.pn-lines line').first()).toBeAttached();
    const map=atlas.getByRole('region',{name:'FDA filed addresses · map',exact:true});
    await expect(map.locator('svg path').first()).toBeAttached();
    await expect(graph.getByRole('button',{name:'Show record details',exact:true})).toHaveAttribute('aria-expanded','false');
    await expect(graph.locator('.pn-browser,.pn-detail')).toHaveCount(0);
    await expect(atlas.getByRole('button',{name:'Show map records',exact:true})).toHaveAttribute('aria-expanded','false');
    await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'})).toHaveCount(0);
    for(const panel of [graph,atlas]){
      expect(await panel.locator('.sco-visual-body').evaluate(e=>({overflow:getComputedStyle(e).overflowY,maxHeight:getComputedStyle(e).maxHeight}))).toEqual({overflow:'visible',maxHeight:'none'});
    }
    const geometry=await types.evaluate(root=>{
      const box=root.getBoundingClientRect();
      const nodes=[...root.querySelectorAll('button')].map(node=>({material:node.classList.contains('pn-materials'),rect:node.getBoundingClientRect().toJSON()}));
      return {box:box.toJSON(),nodes};
    });
    const center=geometry.nodes.find(node=>node.material)!.rect;
    expect(Math.abs(center.x+center.width/2-geometry.box.x-geometry.box.width/2)).toBeLessThan(2);
    for(const [index,{rect:a}] of geometry.nodes.entries())for(const {rect:b} of geometry.nodes.slice(index+1)){
      expect(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top).toBe(true);
    }
    const graphBox=(await graph.boundingBox())!,atlasBox=(await atlas.boundingBox())!,mapBox=(await map.boundingBox())!;
    if(width===1440){
      expect(Math.abs(graphBox.y-atlasBox.y)).toBeLessThan(3);
      expect(900-mapBox.y).toBeGreaterThanOrEqual(100);
      expect(900-center.y).toBeGreaterThanOrEqual(65);
    }else{
      expect(geometry.box.y).toBeLessThan(1150);
      expect(atlasBox.y).toBeGreaterThan(graphBox.y);
      expect(mapBox.y).toBeLessThan(1950);
      const cards=page.getByRole('region',{name:'Executive decision KPIs'});
      await expect(cards.getByRole('link')).toHaveCount(6);
      await expect(cards.getByRole('link',{name:/^FDA establishment IDs.*Where is the group documented/})).toBeVisible();
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({path:info.outputPath(`overview-evidence-${width}.png`)});
    const filings=types.getByRole('button',{name:/FDA applications/});
    await filings.press('Enter');
    await expect(filings).toHaveAttribute('aria-pressed','true');
    await expect(graph.getByRole('heading',{name:'FDA applications',exact:true})).toBeVisible();
    await expect(graph.getByRole('button',{name:'Hide record details',exact:true})).toHaveAttribute('aria-expanded','true');
    await graph.getByRole('button',{name:'Hide record details',exact:true}).press('Enter');
    await expect(graph.locator('.pn-browser,.pn-detail')).toHaveCount(0);
    await atlas.getByRole('button',{name:'Show map records',exact:true}).press('Enter');
    await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'}).locator('tbody tr')).toHaveCount(9);
    await atlas.getByRole('button',{name:'Hide map records',exact:true}).press('Enter');
    await expect(atlas.getByRole('table',{name:'Geography, role and source evidence'})).toHaveCount(0);
  });
}
