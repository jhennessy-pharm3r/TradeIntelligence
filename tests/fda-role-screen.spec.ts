import {expect,test,type Locator} from '@playwright/test';

async function baseScenario(tool:Locator, date='2026-11-27'){
  await tool.getByRole('combobox',{name:'Establishment role',exact:true}).selectOption('initial_importer');
  await tool.getByRole('combobox',{name:'Assessment jurisdiction',exact:true}).selectOption('US');
  await tool.getByRole('combobox',{name:'Establishment country',exact:true}).selectOption('US');
  await tool.getByLabel('Activity date',{exact:true}).fill(date);
  await tool.getByRole('combobox',{name:'Device type',exact:true}).selectOption('ordinary_human_use_medical_device');
  await tool.getByRole('combobox',{name:'Is the device held or offered for commercial sale?',exact:true}).selectOption('true');
  await tool.getByRole('combobox',{name:'Is the activity solely internal or investigational?',exact:true}).selectOption('false');
  await tool.getByRole('combobox',{name:'Is this role explicitly disclosed in the evidence?',exact:true}).selectOption('true');
  await tool.getByRole('combobox',{name:'Does this scenario involve only this one role?',exact:true}).selectOption('true');
  await tool.getByRole('combobox',{name:'Exception review',exact:true}).selectOption('no_exception_identified_under_supplied_facts');
  await tool.getByRole('combobox',{name:'Is the device from a foreign manufacturer?',exact:true}).selectOption('true');
  await tool.getByRole('combobox',{name:'Is the actor a U.S. owner, consignee or recipient of the device?',exact:true}).selectOption('true');
  await tool.getByRole('combobox',{name:'Does the actor further marketing to the final seller or distributor to the user?',exact:true}).selectOption('true');
  await tool.getByRole('combobox',{name:'Does the actor repackage or change the container, wrapper or labeling?',exact:true}).selectOption('false');
  await tool.getByRole('combobox',{name:'Does the actor initiate or develop device specifications?',exact:true}).selectOption('false');
}

test('FDA scenario is optional, scoped and never fills in facts from URL filters',async({page})=>{
  await page.goto('/#/regulation?q=00801&country=US');
  const tool=page.getByRole('region',{name:'FDA device role screening'});
  await expect(tool.getByText(/Verified date only:.*2026-11-27/)).toContainText('2026-11-27');
  await expect(tool.getByRole('combobox',{name:'Assessment jurisdiction',exact:true})).toBeHidden();
  await tool.getByText('Open scenario screen',{exact:true}).click();
  for(const label of ['Assessment jurisdiction','Establishment country','Activity date','Device type','Establishment role','Exception review']){
    await expect(label==='Activity date'?tool.getByLabel(label,{exact:true}):tool.getByRole('combobox',{name:label,exact:true})).toHaveValue('');
  }
  await tool.getByRole('button',{name:'Screen this scenario'}).click();
  await expect(tool.getByRole('heading',{name:'Not assessed',exact:true})).toBeVisible();
  await expect(tool.getByRole('heading',{name:'Public sources'})).toHaveCount(0);
  await expect(tool.getByText(/does not assess Stago/)).toBeVisible();
  await expect(page).toHaveURL(/#\/regulation\?q=00801&country=US$/);
});

test('a narrow initial-importer scenario displays only conditional checks and exact sources',async({page})=>{
  await page.goto('/#/regulation');
  const tool=page.getByRole('region',{name:'FDA device role screening'});
  await tool.getByText('Open scenario screen',{exact:true}).click();
  await baseScenario(tool);
  await tool.getByRole('button',{name:'Screen this scenario'}).click();
  await expect(tool.getByRole('heading',{name:'Conditional screening result'})).toBeVisible();
  await expect(tool.getByText('Device listing information: Manufacturer information pathway')).toBeVisible();
  await expect(tool.getByText('A registration number is not FDA approval.',{exact:false})).toBeVisible();
  await expect(tool.getByRole('link',{name:/21 CFR § 807.20/})).toHaveAttribute('href',/\/on\/2026-11-27\/.*section-807.20$/);
  await expect(tool.getByRole('link',{name:/FDA device establishment registration and listing activity chart/})).toBeVisible();
  await tool.getByRole('combobox',{name:'Establishment role',exact:true}).selectOption('import_facilitator_only');
  await expect(tool.getByRole('heading',{name:'Conditional screening result'})).toHaveCount(0);
  await expect(tool.getByRole('combobox',{name:'Is this role explicitly disclosed in the evidence?',exact:true})).toHaveValue('');
  await expect(tool.getByRole('combobox',{name:'Is the device from a foreign manufacturer?',exact:true})).toHaveValue('');
  await tool.getByRole('button',{name:'Reset answers'}).click();
  await expect(tool.getByRole('combobox',{name:'Assessment jurisdiction',exact:true})).toHaveValue('');
  await expect(tool.getByRole('combobox',{name:'Establishment role',exact:true})).toHaveValue('');
});

test('mobile off-snapshot and changed package cases fail closed',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/regulation');
  const tool=page.getByRole('region',{name:'FDA device role screening'});
  await tool.getByText('Open scenario screen',{exact:true}).click();
  await baseScenario(tool,'2026-11-26');
  await tool.getByRole('button',{name:'Screen this scenario'}).click();
  await expect(tool.getByText('The requested date is outside the verified snapshot.')).toBeVisible();
  await expect(tool.getByRole('heading',{name:'Conditional screening result'})).toHaveCount(0);
  await tool.getByLabel('Activity date',{exact:true}).fill('2026-11-27');
  await tool.getByRole('combobox',{name:'Does the actor repackage or change the container, wrapper or labeling?',exact:true}).selectOption('true');
  await tool.getByRole('button',{name:'Screen this scenario'}).click();
  await expect(tool.getByRole('heading',{name:'Not assessed',exact:true})).toBeVisible();
  await expect(tool.getByRole('heading',{name:'Public sources'})).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.screenshot({path:'test-results/mobile-fda-pilot.png',fullPage:true});
});
