import {mdallSources} from './mdall-policy.ts';
import {insertSource} from './vn-equipment-insert-policy.ts';
import {orderCatalogueSource2024} from './catalogue-order-policy.ts';
import {decisionSource} from './decision-policy.ts';
import {udiRecords,udiId,udiUrl} from './udi-policy.ts';
import {marketSources} from './market-evidence.ts';
import {ownershipSources} from './ownership-history.ts';
// Exact source URLs curated for this candidate. Adding a source requires review.
export const sourcePolicy = new Map(Object.entries({
  "stago-group": "https://www.stago-uk.com/about-stago/stago-group/",
  "stago-ato": "https://www.stago.com/sites/default/files/2023-07/Stago-ATO-Press-Release.pdf#page=2",
  "stago-milestones": "https://www.stago.com/stago-group/key-figures/",
  "tcoag-subsidiaries": "https://www.tcoag.com/about-tcoag/location/subsidiaries/",
  "legifrance-17ve00250": "https://www.legifrance.gouv.fr/ceta/id/CETATEXT000036660243",
  "sec-trinity-2013": "https://www.sec.gov/Archives/edgar/data/888721/000119312514136374/d710080d20f.htm",
  "vn-annex-70516871": "https://vimda.moh.gov.vn/documents/10182/70498688/upload_00046786_1752121524173.pdf?fileId=70516871&version=1.0",
  "fda-k852848": "https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfpmn/pmn.cfm?ID=K852848",
  "stago-history-us": "https://www.stago-us.com/about-stago/stago-the-coagulation-company/stago-history/",
  "stago-rd": "https://www.stago.com/stago-group/stago-worldwide/research-development-centers/",
  "doc-de-na": "https://www.stago-us.com/sites/stago_us/files/2025-03/2025%20DSI%20Product%20Catalog%20-%20NA_PROM_24_0112.pdf",
  "vn-declaration-632785": "https://vimda.moh.gov.vn/van-ban-cong-bo?_vanbancongbo_WAR_trangthietbiyteportlet_hoSoId=707825&_vanbancongbo_WAR_trangthietbiyteportlet_vanBanId=632785&_vanbancongbo_WAR_trangthietbiyteportlet_jspPage=%2Fhtml%2Fttbyte%2Fportlet%2Fvanbancongbo%2Fxemhoso_tuybien.jsp&p_p_id=vanbancongbo_WAR_trangthietbiyteportlet&p_p_lifecycle=0",
  "doc-de-br": "https://www.stago-br.com/sites/stago_br/files/2024-08/Catalogue%20Stago%20EN%20New%20Charte%20Web_Anvisa_PTBR_2024.pdf",
  "doc-de-en": "https://www.stago.fr/sites/stago_fr/files/2023-01/Catalogue-Stago-EN-2022.pdf",
  "vn-declaration-651213": "https://vimda.moh.gov.vn/van-ban-cong-bo?_vanbancongbo_WAR_trangthietbiyteportlet_hoSoId=721082&_vanbancongbo_WAR_trangthietbiyteportlet_vanBanId=651213&_vanbancongbo_WAR_trangthietbiyteportlet_jspPage=%2Fhtml%2Fttbyte%2Fportlet%2Fvanbancongbo%2Fxemhoso_tuybien.jsp&p_p_id=vanbancongbo_WAR_trangthietbiyteportlet&p_p_lifecycle=0",
  "sd-aggregometer": "https://en.sd-innovation.fr/product_Agregometer.php",
  "fda-refusal-archive-2011-2013": "https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2011-2013.zip",
  "fda-refusal-archive-2024-present": "https://www.accessdata.fda.gov/scripts/importrefusals/downloads/Import_Refusal_2024-present.zip"
}));

for(const s of marketSources){if(sourcePolicy.has(s.id))throw Error('Duplicate reviewed market source: '+s.id);sourcePolicy.set(s.id,s.url);}

for(const s of ownershipSources){if(sourcePolicy.has(s.id))throw Error('Duplicate reviewed ownership source: '+s.id);sourcePolicy.set(s.id,s.url);}

for (const {di} of udiRecords) {
  const id=udiId(di);
  if(sourcePolicy.has(id))throw Error('Duplicate reviewed AccessGUDID source: '+id);
  sourcePolicy.set(id,udiUrl(di));
}

sourcePolicy.set(decisionSource.id,decisionSource.url);

sourcePolicy.set(orderCatalogueSource2024.id,orderCatalogueSource2024.url);

sourcePolicy.set(insertSource.id,insertSource.url);

for(const s of mdallSources){if(sourcePolicy.has(s.id))throw Error('Duplicate reviewed MDALL source: '+s.id);sourcePolicy.set(s.id,s.url);}
