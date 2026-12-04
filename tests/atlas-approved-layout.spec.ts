import {test,expect} from '@playwright/test';

const facilities='/#/organization?org-view=facilities&country=US&at-atlas-view=workspace';
for(const width of [320,1440]){
  test(`Global atlas composes map, location register and interpretation in one route at ${width}px`,async({page,context},info)=>{
    await page.setViewportSize({width,height:900});
    const errors:string[]=[],outside:string[]=[];
    page.on('pageerror',e=>errors.push(e.message));
    await context.route('**/*',r=>{
      if(new URL(r.request().url()).hostname==='127.0.0.1')return r.continue();
      outside.push(r.request().url());return r.abort();
    });
    await page.goto(facilities);
    const atlas=page.getByRole('region',{name:'Global evidence atlas',exact:true});
    const map=atlas.getByRole('region',{name:'FDA filed addresses · map',exact:true});
    const register=atlas.getByRole('region',{name:'Location register'});
    const roles=atlas.getByRole('region',{name:'Documented roles and filings'});
    const interpretation=atlas.getByRole('region',{name:'How to read the map'});
    const layer=atlas.getByLabel('Evidence layer',{exact:true});
    const table=register.getByRole('table',{name:'Geography, role and source evidence'});
    await expect(table.locator('tbody tr')).toHaveCount(9);
    await expect(roles).toContainText('not a reported origin or destination');
    await expect(interpretation).toContainText('does not establish where a company operates');
    await expect(atlas.getByLabel('Regional basemap detail')).toHaveAccessibleDescription(/bundled fallback.*zoomed in/i);
    await expect(map.locator('svg path')).toHaveCount(177);
    const boxes=await atlas.evaluate(el=>{
      const get=(css:string)=>el.querySelector(css)!.getBoundingClientRect().toJSON();
      return {map:get('.atlas-map'),table:get('.atlas-table'),register:get('.atlas-side'),support:get('.atlas-workspace-references'),scroll:window.scrollY,height:innerHeight};
    });
    expect(boxes.scroll).toBe(0);
    expect(boxes.map.top).toBeLessThan(width===320?535:400);
    expect(Math.min(boxes.map.bottom,boxes.height)-boxes.map.top).toBeGreaterThanOrEqual(width===320?320:475);
    if(width===1440){
      expect(Math.abs(boxes.map.top-boxes.register.top)).toBeLessThan(4);
      expect(boxes.map.width).toBeGreaterThan(boxes.register.width*1.9);
      expect(boxes.table.top).toBeLessThan(720);
    }else{
      expect(boxes.register.top).toBeGreaterThanOrEqual(boxes.map.bottom);
      expect(boxes.register.top).toBeLessThan(1270);
    }
    expect(boxes.support.top).toBeGreaterThan(boxes.register.top);
    await info.attach('viewport-measurements',{body:JSON.stringify(boxes,null,2),contentType:'application/json'});
    await page.screenshot({path:info.outputPath('atlas-primary-'+width+'.png')});

    await context.setOffline(true);
    if(width===320){
      const jump=atlas.getByRole('button',{name:'Jump to records'});
      const hash=new URL(page.url()).hash;
      await jump.press('Enter');
      await expect(register.getByRole('heading',{name:'Location register'})).toBeFocused();
      expect(new URL(page.url()).hash).toBe(hash);
    }
    const query=atlas.getByLabel('Search atlas evidence');
    const toggle=atlas.getByRole('button',{name:'Hide evidence table'});
    await toggle.press('Enter');
    await expect(register).toBeHidden();
    await expect(query).toBeVisible();
    await toggle.or(atlas.getByRole('button',{name:'Show evidence table'})).press('Enter');
    await expect(register.getByLabel('Search atlas evidence')).toBeVisible();
    await register.getByRole('group',{name:'Atlas country selection'}).getByRole('button',{name:'Germany',exact:true}).press('Enter');
    await expect(table.locator('tbody tr')).toHaveCount(1);
    await page.screenshot({path:info.outputPath('atlas-location-register-'+width+'.png')});
    const opener=table.getByRole('link',{name:'Read atlas evidence for fda-facility-3003943960'});
    await opener.press('Enter');
    await expect(page).toHaveURL(/record=fda-facility-3003943960/);
    await page.goBack();
    await expect(opener).toBeFocused();
    await expect(page).toHaveURL(url=>{
      const [route,query]=url.hash.split('?');
      const params=new URLSearchParams(query);
      return route==='#/organization'&&params.get('org-view')==='facilities'&&params.get('geo')==='DE'&&params.get('at-atlas-view')==='workspace'&&params.get('country')==='US';
    });
    await expect(layer).toHaveValue('filed-address');
    await roles.getByText('Compare layer eligibility',{exact:true}).press('Enter');
    await roles.getByRole('button',{name:'Verified operating sites',exact:true}).press('Enter');
    await expect(layer).toHaveValue('operating-site');
    await expect(atlas.getByRole('status')).toContainText('Not assessed.');
    await expect(atlas.locator('[data-atlas-address]')).toHaveCount(0);
    await page.goBack();
    await expect(opener).toBeVisible();
    await expect(page).toHaveURL(/geo=DE/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(errors).toEqual([]);
    expect(outside).toEqual([]);
  });
}
