import {expect,test} from '@playwright/test';

for(const [from,to] of [
  ['organization','products'],
  ['trade','partners'],
  ['organization?at-atlas-view=workspace','market?view=atlas'],
]){
  test('bundled Atlas survives resize and immediate route exit: '+from,async({page})=>{
    const errors:string[]=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.setViewportSize({width:1440,height:900});
    await page.goto('/#/'+from);
    const map=page.locator('.atlas-map.leaflet-container').last();
    await expect(map).toBeVisible();
    const originalWidth=await map.evaluate(element=>element.clientWidth);
    const originalCenter=await map.getAttribute('data-atlas-center');
    const originalZoom=await map.getAttribute('data-atlas-zoom');
    await page.setViewportSize({width:768,height:900});
    await expect.poll(()=>map.evaluate(element=>element.clientWidth)).toBeLessThan(originalWidth);
    // Let window/observer rendering work start, then exit before the old
    // Leaflet window-resize moveend timer would fire on the detached pane.
    await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const resizedCenter=await map.getAttribute('data-atlas-center');
    const resizedZoom=await map.getAttribute('data-atlas-zoom');
    await page.evaluate(route=>{location.hash='/'+route;},to);
    await expect(map).toHaveCount(0);
    // The timeout is intentional: this regression must observe deferred
    // exceptions even after the target route has finished mounting.
    await page.waitForTimeout(350);
    expect(errors).toEqual([]);
    expect(resizedCenter).toEqual(originalCenter);
    expect(resizedZoom).toEqual(originalZoom);
    await page.goBack();
    await expect(map).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(768);
  });
}
