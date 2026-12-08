import {expect,test} from '@playwright/test';

test('Brazil source rows and exact controls remain separate at 320px without outbound fetches',async({page,context})=>{
  const requests:string[]=[];
  const outbound:string[]=[];
  await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1'){requests.push(url.pathname);return route.continue();}
    outbound.push(url.href);return route.abort();
  });
  await page.setViewportSize({width:320,height:850});
  await page.goto('/#/products?q=STA+Compact+Max');
  const brazil=page.getByRole('region',{name:'Brazil supporting equipment evidence'});
  const canada=page.getByRole('region',{name:'Canada equipment source companions'});
  const rows=brazil.getByRole('region',{name:'Reviewed Anvisa registration rows'});
  const controls=brazil.getByRole('region',{name:'Checked exact commercial labels'});
  const entry=page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Brazil supporting equipment evidence'});
  const canadaEntry=page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Canada equipment source companions'});
  const search=page.getByRole('search');
  const q=search.getByLabel('Search published evidence');
  const country=search.getByLabel('Evidence jurisdiction');
  await expect(entry).toHaveAttribute('href','#/products?q=STA+Compact+Max&country=BR');
  await expect(canadaEntry).toBeVisible();
  await expect(rows).toHaveCount(0);
  await entry.focus();
  await entry.press('Enter');
  await expect(page).toHaveURL(/#\/products\?q=STA\+Compact\+Max&country=BR$/);
  await expect(country).toHaveValue('BR');
  await expect(q).toHaveValue('STA Compact Max');
  await expect(canada).toHaveCount(0);
  await expect(rows.getByRole('article')).toHaveCount(2);
  const older=rows.getByRole('article',{name:'FAMÍLIA STA COMPACT MAX · registration 80102511327'});
  const newer=rows.getByRole('article',{name:'FAMILIA STA COMPACT MAX® · registration 81457600070'});
  await expect(older).toContainText('VR MEDICAL IMPORTADORA E DISTRIBUIDORA DE PRODUTOS MÉDICOS LTDA');
  await expect(older.locator('time')).toHaveAttribute('datetime','2014-11-03');
  await expect(older).toContainText('03/11/2014');
  await expect(older).toContainText('CSV physical line 63875');
  await expect(newer).toContainText('STAGO BRASIL COMERCIO, IMPORTAÇÃO E EXPORTAÇÃO DE PRODUTOS DIAGNOSTICOS LTDA');
  await expect(newer.locator('time')).toHaveAttribute('datetime','2025-02-17');
  await expect(newer).toContainText('DIAGNOSTICA STAGO S.A.S');
  await expect(newer).toContainText('Legal manufacturer country as filedFRANÇA');
  await expect(brazil).toContainText('not included in published findings, totals or downloads');
  await expect(brazil).toContainText('2026-12-02 00:59:24 UTC');
  await expect(brazil).toContainText('11/30/2026 19:00:00 (month/day/year; timezone not stated)');
  await expect(brazil).toContainText('do not establish current authorization');
  await expect(brazil.getByText('Anvisa — Produtos para Saúde Registrados no Brasil', {exact:false})).toBeVisible();
  await expect(controls).toHaveCount(0);
  const audit=brazil.getByText('Audit source files and snapshot coverage');
  await audit.focus();
  await audit.press('Enter');
  await expect(brazil).toContainText('116,957 parsed data rows');
  await expect(brazil).toContainText('Malformed physical line 49562 was excluded without repair');
  await expect(brazil).toContainText('dataset-specific licence version was not verified');
  await expect(brazil.getByRole('link',{name:/Open Anvisa source CSV/})).toHaveAttribute('href',/^https:\/\/dados\.anvisa\.gov\.br\//);
  await expect(brazil.getByRole('link',{name:/Open Anvisa field dictionary/})).toHaveAttribute('href',/\.pdf#page=5$/);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);

  await page.goBack();
  await expect(page).toHaveURL(/#\/products\?q=STA\+Compact\+Max$/);
  await expect(q).toHaveValue('STA Compact Max');
  await expect(country).toHaveValue('');
  await expect(entry).toBeVisible();
  await expect(rows).toHaveCount(0);
  await page.goForward();
  await expect(rows.getByRole('article')).toHaveCount(2);

  const query=async(text:string)=>{
    await q.fill(text);
    await search.getByRole('button',{name:'Search',exact:true}).click();
  };
  await query('');
  await expect(rows.getByRole('article')).toHaveCount(12);
  await expect(controls.getByRole('listitem')).toHaveCount(2);
  await query('81457600063');
  await expect(rows.getByRole('article')).toHaveCount(1);
  await expect(rows.getByRole('article',{name:'STA R MAX · registration 81457600063'})).toContainText('27/01/2025');
  await query('STA R MAX 3');
  await expect(rows.getByRole('article')).toHaveCount(0);
  await expect(rows).toContainText('No supporting Brazil equipment rows match this search.');
  await expect(controls.getByRole('listitem')).toHaveCount(1);
  await expect(controls).toContainText('STA R MAX 3 · 0 parsed rows matched.');
  await expect(controls).toContainText('commercial-name field only');
  await query('Max 3');
  await expect(rows.getByRole('article')).toHaveCount(0);
  await expect(controls).toHaveCount(0);
  await query('812253');
  await expect(rows.getByRole('article')).toHaveCount(0);
  await expect(controls).toHaveCount(0);

  expect(outbound).toEqual([]);
  expect(requests.some(path=>/\.pdf$|\.csv$|runtime\.json/.test(path))).toBeFalsy();
  const bundle=requests.find(path=>path.startsWith('/assets/')&&path.endsWith('.js'));
  expect(bundle).toBeTruthy();
  const script=await (await page.request.get(bundle!)).text();
  expect(script).not.toMatch(/CLASSE_RISCO|CNPJ_DETENTOR|NUMERO_PROCESSO|VALIDADE_REGISTRO_CADASTRO|catalogueMetadataHttpStatus|f211416c959c5d466389dc709b27d51f180428b5883d8c89180207054c68c3bc/);
});

test('Brazil and Canada stay distinct and Brazil stays out of canonical exports',async({page})=>{
  const brazil=page.getByRole('region',{name:'Brazil supporting equipment evidence'});
  const canada=page.getByRole('region',{name:'Canada equipment source companions'});
  await page.goto('/#/products?q=STA+Compact+Max');
  await page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Canada equipment source companions'}).click();
  await expect(canada.getByRole('article')).toHaveCount(2);
  await expect(brazil).toHaveCount(0);
  await page.goBack();
  await page.getByRole('region',{name:'Equipment records by regulator'}).getByRole('link',{name:'View Brazil supporting equipment evidence'}).click();
  await expect(brazil.getByRole('article')).toHaveCount(2);
  await expect(canada).toHaveCount(0);
  await expect(page.getByText('0 records in view',{exact:true})).toBeVisible();
  for(const path of ['/products?country=BR&record=anvisa-equipment-81457600063','/products?country=US',
    '/evidence?country=BR','/partners?country=BR','/organization?country=BR','/trade?country=BR']){
    await page.goto('/#'+path);
    await expect(page.getByRole('heading',{name:/Findings you can verify|Public evidence records/})).toBeVisible();
    await expect(brazil).toHaveCount(0);
    // Global investigation options are navigation controls, not evidence records.
    await expect(page.locator('main').getByText('81457600063')).toHaveCount(0);
    if(path.startsWith('/evidence')){
      await expect(page.getByRole('button',{name:'Download CSV'})).toBeDisabled();
      await expect(page.getByRole('button',{name:'Download JSON'})).toBeDisabled();
    }
  }
});

test('exact Tcoag row opens its dated Anvisa source at phone width, without matching a different market',async({page})=>{
  await page.setViewportSize({width:320,height:880});
  await page.goto('/#/products?q=81457600059&country=BR');
  const panel=page.getByRole('region',{name:'Brazil supporting equipment evidence'});
  const records=panel.getByRole('region',{name:'Reviewed Anvisa registration rows'});
  const row=records.getByRole('article',{name:'INSTRUMENTO DE HEMOSTASIA - DT 100 · registration 81457600059',exact:true});
  await expect(records.getByRole('article')).toHaveCount(1);
  await expect(row).toContainText('TCOAG IRELAND LTD');
  await expect(row).toContainText('STAGO BRASIL');
  await expect(row).toContainText('CSV physical line 114096');
  await expect(row).toContainText('snapshot captured 2026-12-08 UTC');
  await expect(row.locator('time')).toHaveAttribute('datetime','2024-01-15');
  await expect(page.getByRole('region',{name:'Brazil · ANVISA register'}).locator('[data-analytical-row]')).toHaveCount(1);
  await page.goto('/#/products?q=81457600059&country=CA');
  await expect(page.getByRole('region',{name:'Equipment records by regulator'})).toBeVisible();
  await expect(panel).toHaveCount(0);
});
