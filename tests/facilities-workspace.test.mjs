import {test} from 'node:test';
import assert from 'node:assert/strict';
import {facilitiesAtlasEvidenceHref,facilityCompanionHref,facilitiesWorkspaceHref,keepFacilitiesWorkspace,readsFacilitiesWorkspace} from '../src/facilities-workspace.ts';

test('Facilities view is an exact Organization presentation selector, not a topic',()=>{
  assert.equal(readsFacilitiesWorkspace('#/organization?country=US&org-view=facilities'),true);
  for(const wrong of ['#/facilities','#/trade?org-view=facilities','#/organization?org-view=facilities&org-view=facilities','#/organization?org-view=FACILITIES','#/organization?org-view=facilities?q=2245451'])assert.equal(readsFacilitiesWorkspace(wrong),false,wrong);
  const route={page:'trade',q:'2245451',jurisdiction:'US',record:'outside'};
  assert.equal(facilitiesWorkspaceHref(route,'DE'),'#/organization?q=2245451&country=US&geo=DE&org-view=facilities');
  assert.equal(keepFacilitiesWorkspace('#/trade?q=2245451',true),'#/trade?q=2245451');
  assert.equal(keepFacilitiesWorkspace('#/organization?country=US',false),'#/organization?country=US');
});

test('Atlas presentation retains only a selected exact ordinary facility route',()=>{
 const exact='#/organization?country=US&record=fda-facility-3003943960&geo=DE&at-atlas-view=workspace';
 assert.equal(facilitiesAtlasEvidenceHref(exact),exact+'&org-view=facilities');
 for(const no of ['#/organization?country=FR&q=30515140900078','#/organization?country=US&record=fda-facility-9999999999','#/organization?country=CA&record=fda-facility-3003943960','#/organization?country=US&record=fda-facility-3003943960&record=other','#/trade?country=US&record=fda-facility-3003943960'])assert.equal(facilitiesAtlasEvidenceHref(no),no,no);
});

test('same-owner FDA companion retains visual geography, not a different marker',()=>{
 const target={page:'organization',q:'',jurisdiction:'US',record:'fda-facility-2245451'};
 const from='#/organization?country=US&record=fda-facility-3001573851&geo=FR&org-view=facilities&at-atlas-address=fda-facility-3001573851&at-atlas-view=workspace';
 assert.equal(facilityCompanionHref(target,from),'#/organization?country=US&record=fda-facility-2245451&geo=FR&org-view=facilities');
});
