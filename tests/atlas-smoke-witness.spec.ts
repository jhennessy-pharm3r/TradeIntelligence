import {expect,test,type Page} from '@playwright/test';
import {settledAtlasWitness} from '../scripts/public-atlas-smoke.mjs';

const selector='[data-atlas-renderer="maplibre"]';
async function fixture(page:Page,kind:'scroll-then-ready'|'unsettled'|'no-vectors'|'below-zoom'){
  await page.setContent(`<style>body{margin:0}.space{height:1800px}#m{width:240px;height:160px}</style>
    <div class="space"></div><div id="m" data-atlas-renderer="maplibre" data-atlas-ready="true"
      data-atlas-tiles-ready="${kind==='unsettled'?'false':'true'}"
      data-atlas-visible-vector-features="${kind==='no-vectors'?0:3}" data-atlas-zoom="${kind==='below-zoom'?1:6}"></div>
    <div class="space"></div>`);
  await page.evaluate(kind=>{
    scrollTo(0,0);
    if(kind!=='scroll-then-ready')return;
    addEventListener('scroll',()=>{
      if(scrollY===0)return;
      const node=document.querySelector<HTMLElement>('#m')!;
      node.dataset.atlasTilesReady='false';
      node.dataset.fixtureMoved='true';
      addEventListener('atlas-fixture-settled',()=>{
        node.dataset.atlasVisibleVectorFeatures='9';
        node.dataset.atlasZoom='7';
        node.dataset.atlasTilesReady='true';
      },{once:true});
    },{once:true});
  },kind);
}

test('old pre-scroll witness can go unsettled; refreshed witness captures settled final fields together',async({page})=>{
  await fixture(page,'scroll-then-ready');
  const map=page.locator(selector);
  await expect(map).toHaveAttribute('data-atlas-tiles-ready','true');
  await map.scrollIntoViewIfNeeded();
  await expect(map).toHaveAttribute('data-fixture-moved','true');
  expect(await map.getAttribute('data-atlas-tiles-ready')).toBe('false');
  expect(await map.getAttribute('data-atlas-visible-vector-features')).toBe('3');

  // Start a fresh document so the second run measures the same scroll change.
  await page.goto('about:blank');
  await fixture(page,'scroll-then-ready');
  const pending=settledAtlasWitness(page,5,{timeout:4_000});
  await expect(map).toHaveAttribute('data-fixture-moved','true');
  await expect(map).toHaveAttribute('data-atlas-tiles-ready','false');
  await page.evaluate(()=>dispatchEvent(new Event('atlas-fixture-settled')));
  await expect(pending).resolves.toEqual({visibleVectorFeatures:'9',tilesReady:'true',zoom:'7'});
  expect(await page.evaluate(()=>scrollY>0)).toBe(true);
});

for(const kind of ['unsettled','no-vectors','below-zoom'] as const)
  test(`permanent ${kind} does not produce a settled witness`,async({page})=>{
    await fixture(page,kind);
    await expect(settledAtlasWitness(page,5,{timeout:700})).rejects.toThrow('did not settle at the final viewport');
  });
