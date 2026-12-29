import { ListKey, text } from '../core/contracts';
import { Records, rows } from './domain';

export const navigation = [['home', 'Depot desk'], ['company', 'Company home'], ['manual', 'Field manual'], ['rota', 'My rota'], ['people', 'Duty contacts'], ['help', 'HR & IT help']] as const;
export const shortcuts = [['return-control', 'Return control'], ['my-tools', 'My Tools'], ['hr', 'HR self-service'], ['newsroom', 'News'], ['events', 'Events'], ['lunch', 'Lunch']] as const;
export const baseLists: readonly ListKey[] = ['Settings', 'Depots', 'UserPreferences'];
const returns: readonly ListKey[] = ['ReturnSnapshots', 'ReturnExceptions', 'ReceiptCandidates', 'HandoverMatches'];
const news: readonly ListKey[] = ['Articles', 'ArticleSections', 'UserSelections'];
export function routeLists(route: string): readonly ListKey[] {
  let lists: readonly ListKey[];
  if (route === 'home') lists = ['ReturnOrders', 'Contacts', 'Rota', 'EmployeeSamples', 'Notices', ...returns, 'Tools', 'Articles', 'UserSelections', 'Events', 'Dining', 'Menus', 'ShareCloses', 'LeavePlans'];
  else if (['company', 'depots'].includes(route)) lists = ['ReturnOrders', 'Contacts'];
  else if (['manual', 'returns'].includes(route) || route.startsWith('slip-')) lists = ['ReturnOrders', 'Contacts', 'PreparedSlips'];
  else if (['newsroom', 'news-reports', 'news-bulletins'].includes(route)) lists = ['Articles', 'UserSelections'];
  else if (route === 'handover' || route === 'ceo-letter' || route.startsWith('news')) lists = news;
  else if (route === 'rota') lists = ['Rota', 'EmployeeSamples', 'Events'];
  else if (route === 'notice' || route === 'yard-bulletin') lists = ['Notices', 'Contacts', 'Events', 'UserSelections'];
  else if (route === 'equipment') lists = ['EquipmentIssues'];
  else if (route === 'return-control' || route.startsWith('match-')) lists = [...returns, 'Events'];
  else if (route === 'my-tools') lists = ['Tools', 'UserSelections'];
  else if (route.startsWith('events') || route.startsWith('event-') || ['north-brief', 'quay-brief', 'counter-roundtable', 'relief-induction', 'count-in', 'printer-hour', 'allowance-desk', 'handover-lab', 'vendor-window', 'case-library', 'close-board'].includes(route)) lists = ['Events', 'UserSelections'];
  else if (['hr', 'leave', 'pay-benefits', 'my-pay'].includes(route)) lists = ['EmployeeSamples', 'LeavePlans'];
  else if (route === 'lunch') lists = ['Dining', 'Menus'];
  else if (route === 'share-price') lists = ['ShareCloses'];
  else if (route === 'people' || route.startsWith('person-')) lists = ['Contacts', 'Events'];
  else if (route === 'help' || route.startsWith('desk-')) lists = ['ServiceDesks', 'HelpNotes'];
  else if (['profile', 'preferences'].includes(route)) lists = ['Tools', 'Events', 'UserSelections'];
  else if (route === 'data') lists = ['Setup'];
  else if (route === 'search') lists = ['Articles', 'ArticleSections', 'Contacts', 'Events', 'Tools', 'Notices', 'ServiceDesks', 'ReturnOrders'];
  else lists = ['Events'];
  return Array.from(new Set([...baseLists, ...lists]));
}
export const allLists: readonly ListKey[] = ['Settings', 'Depots', 'Contacts', 'ReturnOrders', 'Rota', 'Notices', 'ReturnSnapshots', 'ReturnExceptions', 'ReceiptCandidates', 'HandoverMatches', 'EquipmentIssues', 'Articles', 'ArticleSections', 'Events', 'Tools', 'Dining', 'Menus', 'EmployeeSamples', 'PayStatements', 'ServiceDesks', 'UserPreferences', 'UserSelections', 'LeavePlans', 'HelpNotes', 'PreparedSlips', 'ShareCloses', 'Setup'];
export const knownRoute = (route: string): boolean => /^[a-z0-9][a-z0-9-]*$/.test(route) && !route.includes('--');
export const personAliases: Readonly<Record<string, string>> = { 'person-1': 'imani-cole', 'person-2': 'jon-bell' };
export const deskAliases: Readonly<Record<string, string>> = { 'desk-1': 'shift-time', 'desk-2': 'shared-station' };
const titles: Readonly<Record<string, string>> = {
  home: 'Depot desk', company: 'Company home', depots: 'Change depot', manual: 'Service manual', returns: 'Loan kit returns',
  handover: 'Case handover standard', rota: 'My rota', notice: 'Depot news', equipment: 'Equipment issue desk',
  'return-control': 'Return control', 'yard-bulletin': 'Site access bulletin', 'my-tools': 'My Tools',
  newsroom: 'Newsroom', 'news-reports': 'News reports', 'news-bulletins': 'Desk bulletins', 'ceo-letter': 'CEO letter',
  events: 'Events & my agenda', 'events-week-one': 'Events · edition week one', 'events-week-two': 'Events · week two',
  'events-later': 'Events · later this month', lunch: 'Lunch menu', hr: 'HR self-service', leave: 'Plan time away',
  'pay-benefits': 'Pay & benefits', 'my-pay': 'My pay statements', 'share-price': 'ZavaCore shares', people: 'Duty contacts',
  help: 'HR & IT help', profile: 'My profile', preferences: 'Workspace preferences', search: 'Search', data: 'Data & definitions'
};
export const searchableRoutes: readonly (readonly [string, string])[] = Object.entries(titles)
  .filter(([route]) => !['home', 'preferences', 'search'].includes(route));
export function routeTitle(route: string, data?: Records): string {
  if (data) {
    const article = rows(data, 'Articles').find(item => route === `news-${item.key}` || route === item.key);
    if (article) return article.title;
    const event = rows(data, 'Events').find(item => route === `event-${item.key}` || route === item.key);
    if (event) return event.title;
    const contact = rows(data, 'Contacts').find(item => route === `person-${item.key}` || item.key === personAliases[route]);
    if (contact) return contact.title;
    const desk = rows(data, 'ServiceDesks').find(item => route === `desk-${item.key}` || item.key === deskAliases[route]);
    if (desk) return desk.title;
    const exception = rows(data, 'ReturnExceptions').find(item => route === `match-${item.key}` || route === `match-${text(item, 'CaseLabel').toLowerCase()}`);
    if (exception) return `${text(exception, 'CaseLabel')} receipt match`;
    const depot = rows(data, 'Depots').find(item => route === `slip-${item.key}`);
    if (depot) return `${depot.title} bench slip`;
    if (route === 'notice' || route === 'yard-bulletin') return titles[route];
  }
  return titles[route] || (route.startsWith('match-') ? 'Receipt match' : route.startsWith('person-') ? 'Duty contact' : route.startsWith('desk-') ? 'Service desk' : route.startsWith('news-') ? 'News story' : route.startsWith('event-') ? 'Event invitation' : route.startsWith('slip-') ? 'Prepared bench slip' : 'Page not found');
}
