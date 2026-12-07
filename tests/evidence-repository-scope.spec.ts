import {readFile} from 'node:fs/promises';
import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`published repository dates and access carry through downloads and source history at ${width}px`,async({page,context,baseURL})=>{
  await page.setViewportSize({width,height:900});
  const origin=new URL(baseURL!).origin,outside:string[]=[];
  await context.route('**/*',request=>{
    const url=new URL(request.request().url());
    if(url.origin===origin)return request.continue();
    outside.push(url.origin);return request.abort();
  });
  await page.goto('/#/evidence?country=US');
  const repo=page.getByRole('region',{name:'Evidence registers',exact:true});
  const filters=repo.getByRole('form',{name:'Published repository filters'});
  const list=repo.getByRole('region',{name:'Published findings',exact:true});
  const count=list.locator('output strong');
  await expect(count).not.toHaveText('0');
  const before=Number(await count.innerText());

  await filters.getByLabel('Record date from',{exact:true}).fill('2025-01-01');
  await filters.getByLabel('Record date through',{exact:true}).fill('2026-12-31');
  await filters.getByLabel('Source access',{exact:true}).selectOption('original-bytes');
  await filters.getByRole('button',{name:'Apply repository filters'}).press('Enter');
  await expect(page).toHaveURL(/country=US.*at-evidence-window-from=2025-01-01.*at-evidence-window-access=original-bytes/);
  await expect.poll(async()=>{const n=Number(await count.innerText());return n>0&&n<before;}).toBe(true);
  const filtered=Number(await count.innerText());
  expect(filtered).toBeGreaterThan(0);
  const scoped=page.url();
  const exportPanel=page.getByRole('region',{name:'Download evidence in view',exact:true});
  await expect(exportPanel.getByRole('status')).toContainText(String(filtered)+' ');
  const readDownload=async(trigger:()=>Promise<void>)=>{
    const download=page.waitForEvent('download');
    await trigger();
    return JSON.parse(await readFile((await (await download).path())!,'utf8'));
  };
  const receipt={recorded_date_from:'2025-01-01',recorded_date_through:'2026-12-31',source_access_method:'original-bytes'};
  const result=await readDownload(()=>exportPanel.getByRole('button',{name:'Download JSON'}).press('Enter'));
  expect(result.repository_filters).toEqual(receipt);
  const findingsTable=await readDownload(()=>list.getByRole('button',{name:'Export table JSON'}).press('Enter'));
  expect(findingsTable.filters.scope).toMatchObject(receipt);
  expect(findingsTable.row_count).toBe(filtered);
  expect(result.row_count).toBe(filtered);
  expect(new Set(result.rows.map((row:{source_access_method:string})=>row.source_access_method))).toEqual(new Set(['original-bytes']));
  expect(result.rows.every((row:{documented_date:string|null; evidence_route:string})=>
    !!row.documented_date&&row.documented_date.startsWith('20')&&!row.evidence_route.includes('at-evidence-window'))).toBe(true);

  const opener=list.getByRole('rowheader').getByRole('link').first();
  await opener.press('Enter');
  await expect(page).toHaveURL(/record=.*at-evidence-window-through=2026-12-31/);
  await page.goBack();
  await expect(page).toHaveURL(scoped);
  await expect(opener).toBeFocused();
  await expect(filters.getByLabel('Record date from')).toHaveValue('2025-01-01');
  await repo.getByRole('navigation',{name:'Evidence register view'}).getByRole('link',{name:'Published source records',exact:true}).press('Enter');
  await expect(filters.getByLabel('Source access')).toHaveValue('original-bytes');
  const sources=repo.getByRole('region',{name:'Published source records',exact:true});
  await expect(sources.getByRole('cell',{name:/Original bytes verified/}).first()).toBeVisible();
  await expect(sources.getByRole('cell',{name:/Official index|Reviewed first-party record/})).toHaveCount(0);
  const sourcesTable=await readDownload(()=>sources.getByRole('button',{name:'Export table JSON'}).press('Enter'));
  expect(sourcesTable.filters.scope).toMatchObject(receipt);
  expect(sourcesTable.row_count).toBeGreaterThan(0);
  expect(sourcesTable.row_count).toBe(Number(await sources.locator('output strong').innerText()));
  await repo.getByRole('link',{name:'Check source coverage gaps'}).press('Enter');
  await expect(repo.getByRole('region',{name:'Source coverage gaps',exact:true}).locator('output strong')).toHaveText('3');
  await repo.getByRole('link',{name:'Return to published source records'}).press('Enter');
  await expect(filters.getByLabel('Source access')).toHaveValue('original-bytes');
  await expect(filters.getByLabel('Record date through')).toHaveValue('2026-12-31');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
  expect(outside).toEqual([]);
});

