import {expect,test} from '@playwright/test';

const name='STA Compact Max and STA R Max device versions';
for(const width of [320,1440])test('EU instrument groups keep versions and U.S. labels distinct at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products?q=3607450INST0003UH');
 const panel=page.getByRole('region',{name});
 await expect(panel.getByRole('article')).toHaveCount(5);
 const a=panel.getByRole('article',{name:'58989 device comparison',exact:true});
 await expect(a.getByText('03607450589894',{exact:true})).toBeVisible();
 await expect(a.getByText(/cap piercing option/)).toBeVisible();
 await expect(a.getByRole('link',{name:'Original AccessGUDID record'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=03607450589894');
 const b=panel.getByRole('article',{name:'58990 device comparison',exact:true});
 await expect(b.getByText(/cap piercing option/)).toHaveCount(0);
 await page.goto('/#/products?q=3607450INST0004UK');
 await expect(panel.getByRole('article')).toHaveCount(14);
 await expect(panel.getByRole('link',{name:'Original AccessGUDID record'})).toHaveCount(4);
 await page.goto('/#/products?q=sta%20eudamed');
 await expect(panel.getByRole('article')).toHaveCount(19);
 await expect(panel.getByRole('link',{name:'Original AccessGUDID record'})).toHaveCount(6);
 await expect(panel.getByText(/AccessGUDID returned no record for this exact identifier/)).toHaveCount(13);
 for(const q of ['products?q=58989&country=US','products?q=58989&record=gudid-03607450589894','products?q=59032','evidence?q=58989']){
  await page.goto('/#/'+q);await expect(panel).toHaveCount(0);
 }
});
