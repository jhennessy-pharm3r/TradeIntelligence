import {expect,test} from '@playwright/test';

test('USITC reader is opt-in, offline and gives the company Trade filters back unchanged',async({page,context})=>{
  const requests:string[]=[];
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await context.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
  await page.setViewportSize({width:320,height:840});
  await page.goto('/#/trade?q=Tcoag&country=US');
  await expect(page.getByRole('link',{name:'Tcoag Ireland Limited'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Historical USITC reference',exact:true})).toHaveCount(0);
  const before=requests.length;
  await page.getByRole('link',{name:'Open historical USITC reference'}).click();
  await expect(page.getByRole('heading',{name:'Historical USITC reference',exact:true})).toBeFocused();
  await expect(page.getByText(/Company search and country filters do not apply here/)).toBeVisible();
  await expect(page.getByText(/not legal applicability to an entry/)).toBeVisible();
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveCount(0);
  await expect(page.getByLabel('Exact 10-digit HTSUS statistical code')).toHaveValue('');
  await page.getByLabel('Historical edition').selectOption('2025HTSRev32');
  await page.getByLabel('Exact 10-digit HTSUS statistical code').fill('3822.19.00.30');
  await page.getByRole('button',{name:'Read source record'}).click();
  await expect(page).toHaveURL(/edition=2025HTSRev32&code=3822190030/);
  await expect(page.getByRole('heading',{name:/3822\.19\.00\.30 · Revision 32/})).toBeFocused();
  const child=page.getByRole('region',{name:'Statistical child row in the PDF'});
  await expect(child.getByText('3822.19.00.30',{exact:true})).toBeVisible();
  await expect(child.getByText(/No rate fields are presented/)).toBeVisible();
  await expect(child.getByText('Free',{exact:true})).toHaveCount(0);
  const parent=page.getByRole('region',{name:'Printed PDF parent schedule text'});
  for(const value of ['3822.19.00','Free','25%'])await expect(parent.getByText(value,{exact:true})).toBeVisible();
  const structured=page.getByRole('region',{name:'Structured child row'});
  await expect(structured.getByText('Blank in source',{exact:true})).toHaveCount(3);
  await expect(page.getByText(/not a zero, an exemption/)).toBeVisible();
  await page.getByText('How the PDF and structured columns were compared',{exact:true}).click();
  await expect(page.getByText(/Free · parent source cell · 3822.19.00, JSON row index 9500/)).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect(requests.slice(before)).toEqual([]);
  await page.goBack();
  await expect(page.getByRole('heading',{name:/3822\.19\.00\.30 · Revision 32/})).toHaveCount(0);
  await page.getByRole('link',{name:'Back to Global trade'}).click();
  await expect(page).toHaveURL(/#\/trade\?q=Tcoag&country=US$/);
  await expect(page.getByLabel('Search published evidence')).toHaveValue('Tcoag');
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
  await expect(page.getByRole('link',{name:'Tcoag Ireland Limited'})).toBeVisible();
});

test('exact reference deep link shows source-specific endnotes without applying them',async({page})=>{
  await page.goto('/#/tariff-reference?edition=2025HTSRev32&code=9018113000');
  const notes=page.getByRole('region',{name:'Printed endnote comparisons'});
  await expect(notes.getByText(/General marker 5\//)).toBeVisible();
  await expect(notes.getByText('See 9903.88.01.',{exact:true})).toHaveCount(2);
  await expect(notes.getByText(/do not determine whether a referenced provision applies/)).toBeVisible();
  await expect(notes.getByRole('link')).toHaveAttribute('href',/^https:\/\/hts\.usitc\.gov\/.*#page=40$/);
  await expect(notes.getByRole('link')).toHaveAttribute('target','_blank');
  await page.getByText('Source file fingerprints',{exact:true}).click();
  await expect(page.getByText('aa2056b68dc18a815fb8f467453dbdf457d73f2b495d3cb2499b3028527743d3',{exact:true})).toBeVisible();
});

test('out-of-scope code and unavailable decoder don’t show reference rates',async({page,context})=>{
  await page.goto('/#/tariff-reference?edition=2026HTSRev23&code=00801&from=https%3A%2F%2Fexample.com');
  await expect(page.getByText(/No exact match for this reference link/)).toBeVisible();
  await expect(page.getByRole('region',{name:'Printed PDF parent schedule text'})).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Back to Global trade'})).toHaveAttribute('href','#/trade');
  await page.getByRole('button',{name:'Read source record'}).click();
  await expect(page.getByRole('alert')).toContainText('Enter an exact 10-digit statistical code');
  await context.addInitScript(()=>{Object.defineProperty(window,'DecompressionStream',{value:undefined});});
  await page.reload();
  await expect(page.getByRole('alert')).toContainText('No schedule text is shown');
  await page.getByRole('link',{name:'Back to Global trade'}).click();
  await expect(page.getByText(/4 of 6 attempted archive groups/)).toBeVisible();
});


test('replacing a valid lookup suppresses every old source cell on invalid and unsupported submissions',async({page})=>{
  await page.goto('/#/trade?q=Tcoag&country=US');
  await page.getByRole('link',{name:'Open historical USITC reference'}).click();
  const edition=page.getByLabel('Historical edition');
  const code=page.getByLabel('Exact 10-digit HTSUS statistical code');
  const submit=page.getByRole('button',{name:'Read source record'});
  const record=page.getByRole('article',{name:/3822\.19\.00\.30 · Revision 32/});
  await edition.selectOption('2025HTSRev32');
  await code.fill('3822190030');
  await submit.click();
  await expect(record).toBeVisible();
  await expect(record.getByRole('region',{name:'Printed PDF parent schedule text'}).getByText('25%',{exact:true})).toBeVisible();
  const exactUrl=page.url();
  for(const [bad,message] of [['00801',/Enter an exact 10-digit/],['3822999999',/outside the selected edition’s reference scope/]] as const){
    await code.fill(bad);
    await expect(record).toHaveCount(0);
    await submit.click();
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.getByRole('region',{name:'Printed PDF parent schedule text'})).toHaveCount(0);
    await expect(page.getByRole('region',{name:'Dated structured source cells'})).toHaveCount(0);
    await expect(page.getByRole('region',{name:'Printed endnote comparisons'})).toHaveCount(0);
    await expect(page).toHaveURL(exactUrl);
    await code.fill('3822190030');
    await submit.click();
    await expect(record).toBeVisible();
  }
  await page.goBack();
  await expect(record).toHaveCount(0);
  await page.getByRole('link',{name:'Back to Global trade'}).click();
  await expect(page).toHaveURL(/#\/trade\?q=Tcoag&country=US$/);
});
