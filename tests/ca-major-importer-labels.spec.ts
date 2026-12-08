import {expect,test} from '@playwright/test';

for(const width of [320,1440])test(`Canadian category labels keep exact year and width at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 await page.goto('/#/trade?country=CA&q=9027300090&at-ca-cid-report=national-10&at-ca-cid-year=2020');
 const panel=page.getByRole('region',{name:'Canadian major-importer listings',exact:true});
 await expect(panel.getByText('Spectrometers and spectrographs using optical radiations (UV, visible, IR)',{exact:true})).toBeVisible();
 await panel.getByText('Original files checked for this view',{exact:true}).click();
 await expect(panel.getByRole('link',{name:'2020 official category dictionary'})).toHaveAttribute('href',/hs10description2020\.csv$/);
 await page.goto('/#/trade?country=CA&q=9027800090&at-ca-cid-report=national-10&at-ca-cid-year=2021');
 await expect(panel.getByText('Not in the annual dictionary',{exact:true})).toBeVisible();
 await expect(panel.getByText('1 of 1 rows match')).toBeVisible();
 await page.goto('/#/trade?country=CA&q=Nauru&at-ca-cid-report=national-countries&at-ca-cid-year=2016');
 await expect(panel.getByText('1 of 1 rows match')).toBeVisible();
 await expect(panel.getByRole('columnheader',{name:'Category as named by ISED'})).toHaveCount(0);
});

test('other report matches are suggestions, not broadened results',async({page})=>{
 await page.goto('/#/trade?country=CA&q=Nauru&at-ca-cid-report=reported-origin&at-ca-cid-year=2016');
 const panel=page.getByRole('region',{name:'Canadian major-importer listings',exact:true});
 await expect(panel.getByText(/0 of \d+ rows match/)).toBeVisible();
 await expect(panel.getByRole('button',{name:'Export table JSON'})).toBeDisabled();
 const suggestion=panel.getByRole('complementary',{name:'Matches in other Canadian reports'})
   .getByRole('link',{name:'All categories · by reported country',exact:true});
 await expect(suggestion).toHaveAttribute('href',/at-ca-cid-year=2016.*at-ca-cid-report=national-countries/);
 await suggestion.press('Enter');
 await expect(panel.getByText('1 of 1 rows match')).toBeVisible();
 await page.goBack();
 await expect(suggestion).toBeVisible();
 await expect(panel.getByRole('button',{name:'Export table JSON'})).toBeDisabled();
});

test('2022 category guidance opens exact separate year/code evidence',async({page})=>{
 await page.goto('/#/trade?country=CA&q=382200&at-ca-cid-report=reported-origin&at-ca-cid-year=2021');
 const panel=page.getByRole('region',{name:'Canadian major-importer listings',exact:true});
 await expect(panel.getByText('1 of 1 rows match')).toBeVisible();
 await expect(panel.getByRole('link',{name:/Original ISED list for 2021 · 382200 · row 50080/})).toBeVisible();
 await panel.getByText('Why some Canadian codes changed in 2022',{exact:true}).click();
 await expect(panel.getByText(/only partial overlap/)).toBeVisible();
 const related=panel.getByRole('link',{name:'2023 · 382219',exact:true});
 await related.press('Enter');
 await expect(panel.getByRole('link',{name:/Original ISED list for 2023 · 382219 · row 50503/})).toBeVisible();
 await expect(panel.getByRole('link',{name:/Original ISED list for 2021 · 382200/})).toHaveCount(0);
 await page.goBack();
 await expect(panel.getByRole('link',{name:/Original ISED list for 2021 · 382200 · row 50080/})).toBeVisible();
});
