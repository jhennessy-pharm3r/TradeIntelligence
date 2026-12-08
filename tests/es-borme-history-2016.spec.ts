import {expect,test} from '@playwright/test';
for(const width of [320,1440])test('Spain 2016 records do not imply a current office or shareholder '+width,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/organization?q=H+B+414823&country=ES');
 const history=page.getByRole('region',{name:'2016 shareholder and registered-office notices'});
 await expect(history.getByRole('region')).toHaveCount(2);
 await expect(history).toContainText('DIAGNOSTICA STAGO LUXEMBOURG SARL');
 await expect(history).toContainText('floor 23');
 await expect(page.getByText('This is one historical correction, not a second move.',{exact:false})).toBeVisible();
 await page.goto('/#/organization?q=BORME+notice+63914&country=ES');
 const sole=history.getByRole('region',{name:'Sole shareholder declaration: notice 63914'});
 await expect(history.getByRole('region')).toHaveCount(1);
 await expect(sole).toContainText('not give an acquisition closing date');
 await sole.getByText('Audit notice 63914',{exact:true}).press('Enter');
 await expect(sole.getByRole('link',{name:'Open official gazette notice 63914 (new tab)'})).toHaveAttribute('href','https://www.boe.es/borme/dias/2016/02/12/pdfs/BORME-A-2016-29-08.pdf#page=18');
 await page.goto('/#/organization?q=BORME+notice+63914&country=CA');
 await expect(history).toHaveCount(0);
});
