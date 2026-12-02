import {test,expect} from '@playwright/test';

test('exact FDA named-model review is readable in-app at 320px, with keyboard return and Back',async({page,context})=>{
  const outbound:string[]=[];
  const local:string[]=[];
  await context.route('**/*',r=>{
    const url=new URL(r.request().url());
    if(url.hostname==='127.0.0.1'){local.push(url.pathname);return r.continue();}
    outbound.push(url.href);return r.abort();
  });
  await page.setViewportSize({width:320,height:840});
  await page.goto('/#/products?q=K212183&country=US');
  const matching=page.getByRole('link',{name:/STA R Max 3, STA Compact Max 3/});
  await expect(matching).toHaveCount(1);
  await matching.focus();
  await matching.press('Enter');
  await expect(page).toHaveURL(/record=fda-decision-jpa-k212183$/);
  const detail=page.getByRole('article',{name:'STA R Max 3, STA Compact Max 3'});
  await expect(detail).toBeFocused();
  const panel=detail.getByRole('region',{name:'FDA review: named analyzer'});
  await expect(panel).toContainText('STA R Max 3 (K212183) as a compatible analyzer in that review');
  await expect(panel).toContainText('STA Compact Max 3. That model is not named in the scoped review item; this does not establish compatibility or incompatibility for it.');
  const supporting=panel.getByText('Read K260214 review evidence in app',{exact:true});
  await supporting.focus();
  await supporting.press('Enter');
  await expect(panel).toContainText('supporting review evidence for this detail, not a separate finding');
  await expect(panel).toContainText('K260214 · page 1 · section II, item 3');
  await expect(panel).toContainText('K260214 decision date');
  await expect(panel.locator('time[datetime="2026-09-24"]')).toBeVisible();
  await expect(panel.locator('time[datetime="2023-06-07"]')).toBeVisible();
  await expect(panel.locator('time[datetime="2026-11-30"]')).toHaveCount(2);
  await expect(panel).toContainText('No effective date is inferred.');
  const audit=panel.getByRole('link',{name:'Open original FDA review, page 1 (new tab)'});
  await expect(audit).toHaveAttribute('href','https://www.accessdata.fda.gov/cdrh_docs/reviews/K260214.pdf#page=1');
  await expect(audit).toHaveAttribute('target','_blank');
  await panel.getByText('Show review PDF fingerprint').click();
  await expect(panel.locator('code')).toHaveText('2c9019fa188e8f377fcd54bb2ec30f63b99b7c25eeca3064f0aa94790c814235');
  await expect(panel.getByText('PDF file metadata, modified')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const backToFacts=panel.getByRole('button',{name:'Return to K212183 decision facts'});
  await backToFacts.focus();
  await backToFacts.press('Enter');
  await expect(audit).toBeHidden();
  await expect(detail.getByRole('heading',{name:'FDA decision facts in app'})).toBeFocused();
  await expect(page.getByLabel('Evidence jurisdiction')).toHaveValue('US');
  await page.goBack();
  await expect(page).toHaveURL(/#\/products\?q=K212183&country=US$/);
  await expect(matching).toBeFocused();
  await expect(panel).toHaveCount(0);

  expect(outbound).toEqual([]);
  expect(local.some(p=>/\.(pdf|html|zip)$|runtime\.json/.test(p))).toBeFalsy();
  const bundle=local.find(p=>p.startsWith('/assets/')&&p.endsWith('.js'));
  expect(bundle).toBeTruthy();
  const js=await (await page.request.get(bundle!)).text();
  expect(js).toContain('2c9019fa188e8f377fcd54bb2ec30f63b99b7c25eeca3064f0aa94790c814235');
  expect(js).not.toMatch(/%PDF-|shared_decision_model_not_named_in_review_item|e5e95d81f08d7b56a548c310f779aca905616979293586423a4021919ea8f24e|529b340d97157aa9beef9d5e9e7673b598bddd1a29005b7cea403871130187ba/);
});

test('no standalone K260214 record or attachment to other FDA decision or a mismatched scope',async({page})=>{
  const section=page.getByRole('region',{name:'FDA review: named analyzer'});
  await page.goto('/#/products?q=K260214&country=US');
  await expect(page.getByRole('heading',{name:'Findings you can verify'})).toBeVisible();
  await expect(page.getByRole('link',{name:/STA Liquid Anti-Xa/})).toHaveCount(0);
  await expect(section).toHaveCount(0);

  await page.goto('/#/products?q=K082248&country=US&record=fda-decision-jpa-k082248');
  await expect(page.getByRole('region',{name:'FDA decision facts in app'})).toBeVisible();
  await expect(section).toHaveCount(0);

  await page.goto('/#/products?q=K212183&country=FR&record=fda-decision-jpa-k212183');
  await expect(page.getByRole('region',{name:'FDA decision facts in app'})).toHaveCount(0);
  await expect(section).toHaveCount(0);
});
