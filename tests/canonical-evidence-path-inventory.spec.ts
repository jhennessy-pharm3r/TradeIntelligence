import {expect,test} from '@playwright/test';
import {parseRoute} from '../src/model';
import {representativePaths} from './support/canonical-evidence-paths.mjs';

const accessLabels:Record<string,string>={
  'original-bytes':'Original bytes checked and hashed',
  'official-index':'Official indexed record; direct-file download not verified',
  'first-party-record':'First-party record; no original byte hash in this release',
};

for(const entry of representativePaths){
  test('canonical evidence path: '+entry.id,async({page,context})=>{
    const outbound:string[]=[], local:string[]=[];
    await context.route('**/*',request=>{
      const u=new URL(request.request().url());
      if(u.hostname==='127.0.0.1'){local.push(u.pathname);return request.continue();}
      outbound.push(u.href);return request.abort();
    });
    await page.setViewportSize({width:320,height:880});
    await page.goto('/'+entry.entryRoute);
    const initial=parseRoute(entry.entryRoute);
    const form=page.getByRole('search');
    const query=form.getByLabel('Search published evidence');
    const jurisdiction=form.getByLabel('Evidence jurisdiction');
    const ledger=page.getByRole('region',{name:initial.page==='evidence'?'Public evidence records':'Findings you can verify',exact:true});
    const opener=ledger.locator(`a[data-finding-opener="finding:${entry.claimId}"]`);
    await expect(opener).toHaveAttribute('href',entry.recordRoute);
    await expect(query).toHaveValue(initial.q);
    await expect(jurisdiction).toHaveValue(initial.jurisdiction);
    await context.setOffline(true);
    await opener.focus();
    await opener.press('Enter');
    expect(new URL(page.url()).hash).toBe(entry.recordRoute);

    const detail=page.getByRole('article',{name:entry.claim.title,exact:true});
    await expect(detail).toBeFocused();
    const fieldValue=(value:string)=>detail.getByText(value,{exact:true}).and(detail.locator('dd'));
    await expect(fieldValue(entry.source.publisher)).toBeVisible();
    await expect(fieldValue(entry.claim.locator)).toBeVisible();
    await expect(fieldValue(entry.source.retrievedAt)).toBeVisible();
    const dateLabel=detail.getByText(entry.dateField,{exact:true}).and(detail.locator('dt'));
    await expect(dateLabel.locator('xpath=following-sibling::dd[1]')).toHaveText(entry.dateValue);
    if(entry.readerHeading)await expect(detail.getByRole('heading',{name:entry.readerHeading,exact:true})).toBeVisible();
    await expect(detail).toContainText(entry.claim.limit);
    const access=entry.claim.catalogueScope?'Original PDF checked and hashed':accessLabels[entry.source.accessMethod];
    await expect(fieldValue(access)).toBeVisible();
    const audit=detail.getByRole('link',{name:'Open original source (new tab)',exact:true});
    await expect(audit).toHaveAttribute('href',entry.source.url);
    await expect(audit).toHaveAttribute('target','_blank');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

    await page.goBack();
    expect(new URL(page.url()).hash).toBe(entry.entryRoute);
    await expect(opener).toBeFocused();
    await expect(query).toHaveValue(initial.q);
    await expect(jurisdiction).toHaveValue(initial.jurisdiction);
    await expect(detail).toHaveCount(0);
    expect(context.pages()).toHaveLength(1);
    expect(outbound).toEqual([]);
    expect(local.every(p=>p==='/'||p==='/data/release.json'||/^\/assets\/index-[\w-]+\.(?:css|js)$/.test(p))).toBe(true);
  });
}
