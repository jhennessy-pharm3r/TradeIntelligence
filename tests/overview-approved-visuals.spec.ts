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
    await expect(atlas.getByRole('table')).toHaveCount(0);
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
      const visibleLabels=cards.locator('.sco-metric-label.sco-short-copy');
      await expect(visibleLabels).toHaveText(['FDA IDs','Catalogue refs','FDA records','External roles','Rules that apply','Public sources']);
      const splitOrOverflowingWords=await cards.locator('.sco-metric-label.sco-short-copy,.sco-short-note,.sco-unmeasured').evaluateAll(elements=>{
        const issues:string[]=[];
        for(const el of elements){
          const box=el.getBoundingClientRect();
          if(!box.width||!box.height)continue;
          const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
          while(walker.nextNode()){
            const node=walker.currentNode;
            for(const word of (node.textContent??'').matchAll(/\S+/g)){
              const range=document.createRange();
              range.setStart(node,word.index!);range.setEnd(node,word.index!+word[0].length);
              const rects=[...range.getClientRects()].filter(r=>r.width>0);
              if(rects.length!==1||rects.some(r=>r.left<box.left-1||r.right>box.right+1))
                issues.push(word[0]);
            }
          }
        }
        return issues;
      });
      expect(splitOrOverflowingWords).toEqual([]);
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
    await graph.getByRole('button',{name:'Show record details',exact:true}).press('Enter');
    await expect(graph.getByRole('heading',{name:'FDA applications',exact:true})).toBeVisible();
  });
}
