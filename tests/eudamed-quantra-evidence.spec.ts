import {expect,test} from '@playwright/test';

const title='Quantra analyzer, viewer and accessories in EUDAMED';
for(const width of [320,1440])test('keeps the five EU Quantra identifiers separate at '+width,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto('/#/products?q=08500037610001CX');
  const panel=page.getByRole('region',{name:title});
  await expect(panel.getByRole('article')).toHaveCount(5);
  await expect(panel.getByText(/AccessGUDID returned no record for this exact identifier/)).toHaveCount(4);
  const cleaning=panel.getByRole('article',{name:'KT-0012 in EUDAMED',exact:true});
  await expect(cleaning.getByText('10850003761043',{exact:true})).toBeVisible();
  await expect(cleaning.getByRole('link',{name:'Original AccessGUDID record'})).toHaveAttribute('href','https://accessgudid.nlm.nih.gov/api/v3/devices/lookup.json?di=10850003761043');
  await panel.getByText('Original sources and look-alike records').click();
  await expect(panel.getByRole('link',{name:'U.S. QPlus analyzer HS-002'})).toBeVisible();
  await expect(panel.getByRole('link',{name:'U.S. QPlus viewer KT-0039'})).toBeVisible();
  await page.goto('/#/products?q=KT-0016');
  await expect(panel.getByRole('article')).toHaveCount(1);
  await expect(panel.getByRole('article',{name:'KT-0016 in EUDAMED',exact:true})).toBeVisible();
  for(const hash of ['products?q=KT-0039','products?q=HS-002','products?q=KT-0012&country=US','products?q=KT-0010','evidence?q=KT-0012']){
    await page.goto('/#/'+hash);
    await expect(panel).toHaveCount(0);
  }
});
