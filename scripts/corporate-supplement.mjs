// Bounded, rights-reviewed factual projections. No document media or verbatim text.
export const corporateSources = {
  'stago-milestones': {
    title:'Stago group milestones', publisher:'Stago',
    url:'https://www.stago.com/stago-group/key-figures/', accessMethod:'first-party-record',
  },
  'tcoag-subsidiaries': {
    title:'Tcoag subsidiaries directory', publisher:'Tcoag',
    url:'https://www.tcoag.com/about-tcoag/location/subsidiaries/', accessMethod:'first-party-record',
  },
  'legifrance-17ve00250': {
    title:'Versailles Administrative Court of Appeal, case 17VE00250', publisher:'Légifrance',
    url:'https://www.legifrance.gouv.fr/ceta/id/CETATEXT000036660243', accessMethod:'official-index',
  }
};
export const corporateSupplement = [
  ['org-stago-fr','Diagnostica Stago S.A.S.: group-listed entity','group-affiliation','FR',null,'stago-group','Group companies','Diagnostica Stago',
    'Stago includes Diagnostica Stago in its group company list.',
    'The group list does not identify the direct legal parent, equity percentage or effective dates.'],
  ['org-tcoag-de','Tcoag Deutschland GmbH: listed subsidiary','subsidiary','DE',null,'tcoag-subsidiaries','Germany, subsidiaries directory','Germany',
    'Tcoag lists Tcoag Deutschland GmbH as a subsidiary in Lemgo. Stago includes Tcoag in its own group company list.',
    'This first-party directory does not establish the legal parent, equity share or effective start date.'],
  ['org-tcoag-ie','Tcoag Ireland Limited: group company formed','group-affiliation','IE','2010','stago-milestones','Milestones, 2010','2010',
    'Stago dates the formation of Tcoag Ireland Limited to 2010, after buying Trinity Biotech’s coagulation business.',
    'The date is reported at year precision; does not establish the present direct legal parent or ownership percentage.'],
  ['org-stago-instruments-merger','Stago Instruments absorbed by Diagnostica Stago','merger','FR','2007-04-30','legifrance-17ve00250','Case 17VE00250, paragraph 1','17VE00250',
    'The court recorded that Diagnostica Stago absorbed Stago Instruments on April 30, 2007, with retroactive effect from January 1, 2007.',
    'Dates refer to the merger described by the court, not current ownership or a product or trading relationship.'],
];
