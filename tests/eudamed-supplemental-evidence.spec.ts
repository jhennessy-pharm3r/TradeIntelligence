import {expect,test} from '@playwright/test';

const targets=[
 ['STA Satellite Max and cuvettes','STA Satellite Max and cuvettes in EUDAMED',3],
 ['Artéion sthemA 801 and HERA','Artéion sthemA 801 and HERA in EUDAMED',2],
 ['STart Max','STart Max in EUDAMED and Malaysia',2],
] as const;
for(const width of [320,1440])test('supplemental EU comparisons retain exact sources at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products');
 const nav=page.getByRole('navigation',{name:'Additional EU identity checks'});
 const original=page.getByRole('navigation',{name:'Compare EU device identifiers'});
 await expect(nav.getByRole('link')).toHaveCount(3);
 await expect(original.getByRole('link')).toHaveCount(4);
 await original.getByText('What these comparisons cover',{exact:true}).click();
 await expect(original.getByText(/294 source rows.*50 of those rows.*42 distinct primary device IDs/)).toBeVisible();
 for(const [label,title,count] of targets){
  const link=nav.getByRole('link',{name:label,exact:true});
  await link.focus();await link.press('Enter');
  const region=page.getByRole('region',{name:title});
  await expect(region.getByRole('heading',{name:title,exact:true})).toBeFocused();
  await expect(region.getByRole('article')).toHaveCount(count);
  await expect(nav).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  await page.goBack();await expect(link).toBeFocused();
 }
 const open=async(q:string)=>{await page.goto('/#/products?q='+encodeURIComponent(q));};
 const sat=page.getByRole('region',{name:targets[0][1]});
 const art=page.getByRole('region',{name:targets[1][1]});
 await open('03607450590043');
 await expect(sat.getByRole('article',{name:'EU reference 59004'})).toHaveCount(1);
 await expect(sat.getByRole('article')).toHaveCount(1);
 await expect(sat.getByRole('link',{name:/Taiwan device record under licence.*033286/})).toHaveAttribute('href',/country=TW.*tw-register=snapshot/);
 await expect(sat.getByText(/without a device ID/)).toBeVisible();
 await expect(sat.getByText(/does not add this model to FDA recall event 97287/)).toBeVisible();
 await sat.getByRole('link',{name:/Taiwan device record under licence.*033286/}).click();
 await expect(page).toHaveURL(/country=TW.*tw-register=snapshot/);
 await expect(page.getByRole('region',{name:'Taiwan FDA: Stago licence and device snapshot'}).locator('summary').filter({hasText:'033286'})).toBeVisible();
 await expect(page.getByText(/Basic DI 03607450590043/).first()).toBeVisible();
 await open('39430');
 await expect(sat.getByRole('article',{name:'EU reference 39430'})).toHaveCount(1);
 await expect(sat.getByText(/found no record for this exact ID/)).toBeVisible();
 await expect(sat.getByText(/Taiwan device record/)).toHaveCount(0);
 await open('03760356780021');
 await expect(art.getByRole('article')).toHaveCount(2);
 await expect(art.getByText('B-03760356780021',{exact:true})).toBeVisible();
 await expect(art.getByText('376035678HAEMA0001XY',{exact:true})).toBeVisible();
 await expect(art.getByText(/does not print the analyzer identifiers/)).toBeVisible();
 await open('21302126');
 await expect(art.getByRole('article')).toHaveCount(1);
 await expect(art.getByRole('article',{name:'sthemA 801 / HERA EU record'})).toBeVisible();
 const start=page.getByRole('region',{name:targets[2][1]});
 await open('3607450INST0006UP');
 await expect(start.getByRole('article')).toHaveCount(2);
 const my=start.getByRole('article',{name:'STart Max reference 59041'});
 await expect(my.getByText('03607450590418',{exact:true})).toBeVisible();
 await expect(my.getByRole('link',{name:'Malaysia registration IVDA2254125-212967'})).toHaveAttribute('href',/id=120243/);
 await expect(my.getByText(/entry 1 of 17.*ALL EIGHTS.*authorized representative/)).toBeVisible();
 await open('03607450590173');
 await expect(start.getByRole('article')).toHaveCount(1);
 const catalog=start.getByRole('article',{name:'STart Max reference 59017'});
 await expect(catalog.getByRole('link',{name:/2024 Stago catalogue/})).toHaveAttribute('href',/#page=16$/);
 await expect(catalog.getByRole('link',{name:/Malaysia registration/})).toHaveCount(0);
 await expect(catalog.getByText(/found no record on December 10, 2026/)).toBeVisible();
 await open('ref 59041');
 await expect(start.getByRole('article')).toHaveCount(1);
 await expect(my).toBeVisible();
 for(const route of ['products?country=US&q=59004','products?country=US&record=gudid-03607450589894&q=59004','products?q=5900','evidence?q=59004','regulation?q=sthema%20801','products?country=MY&q=59017','products?q=5901','regulation?q=start%20max']){
  await page.goto('/#/'+route);
  await expect(sat).toHaveCount(0);
  await expect(art).toHaveCount(0);
  await expect(start).toHaveCount(0);
  await expect(nav).toHaveCount(0);
 }
});
