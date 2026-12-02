import {expect,test,type Locator,type Page} from '@playwright/test';

async function activate(page:Page,link:Locator){
  await link.focus();
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
}

async function closeFromDetail(page:Page){
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link',{name:'Close detail',exact:true})).toBeFocused();
  await page.keyboard.press('Enter');
}

test('keyboard close returns focus to the exact finding link and preserves filters',async({page})=>{
  await page.goto('/#/products?q=K852848&country=US');
  const findings=page.getByRole('region',{name:'Findings you can verify'});
  const opener=findings.getByRole('link',{name:/FDP Assay-20 Test Kit/});
  await activate(page,opener);
  await expect(page.getByRole('article',{name:'FDP Assay-20 Test Kit'})).toBeFocused();
  await closeFromDetail(page);
  await expect(page).toHaveURL(/#\/products\?q=K852848&country=US$/);
  await expect(opener).toBeFocused();
});

test('keyboard and browser history return to the right source or finding link for identical finding URLs',async({page})=>{
  await page.setViewportSize({width:320,height:840});
  await page.goto('/#/evidence?q=K852848&country=US');
  const detail=page.getByRole('article',{name:'FDP Assay-20 Test Kit'});
  const register=page.getByRole('region',{name:'Public sources in view'}).getByRole('link');
  const row=page.getByRole('region',{name:'Public evidence records'}).getByRole('link').first();
  const sameHash=await register.getAttribute('href');
  await expect(row).toHaveAttribute('href',sameHash!);
  await activate(page,register);
  await expect(detail).toBeFocused();
  await closeFromDetail(page);
  await expect(register).toBeFocused();
  await activate(page,row);
  await expect(detail).toBeFocused();
  await page.goBack();
  await expect(row).toBeFocused();
  await page.goForward();
  await expect(detail).toBeFocused();
  await closeFromDetail(page);
  await expect(row).toBeFocused();
  await page.goBack();
  await expect(detail).toBeFocused();
  await page.goBack();
  await page.goBack();
  await expect(detail).toBeFocused();
  await page.goBack();
  await expect(register).toBeFocused();
});

test('a remounted catalogue opener is restored without relying on a retained DOM node',async({page})=>{
  await page.goto('/#/products?q=00801');
  const opener=page.getByRole('article',{name:'Catalogue reference 00801'}).getByRole('link',{name:/Open catalogue evidence.*North America/});
  await activate(page,opener);
  await expect(page.getByRole('article',{name:'STA-Maxi Reducer',exact:true})).toBeFocused();
  await expect(opener).toHaveCount(0);
  await closeFromDetail(page);
  await expect(page).toHaveURL(/#\/products\?q=00801$/);
  await expect(opener).toBeFocused();
});

test('direct and unavailable links return to the matching row or the filtered findings heading',async({page})=>{
  await page.goto('/#/products?q=K852848&country=US');
  const scope=page.getByRole('region',{name:'Findings you can verify'});
  const opener=scope.getByRole('link',{name:/FDP Assay-20 Test Kit/});
  const target=(await opener.getAttribute('href'))!;
  await page.goto('/'+target);
  await expect(page.getByRole('article',{name:'FDP Assay-20 Test Kit'})).toBeFocused();
  await closeFromDetail(page);
  await expect(opener).toBeFocused();
  await page.goto('/#/products?q=not-in-the-release&country=US&record=missing');
  await activate(page,page.getByRole('link',{name:'Clear record selection'}));
  await expect(page).toHaveURL(/#\/products\?q=not-in-the-release&country=US$/);
  await expect(scope.getByRole('heading',{name:'Findings you can verify'})).toBeFocused();
});

test('Back restores a cross-topic opener, while Close keeps the detail’s own filtered topic',async({page})=>{
  await page.goto('/#/products?q=00801');
  const opener=page.getByRole('article',{name:'Catalogue reference 00801'}).getByRole('link',{name:'Tcoag Deutschland GmbH: manufacturing establishment'});
  const heading='Tcoag Deutschland GmbH: manufacturing establishment';
  await activate(page,opener);
  await expect(page.getByRole('article',{name:heading})).toBeFocused();
  await expect(page).toHaveURL(/#\/organization\?q=00801&record=partner-tcoag-makes-00801$/);
  await page.goBack();
  await expect(page).toHaveURL(/#\/products\?q=00801$/);
  await expect(opener).toBeFocused();
  await page.goForward();
  await expect(page.getByRole('article',{name:heading})).toBeFocused();
  await closeFromDetail(page);
  await expect(page).toHaveURL(/#\/organization\?q=00801$/);
  await expect(page.getByRole('region',{name:'Findings you can verify'}).getByRole('link',{name:new RegExp(heading)})).toBeFocused();
});

test('a filter change from an open finding keeps focus on the filter control',async({page})=>{
  await page.goto('/#/products?q=K852848&country=US&record=fda-k852848-decision');
  await expect(page.getByRole('article',{name:'FDP Assay-20 Test Kit'})).toBeFocused();
  const jurisdiction=page.getByLabel('Evidence jurisdiction');
  await jurisdiction.focus();
  await jurisdiction.selectOption('VN');
  await expect(page).toHaveURL(/#\/products\?q=K852848&country=VN$/);
  await expect(jurisdiction).toBeFocused();
});

test('Back between findings restores the in-article opener; Forward focuses each article even for repeated URLs',async({page})=>{
  await page.goto('/#/products?q=87111&country=US&record=gudid-03607450000030');
  const v8=page.getByRole('article',{name:'STA Coag Expert® V8'});
  const v7=page.getByRole('article',{name:'STA Coag Expert® V7'});
  const toV7=v8.getByRole('link',{name:'STA Coag Expert® V7',exact:true});
  const toV8=v7.getByRole('link',{name:'STA Coag Expert® V8',exact:true});
  await expect(v8).toBeFocused();
  await activate(page,toV7);
  await expect(v7).toBeFocused();
  await activate(page,toV8);
  await expect(v8).toBeFocused();
  await page.goBack();
  await expect(toV8).toBeFocused();
  await page.goBack();
  await expect(toV7).toBeFocused();
  await page.goForward();
  await expect(v7).toBeFocused();
  await page.goForward();
  await expect(v8).toBeFocused();
  await expect(page).toHaveURL(/#\/products\?q=87111&country=US&record=gudid-03607450000030$/);
});
