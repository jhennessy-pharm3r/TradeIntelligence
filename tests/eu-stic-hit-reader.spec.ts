import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('EU STic Expert scope preserves catalogue references and exact country links at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 const eu=page.getByRole('region',{name:'STic Expert HIT device identifiers in EUDAMED'});
 const my=page.getByRole('region',{name:'STic Expert HIT registrations in Malaysia'});
 const br=page.getByRole('region',{name:'STic Expert HIT: two catalogue sizes, one Brazilian registration'});
 await page.goto('/#/products?q=stic+expert+hit+eudamed');
 await expect(eu.getByRole('article')).toHaveCount(5);
 await expect(eu.getByRole('region',{name:'Exact Stago catalogue references'}).getByRole('article')).toHaveCount(3);
 await expect(eu.getByRole('region',{name:'Separate Milenia MQ references'}).getByRole('article')).toHaveCount(2);
 const eu20=eu.getByRole('article',{name:'EU reference 01059'});
 await expect(eu20).toContainText('04260177041206');
 await expect(eu20).not.toContainText('04260177041305');
 const control=eu.getByRole('article',{name:'EU reference 01513'});
 await expect(control).toContainText('04260177041107');
 await expect(control.getByRole('link',{name:/Brazilian/})).toHaveCount(0);
 await eu20.getByRole('link',{name:'Open Brazilian registration evidence for 01059'}).click();
 await expect(page).toHaveURL(/q=01059&country=BR/);
 await expect(br).toContainText('80102512121');
 await expect(eu).toHaveCount(0);
 await br.getByRole('link',{name:'01059',exact:true}).click();
 await expect(eu.getByRole('article')).toHaveCount(1);
 await expect(eu.getByRole('article',{name:'EU reference 01059'})).toBeVisible();
 await page.goto('/#/regulation?q=01513&country=MY');
 await expect(my).toContainText('IVDC6714324-164267');
 await expect(eu).toHaveCount(0);
 await my.getByRole('link',{name:'01513',exact:true}).click();
 await expect(eu.getByRole('article')).toHaveCount(1);
 await expect(eu.getByRole('article',{name:'EU reference 01513'})).toBeVisible();
 await page.goto('/#/products?q=04260177041305');
 const mq=eu.getByRole('article',{name:'EU reference MQHIT 1'});
 await expect(mq).toContainText('04260177041305');
 await expect(mq.getByRole('link')).toHaveCount(0);
 await expect(eu.getByRole('article')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const hash of ['trade?q=01058','products?q=0105','products?country=CA&q=01058','products?record=gudid-03607450589894&q=01058']){
  await page.goto('/#/'+hash);await expect(eu).toHaveCount(0);
 }
});
