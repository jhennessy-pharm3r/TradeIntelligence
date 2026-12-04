import {expect,test} from '@playwright/test';

const scan=(nav:HTMLElement)=>{
  const bounds=nav.getBoundingClientRect();
  const links=Array.from(nav.querySelectorAll('a'));
  const inside=(link:Element)=>{const b=link.getBoundingClientRect();return b.left>=bounds.left-1&&b.right<=bounds.right+1;};
  return {firstComplete:links.find(inside)?.textContent,leadingFragment:links.some(link=>{const b=link.getBoundingClientRect();return b.left<bounds.left-1&&b.right>bounds.left+1;}),
    activeFits:inside(nav.querySelector('a[aria-current]')!),left:nav.scrollLeft};
};

for(const width of [320,390])test(`primary rail presents complete starting shortcuts and navigable overflow at ${width}px`,async({page},info)=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/trade');
  const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  const picker=page.getByRole('combobox',{name:'Go to section',exact:true});
  await expect(picker).toHaveValue('trade');
  await expect(picker.locator('option')).toHaveCount(12);
  await expect(nav.getByRole('link')).toHaveCount(12);
  await expect.poll(()=>nav.evaluate(scan)).toMatchObject({leadingFragment:false,activeFits:true});
  await page.locator('.app-shell .rail').screenshot({path:info.outputPath(`shortcuts-${width}.png`)});
  const more=page.getByRole('button',{name:'Show more section shortcuts'});
  const previous=page.getByRole('button',{name:'Show previous section shortcuts'});
  await expect(more).toBeEnabled();
  await expect(previous).toBeEnabled();
  const start=await nav.evaluate(scan);
  await more.click();
  await expect.poll(async()=>(await nav.evaluate(scan)).left).toBeGreaterThan(start.left);
  await expect(page).toHaveURL('/#/trade');
  await expect(picker).toHaveValue('trade');
  await previous.focus();
  await expect(previous).toBeFocused();
  await previous.press('Enter');
  await expect.poll(async()=>(await nav.evaluate(scan)).left).toBeLessThanOrEqual(start.left);
  await picker.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page).toHaveURL('/#/partners');
  await expect.poll(()=>nav.evaluate(scan)).toMatchObject({leadingFragment:false,activeFits:true});
  await page.goBack();
  await expect(picker).toHaveValue('trade');
  await expect.poll(()=>nav.evaluate(scan)).toMatchObject({leadingFragment:false,activeFits:true});
  // All links remain in the ordinary tab order and can navigate from focus.
  const products=nav.getByRole('link',{name:'Products & materials',exact:true});
  await products.focus();
  await page.keyboard.press('Tab');
  await expect(nav.getByRole('link',{name:'Global trade',exact:true})).toBeFocused();
  await products.press('Enter');
  await expect(page).toHaveURL('/#/products');
  await page.goBack();
  await expect(picker).toHaveValue('trade');
  await expect.poll(()=>nav.evaluate(scan)).toMatchObject({leadingFragment:false,activeFits:true});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});

test('desktop keeps the complete vertical primary rail without shortcut scroll controls',async({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/#/trade');
  const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  await expect(nav).toHaveCSS('display','grid');
  await expect(nav.getByRole('link')).toHaveCount(12);
  await expect(nav.getByRole('link',{name:'Global trade',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('button',{name:/section shortcuts/})).toHaveCount(0);
  await expect(page.getByRole('combobox',{name:'Go to section'})).toHaveCount(0);
});

test('narrow native Back repairs repeated saved rail scroll, but yields to wheel input',async({page})=>{
  await page.setViewportSize({width:320,height:900});
  await page.goto('/#/trade');
  const nav=page.getByRole('navigation',{name:'Main navigation',exact:true});
  const trade=nav.getByRole('link',{name:'Global trade',exact:true});
  const products=nav.getByRole('link',{name:'Products & materials',exact:true});
  await expect(trade).toHaveAttribute('aria-current','page');
  await products.press('Enter');
  await expect(products).toHaveAttribute('aria-current','page');
  const saved=await nav.evaluate(element=>{
    const current=element.querySelector<HTMLElement>('a[aria-current]')!;
    const bound=element.getBoundingClientRect();
    // Model the saved rail position seen in Chromium after restoring keyboard
    // focus: Products fully visible, but part of Global trade past the right edge.
    const saved=element.scrollLeft+current.getBoundingClientRect().left-bound.left-52;
    const observed=new MutationObserver(()=>{
      const active=element.querySelector<HTMLAnchorElement>('a[aria-current]');
      if(active?.hash!=='#/trade')return;
      observed.disconnect();
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        element.scrollLeft=saved;
        element.dataset.lateRestore=(active.getBoundingClientRect().right>element.getBoundingClientRect().right+1)?'clipped':'not-clipped';
      }));
    });
    observed.observe(element,{attributes:true,subtree:true,attributeFilter:['aria-current']});
    return saved;
  });
  await page.goBack();
  await expect(page).toHaveURL('/#/trade');
  await expect(nav).toHaveAttribute('data-late-restore','clipped');
  await expect.poll(()=>nav.evaluate(scan)).toMatchObject({leadingFragment:false,activeFits:true});
  // A separate native focus/scroll restoration can follow the first repair,
  // either in the next task or after the old 250ms deadline.
  for(const delay of [0,300]){
    const clipped=await nav.evaluate(async(element,{saved,delay})=>{
      if(delay)await new Promise(resolve=>setTimeout(resolve,delay));
      element.scrollLeft=saved;
      const active=element.querySelector('a[aria-current]')!;
      return active.getBoundingClientRect().right>element.getBoundingClientRect().right+1;
    },{saved,delay});
    expect(clipped).toBe(true);
    await expect.poll(()=>nav.evaluate(scan)).toMatchObject({leadingFragment:false,activeFits:true});
  }
  // Intentional browsing with the rail wheel must not spring back.
  const box=(await nav.boundingBox())!;
  const centered=(await nav.evaluate(scan)).left;
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.wheel(229,0);
  await expect.poll(async()=>(await nav.evaluate(scan)).left).toBeGreaterThan(centered+100);
  await trade.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  expect((await nav.evaluate(scan)).left).toBeGreaterThan(centered+100);
  await expect(page).toHaveURL('/#/trade');
});
