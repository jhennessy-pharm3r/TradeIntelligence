import {expect,test} from '@playwright/test';

const selectionLabel='Assessment jurisdiction (research only)';
const statusName='Assessment jurisdiction research';
const path='/#/regulation?country=US&geo=FR';
const selectedHash='assessment-jurisdiction=CA';

for(const width of [320,1440])test('assessment jurisdiction is separate, source-backed and reversible at '+width,async({page,context,baseURL},info)=>{
  const origin=new URL(baseURL!).origin,outside:string[]=[],errors:string[]=[];
  await context.route('**/*',route=>{
    if(new URL(route.request().url()).origin===origin)return route.continue();
    outside.push(route.request().url());return route.abort();
  });
  page.on('pageerror',error=>errors.push(error.message));
  await page.setViewportSize({width,height:900});
  await page.goto(path);
  const overview=page.getByRole('region',{name:'Regulatory exposure overview'});
  const controls=overview.getByRole('region',{name:statusName});
  const assessment=controls.getByRole('combobox',{name:selectionLabel,exact:true});
  const issuer=overview.getByLabel('Source jurisdiction',{exact:true});
  const leads=overview.getByRole('region',{name:'Research leads for Canada',exact:true});
  await expect(assessment).toHaveValue('');
  await expect(controls.locator('p[aria-live=polite]')).toContainText('Applicability not assessed.');
  await expect(leads).toHaveCount(0);
  await context.setOffline(true);
  await issuer.selectOption('GB');
  await assessment.selectOption('CA');
  await expect(assessment).toHaveValue('CA');
  await expect(issuer).toHaveValue('GB');
  await expect(page.getByRole('combobox',{name:'Evidence jurisdiction',exact:true})).toHaveValue('US');
  await expect(page).toHaveURL(/#\/regulation\?country=US&geo=FR&assessment-jurisdiction=CA$/);
  await expect(controls.locator('p[aria-live=polite]')).toContainText(/Canada.*reviewed public source leads/);
  await controls.getByRole('button',{name:'Review Canada research leads',exact:true}).press('Enter');
  await expect(leads.getByRole('heading')).toBeFocused();
  await expect(leads).toContainText('No record here establishes a Stago-specific requirement, approval or noncompliance.');
  const mdall=leads.locator('details').filter({hasText:'Health Canada MDALL product listing'});
  await mdall.locator('summary').press('Enter');
  await expect(mdall.getByRole('link',{name:'Official source (new tab)',exact:true})).toHaveAttribute('href',/^https:\/\/www\.canada\.ca\//);
  await expect(leads.getByText('FDA device establishment archive',{exact:true})).toHaveCount(0);
  await expect(leads.getByText(/Great Britain/)).toHaveCount(0);
  await page.screenshot({path:info.outputPath('assessment-jurisdiction-leads-'+width+'.png')});

  const materials=overview.getByRole('region',{name:'Material investigation register',exact:true});
  const bovine=materials.getByRole('button',{name:/Bovine factor Xa.*Historical documented component/});
  await bovine.press('Enter');
  await expect(page).toHaveURL(/geo=FR&assessment-jurisdiction=CA&at-rex-material=historical-anti-xa-factor$/);
  const component=overview.getByRole('region',{name:'Bovine factor Xa · STA Liquid Anti-Xa',exact:true});
  await expect(component.getByRole('heading',{name:'Bovine factor Xa · STA Liquid Anti-Xa',exact:true})).toBeFocused();
  const sourceLink=component.getByRole('link',{name:'Read FDA review K111822 · PDF page 2',exact:true});
  await sourceLink.press('Enter');
  await expect(overview.getByRole('region',{name:'FDA review K111822 · PDF page 2',exact:true})).toBeVisible();
  await expect(assessment).toHaveValue('CA');
  await expect(page).toHaveURL(/assessment-jurisdiction=CA.*at-rex-view=source$/);
  await page.goBack();
  await expect(sourceLink).toBeFocused();
  await expect(assessment).toHaveValue('CA');
  await expect(bovine).toHaveAttribute('aria-pressed','true');

  const publicLink=overview.getByRole('link',{name:'Open assessment workspace',exact:true});
  await expect(publicLink).toHaveAttribute('href',new URL('/#/material-assessment',baseURL!).href);
  await publicLink.press('Enter');
  await expect(page.getByRole('heading',{name:'Material exposure assessment',exact:true})).toBeVisible();
  await expect(page).toHaveURL(/#\/material-assessment$/);
  await page.goBack();
  await expect(assessment).toHaveValue('CA');
  await expect(component).toBeVisible();

  await assessment.selectOption('');
  await expect(assessment).toHaveValue('');
  await expect(leads).toHaveCount(0);
  await expect(page).toHaveURL(/country=US&geo=FR&at-rex-material=historical-anti-xa-factor$/);
  await page.goBack();
  await expect(assessment).toHaveValue('CA');

  const materialQuery='&at-rex-material=historical-anti-xa-factor';
  for(const bad of ['assessment-jurisdiction=ca',selectedHash+'&Assessment-jurisdiction=US']){
    await page.goto(path+materialQuery+'&'+bad);
    await expect(assessment).toBeDisabled();
    await expect(controls.getByRole('alert')).toContainText('No assessment research leads are shown.');
    await expect(leads).toHaveCount(0);
    await expect(component).toBeVisible();
    await controls.getByRole('link',{name:'Reset assessment jurisdiction',exact:true}).press('Enter');
    await expect(page).toHaveURL(/country=US&geo=FR&at-rex-material=historical-anti-xa-factor$/);
    await expect(assessment).toBeEnabled();
    await expect(assessment).toHaveValue('');
    await expect(component).toBeVisible();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(errors).toEqual([]);
  expect(outside).toEqual([]);
});

test('publishing-evidence filters keep a valid assessment context in the same Regulatory route',async({page})=>{
  await page.goto('/#/regulation?country=US&geo=FR&assessment-jurisdiction=CA');
  const search=page.getByRole('search');
  const assessment=page.getByRole('combobox',{name:'Assessment jurisdiction (research only)',exact:true});
  const evidence=search.getByRole('combobox',{name:'Evidence jurisdiction',exact:true});
  await expect(assessment).toHaveValue('CA');
  await evidence.selectOption('DE');
  await expect(page).toHaveURL(/country=DE&assessment-jurisdiction=CA/);
  await expect(assessment).toHaveValue('CA');
  await search.getByLabel('Search published evidence').fill('Stago');
  await search.getByRole('button',{name:'Search',exact:true}).press('Enter');
  await expect(page).toHaveURL(/q=Stago&country=DE&assessment-jurisdiction=CA/);
  await expect(assessment).toHaveValue('CA');
  await page.goBack();
  await expect(evidence).toHaveValue('DE');
  await expect(assessment).toHaveValue('CA');
  await page.goBack();
  await expect(evidence).toHaveValue('US');
  await expect(assessment).toHaveValue('CA');
  await page.getByRole('navigation',{name:'Main navigation',exact:true}).getByRole('link',{name:'Global network',exact:true}).press('Enter');
  await expect(page).toHaveURL(/#\/global-network\?(?!.*assessment-jurisdiction=).*country=US/);
});
