import { brands, priorities, states, type Plan } from './model';
import { sampleCounts } from './samples';

export const lists = ['Setup','Project','Team','Stages','Milestones','Work','News'] as const;
export type List = typeof lists[number];
export interface Field {
  name: string; type: 'Text'|'Note'|'DateTime'|'Number'|'Boolean'|'User'|'Lookup'|'Choice';
  required: boolean; indexed?: boolean; unique?: boolean; target?: List; choices?: readonly string[];
  day?: boolean; hiddenInView?: boolean;
}
const field = (name: string, type: Field['type'], required = true, extra: Partial<Field> = {}): Field =>
  ({name, type, required, ...extra});
const choice = (name: string, choices: readonly string[]): Field => field(name,'Choice',true,{choices});
const day = (name: string, indexed = false, required = true): Field => field(name,'DateTime',required,{day:true,indexed});
const lookup = (name: string, target: List, required = false): Field => field(name,'Lookup',required,{target,indexed:true});
const columns: Record<List, Field[]> = {
  Setup: [
    field('SchemaVersion','Number'),field('SeedVersion','Number'),choice('State',['Preparing','Failed','Ready']),
    field('RunId','Text',false),field('LeaseUntil','DateTime',false),field('Step','Text',false),
    field('SetupInput','Note',false,{hiddenInView:true}),field('IncludeNews','Boolean')
  ],
  Project: [day('StartDay'),day('EndDay'),field('Mission','Note'),field('Context','Note',false),choice('Brand',brands),field('NewsEnabled','Boolean')],
  Team: [field('Person','User',true,{indexed:true}),field('Active','Boolean')],
  Stages: [field('Position','Number')],
  Milestones: [day('TargetDay',true),field('Detail','Note',false),choice('State',states)],
  Work: [
    field('Details','Note',false),choice('Priority',priorities),lookup('Owner','Team'),lookup('Stage','Stages',true),
    day('DueDay',true,false),field('Label','Text',false),lookup('Milestone','Milestones'),
    field('Blocked','Boolean'),field('BlockReason','Text',false)
  ],
  News: [field('Body','Note'),field('PublishedAt','DateTime',true,{indexed:true})]
};
export const title = (name: List): string => `Momentum ${name==='News'?'Announcements':name}`;
export const selected = (news: boolean): List[] => lists.filter(n => news || n !== 'News');
export const fields = (list: List): Field[] => [
  field('Key','Text',true,{unique:true,indexed:true,hiddenInView:true}), ...columns[list]
];
export const wire = (f: Field): string => f.target || f.type === 'User' ? `${f.name}Id` : f.name;
export function inventory(plan: Plan): {names: List[]; count: number; indexes: number; rows: number; units: number} {
  const names = selected(plan.news);
  const all = names.flatMap(fields);
  const extras=plan.samples ? sampleCounts.tasks+(plan.samples.announcements?sampleCounts.announcements:0) : 0;
  const rows = 1 + plan.people.length + plan.stages.length + plan.dates.length + extras;
  return {names,count:all.length,indexes:all.filter(f => f.indexed).length,rows,units:names.length*2 + all.length + rows + 3};
}
export function fieldXml(f: Field, ids: Partial<Record<List,string>>): string {
  const attributes = [`Type="${f.type}"`, `Name="${f.name}"`, `StaticName="${f.name}"`, `DisplayName="${f.name}"`,
    `Required="${f.required ? 'TRUE' : 'FALSE'}"`];
  if (f.target) {
    const id = ids[f.target];
    if (!id || !/^[a-f0-9-]{36}$/i.test(id)) throw new Error(`Missing parent list ${f.target}.`);
    attributes.push(`List="{${id}}" ShowField="Title" RelationshipDeleteBehavior="Restrict"`);
  }
  if (f.indexed) attributes.push('Indexed="TRUE"');
  if (f.unique) attributes.push('EnforceUniqueValues="TRUE" MaxLength="100"');
  if (f.type === 'User') attributes.push('List="UserInfo" ShowField="Title" UserSelectionMode="PeopleOnly" Mult="FALSE"');
  if (f.type === 'Note') attributes.push('RichText="FALSE"');
  if (f.type === 'DateTime') attributes.push(`Format="${f.day ? 'DateOnly' : 'DateTime'}"`);
  if (f.type === 'Number') attributes.push('Decimals="0" Min="1"');
  const choices = f.choices ? `<CHOICES>${f.choices.map(c=>`<CHOICE>${c}</CHOICE>`).join('')}</CHOICES>` : '';
  return `<Field ${attributes.join(' ')}>${choices}</Field>`;
}
