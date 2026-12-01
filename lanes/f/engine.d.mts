type Rule = {id: string; role: string; conditions: Record<string, boolean>};
type Check = {key: string; signal: 'potential_requirement' | 'manufacturer_information_path' | 'not_triggered_by_modeled_role_alone'; explanation: string};
type Citation = {source_id: string; title: string; locator: string; url: string; vintage: string};
export const dataset: {snapshotDate: string; schemaVersion: string; regulatory_rules: Rule[]};
export function screen(input: unknown): {
  status: 'conditional' | 'not_assessed';
  snapshotDate: string;
  missingInputs: string[];
  outsideModeledConditions: string[];
  checks: Check[];
  citations: Citation[];
  ruleId?: string;
  caveat?: string;
  disclaimer: string;
};