test('bad date/access fragments remain blocked through Evidence navigation until explicitly reset',async({page})=>{
  for(const query of [
    'at-evidence-window-from=2025-02-29',
    'at-evidence-window-access=original-bytes&%61t-evidence-window-access=official-index',
    'at-evidence-window-from=2026-02-02&at-evidence-window-through=2026-02-01',
    'at-evidence-window-access=unlisted',
  ]){
    await page.goto('/#/evidence?'+query);
    const repo=page.getByRole('region',{name:'Evidence registers'});
    await expect(repo.getByRole('alert')).toContainText('No published records or downloads are shown.');
    await expect(repo.getByRole('region',{name:'Published findings',exact:true})).toHaveCount(0);
    const exportPanel=page.getByRole('region',{name:'Download evidence in view',exact:true});
    await expect(exportPanel.getByRole('button',{name:'Download JSON'})).toBeDisabled();
    await expect(exportPanel.getByRole('button',{name:'Download CSV'})).toBeDisabled();
    await repo.getByRole('link',{name:'Published source records',exact:true}).press('Enter');
    await expect(repo.getByRole('alert')).toContainText('No published records or downloads are shown.');
    await expect(repo.getByRole('region',{name:'Published source records',exact:true})).toHaveCount(0);
    await expect(exportPanel.getByRole('button',{name:'Download JSON'})).toBeDisabled();
  }
  await page.getByRole('link',{name:'Reset this Evidence link to show all published records'}).press('Enter');
  await expect(page).toHaveURL('/#/evidence');
  await expect(page.getByRole('region',{name:'Published findings',exact:true}).locator('output strong')).toHaveText('122');
});


test('explicit Evidence reset works during a hash transition without opening stale table links',async({page})=>{
  await page.goto('/#/evidence?at-evidence-window-access=unlisted');
  const repository=page.getByRole('region',{name:'Evidence registers',exact:true});
  const alert=repository.getByRole('alert');
  await expect(alert).toContainText('No published records or downloads are shown.');
  const reset=alert.getByRole('link',{name:'Reset this Evidence link to show all published records',exact:true});
  await expect(reset).toHaveAttribute('href','#/evidence');
  // Deterministically model the interval before a native hashchange updates React.
  const pending='/#/evidence?at-view=coverage&at-evidence-window-invalid=1';
  await page.evaluate(next=>history.replaceState(history.state,'',next),pending);
  await expect(page).toHaveURL(pending);
  await repository.getByRole('link',{name:'Published source records',exact:true}).press('Enter');
  await expect(page).toHaveURL(pending);
  await expect(page.getByRole('region',{name:'Download evidence in view',exact:true}).getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await reset.press('Enter');
  await expect(page).toHaveURL('/#/evidence');
  await expect(repository.getByRole('region',{name:'Published findings',exact:true}).locator('output strong')).toHaveText('122');
});

test('legacy Evidence links and fixed table controls preserve the fail-closed window until reset',async({page})=>{
  const repo=page.getByRole('region',{name:'Evidence registers',exact:true});
  await page.goto('/#evidence?country=US&at-evidence-window-from=2025-01-01');
  await expect(repo.getByRole('form',{name:'Published repository filters'}).getByLabel('Record date from')).toHaveValue('2025-01-01');
  await expect(repo.getByRole('region',{name:'Published findings',exact:true}).locator('output strong')).not.toHaveText('0');
  for(const [hash,name] of [
    ['#/evidence?at-view=coverage?at-evidence-window-from=2025-02-29','Source coverage gaps'],
    ['#evidence?at-view=held&junk','Held role leads'],
  ]){
    await page.goto('/'+hash);
    const table=repo.getByRole('region',{name,exact:true});
    await expect(repo.getByRole('alert')).toContainText('No published records or downloads are shown.');
    await table.getByLabel('Search this table',{exact:true}).fill('synthetic');
    await table.getByRole('button',{name:'Search table',exact:true}).press('Enter');
    await expect(page).toHaveURL(/at-evidence-window-invalid=1/);
    await expect(repo.getByRole('alert')).toContainText('No published records or downloads are shown.');
    await repo.getByRole('link',{name:'Published findings',exact:true}).press('Enter');
    await expect(repo.getByRole('region',{name:'Published findings',exact:true})).toHaveCount(0);
    await expect(page.getByRole('region',{name:'Download evidence in view',exact:true}).getByRole('button',{name:'Download JSON'})).toBeDisabled();
  }
});


test('invalid scope on a direct record has a reset without exposing evidence',async({page})=>{
  await page.goto('/#/evidence?record=synthetic&at-evidence-window-from=2025-02-29');
  await expect(page.getByRole('alert')).toContainText('No published records or downloads are shown.');
  await expect(page.getByRole('region',{name:'Download evidence in view'}).getByRole('button',{name:'Download JSON'})).toBeDisabled();
  await page.getByRole('link',{name:'Reset this Evidence link to show all published records'}).press('Enter');
  await expect(page).toHaveURL('/#/evidence');
  await expect(page.getByRole('region',{name:'Published findings',exact:true}).locator('output strong')).toHaveText('122');
});

test('an old Evidence link cannot remove a just-applied filter before the new view renders',async({page})=>{
  await page.goto('/#/evidence');
  const repo=page.getByRole('region',{name:'Evidence registers',exact:true});
  await repo.getByLabel('Source access',{exact:true}).selectOption('original-bytes');
  await repo.evaluate(element=>{
    const form=element.querySelector<HTMLFormElement>('form[aria-label="Published repository filters"]')!;
    const old=Array.from(element.querySelectorAll<HTMLAnchorElement>('nav a'))
      .find(a=>a.textContent?.trim()==='Published source records')!;
    form.requestSubmit();
    old.click();
  });
  await expect(page).toHaveURL('/#/evidence?at-evidence-window-access=original-bytes');
  await expect(repo.getByRole('region',{name:'Published findings',exact:true})).toBeVisible();
  await expect(repo.getByLabel('Source access',{exact:true})).toHaveValue('original-bytes');
});
