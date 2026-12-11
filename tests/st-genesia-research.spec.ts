import {expect,test} from '@playwright/test';

for(const width of [320,1440])test('ST Genesia research records keep site, affiliation and study scopes separate at '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/products?q=ST%20Genesia');
 const section=page.getByRole('region',{name:'ST Genesia research evidence',exact:true});
 const locations=section.getByRole('list',{name:'Named research centers'});
 const spain=section.getByRole('link',{name:'Show the nine Spanish centers'});
 await expect(locations.getByRole('listitem')).toHaveCount(12);
 await expect(locations.getByText('Hospital Clínic de Barcelona',{exact:true})).toHaveCount(0);
 await expect(section.getByRole('link',{name:'Read the publication, §2.1 Study Design'})).toHaveAttribute('href',/PMC13555124/);
 await spain.press('Enter');
 await expect(page).toHaveURL(/country=ES/);
 await expect(section.getByRole('heading',{name:'ST Genesia research evidence'})).toBeFocused();
 await expect(locations.getByRole('listitem')).toHaveCount(9);
 await page.goBack();await expect(spain).toBeFocused();
 const portugal=section.getByRole('link',{name:'Show the three Portuguese centers'});
 await portugal.press('Enter');
 await expect(locations.getByRole('listitem')).toHaveCount(3);
 await page.goBack();await expect(portugal).toBeFocused();
 await page.goto('/#/products?q=NCT05422157&country=FR');
 await expect(section).toContainText('This is not the Spain and Portugal study');
 await expect(locations).toHaveCount(0);
 await page.goto('/#/products?q=IRAS%20284810&country=GB');
 await expect(section).toContainText('sample collection site');
 await expect(section).toContainText('does not name the analyzer location');
 await page.goto('/#/products?q=ST%20Genesia&country=CH');
 await expect(section).toContainText('does not verify a study start or completed work');
 await expect(section.getByText('Separate published study: affiliations, not analyzer sites')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
 for(const route of ['/products?q=86938','/products?q=86814','/products?q=ST%20Genesia&country=US','/organization?q=ST%20Genesia']){
  await page.goto('/#'+route);await expect(section).toHaveCount(0);
 }
});
