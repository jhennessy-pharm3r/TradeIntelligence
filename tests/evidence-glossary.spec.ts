import {expect,test} from '@playwright/test';

test('glossary works at 320px with empty filters, keyboard, first-party links and no external requests',async({page,context},testInfo)=>{
  const outbound:string[]=[];
  await context.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.hostname==='127.0.0.1')return r.continue();
    outbound.push(u.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:760});
  await page.goto('/#/evidence?q=NO_GLOSSARY_MATCH&country=VN');
  const guide=page.getByRole('region',{name:'How to read the data'});
  await expect(guide).toBeVisible();
  await expect(page.getByText('No public sources match these filters.')).toBeVisible();
  const metrics=guide.getByText('How the executive metrics are counted',{exact:true});
  const glossary=guide.getByText('Glossary: evidence types and limits',{exact:true});
  await expect(guide.getByText('Documented findings',{exact:true})).toBeHidden();
  await metrics.focus();
  await page.keyboard.press('Enter');
  await expect(guide.getByText('Documented findings',{exact:true})).toBeVisible();
  await expect(guide).toContainText('One count per distinct source linked from those findings');
  await expect(guide).toContainText('Supplemental reference and source readers are not added to the executive counts');
  await page.keyboard.press('Tab');
  await expect(glossary).toBeFocused();
  await page.keyboard.press('Space');
  const terms=['FDA refusal line vs. a shipment','FDA Establishment Identifier (FEI) vs. a site','Establishment registration, device listing and authorization','Manufacturer or device owner vs. an external partner','UDI device identifier (DI) vs. catalogue reference (REF)','Original bytes vs. an indexed record','Historical tariff reference vs. a company match'];
  for(const term of terms) await expect(guide.getByText(term,{exact:true})).toBeVisible();
  await expect(guide.getByRole('link',{name:/FDA: FEI Portal FAQ/})).toHaveAttribute('href','https://www.accessdata.fda.gov/scripts/feiportal/index.cfm?action=common.faq');
  await expect(guide.getByRole('link',{name:/Vietnam Ministry of Health/})).toHaveAttribute('href',/^https:\/\/vimda\.moh\.gov\.vn\/.*vanBanId=632785/);
  await expect(guide.getByRole('link',{name:/USITC:/})).toHaveAttribute('href','https://www.usitc.gov/harmonized_tariff_information/hts/archive/list');
  await expect(guide.locator('a[target="_blank"][rel="noreferrer"]')).toHaveCount(6);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const snapshot=testInfo.outputPath('evidence-glossary-mobile.png');
  await guide.screenshot({path:snapshot});
  await testInfo.attach('Expanded metric and evidence definitions on mobile',{path:snapshot,contentType:'image/png'});
  await glossary.press('Space');
  await expect(guide.getByText(terms[0],{exact:true})).toBeHidden();
  await guide.getByRole('link',{name:'Back to Executive brief'}).click();
  await expect(page).toHaveURL(/#\/overview\?q=NO_GLOSSARY_MATCH&country=VN$/);
  await page.goBack();
  await expect(guide).toBeVisible();
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('VN');
  expect(outbound).toEqual([]);
});

test('glossary does not change the exact record or duplicative source counts',async({page})=>{
  await page.goto('/#/evidence?q=00801&country=VN&record=product-vn-indexed-insert-00801');
  const guide=page.getByRole('region',{name:'How to read the data'});
  const record=page.getByRole('article',{name:/STA Maxi Reducer.*indexed insert/});
  await expect(record).toBeFocused();
  const source=page.getByRole('region',{name:'Public sources in view'});
  await expect(source.getByRole('link')).toHaveCount(2);
  await guide.getByText('Glossary: evidence types and limits',{exact:true}).click();
  await expect(guide).toContainText('without a verified original file');
  await expect(guide).toContainText('Neither proves approval, clearance, or authorization');
  await expect(record).toBeVisible();
  await expect(source.getByRole('link')).toHaveCount(2);
  await expect(page).toHaveURL(/#\/evidence\?q=00801&country=VN&record=product-vn-indexed-insert-00801$/);
});
