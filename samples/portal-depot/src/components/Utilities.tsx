import * as React from 'react';
import { Button, Input } from '@fluentui/react-components';
import { flag, Item, ListKey, numeric, optionalText, text } from '../core/contracts';
import { allLists, deskAliases, personAliases, searchableRoutes } from '../ui/routes';
import fontLicenseUrl from '../assets/RobotoCondensed-LICENSE.txt';
import { displayDate, one, own, rows } from '../ui/domain';
import { newKey } from './Operations';
import { articleRoute, assets, Cta, download, Empty, eventRoute, Eyebrow, Facts, Head, Link, Row, SourceLinks, TextForm, useDesk } from './shared';
import styles from './DepotPortal.module.scss';

export function Directory(): React.ReactElement {
  const { data, route } = useDesk();
  const contacts = rows(data, 'Contacts');
  const person = contacts.find(item => item.key === (personAliases[route] || route.slice(7)));
  if (route !== 'people' && !person) return <NotFound />;
  if (person) {
    const depot = one(rows(data, 'Depots').filter(item => item.id === numeric(person, 'Depot')), 'contact depot');
    const event = rows(data, 'Events').find(item => item.id === person.values.RelatedEvent);
    return <><Head kicker={text(person, 'Team')} title={person.title} lead={text(person, 'Role')} /><div className={styles.reading}><article className={styles.prose}><h2>Work with {person.title.split(' ')[0]}</h2><p>{text(person, 'Biography')}</p><h2>Bring this along</h2><p>{text(person, 'Bring')}</p>{event && <Row to={eventRoute(event)} title={event.title} description="Related briefing" />}</article><aside className={styles.marginNote}><b className={styles.personMark}>{initials(person.title)}</b><Facts pairs={[['Base', depot.title], ['Drop-in hours', text(person, 'DeskHours')], ['Focus', text(person, 'Skills')]]} /><SourceLinks lists={['Contacts']} /></aside></div></>;
  }
  return <><Head kicker="People / Duty directory" title="Duty contacts." lead="Duty ownership follows the site, not the last person to handle a case. Use the desk hours before bringing a reference across the yard." /><div className={styles.directory}>{contacts.map(item => {
    const depot = one(rows(data, 'Depots').filter(depot => depot.id === numeric(item, 'Depot')), 'contact depot');
    return <Link key={item.key} to={`person-${item.key}`} className={styles.personCard}><b className={styles.personMark}>{initials(item.title)}</b><span><Eyebrow>{text(item, 'Team')}</Eyebrow><strong>{item.title}</strong><small>{text(item, 'Role')} · {depot.title}</small></span><span aria-hidden="true">↗</span></Link>;
  })}</div>{!contacts.length && <Empty>No duty contacts published.</Empty>}</>;
}
function initials(name: string): string { return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
export function Help(): React.ReactElement {
  const { data, route, settings, services, ownerDocument, run } = useDesk();
  const desks = rows(data, 'ServiceDesks');
  const desk = desks.find(item => item.key === (deskAliases[route] || route.slice(5)));
  const notes = own(rows(data, 'HelpNotes'), services.web.userId).slice().sort((a, b) => b.modified.localeCompare(a.modified));
  if (route !== 'help' && !desk) return <NotFound />;
  const noteList = <>{notes.map(item => <details key={item.key}><summary>{item.title} · #{item.id}</summary><p className={styles.userText}>{text(item, 'Body')}</p><Button onClick={() => void run(async () => {
    const current = one((await services.repository.read('HelpNotes')).items.filter(note => note.id === item.id && note.authorId === services.web.userId), 'own help note');
    const clean = (value: string): string => Array.from(value).filter(character => {
      const code = character.charCodeAt(0);
      return code >= 32 || code === 9 || code === 10 || code === 13;
    }).join('');
    download(ownerDocument, `depot-help-${current.id}.txt`, clean(`${current.title}\r\nReference #${current.id}\r\nPrepared note only - no support ticket submitted.\r\n\r\n${text(current, 'Body')}`), 'text/plain;charset=utf-8');
  }, 'Prepared note downloaded. No support ticket submitted.', false)}>Download note</Button></details>)}{!notes.length && <Empty>No request notes saved.</Empty>}</>;
  if (desk) return <><Head kicker="Employee services / Service desk" title={desk.title} lead={text(desk, 'Description')} /><div className={styles.reading}><article className={styles.prose}><h2>Before you contact the desk</h2><p>{text(desk, 'Instructions')}</p><TextForm fields={[{ name: 'title', label: 'Subject', max: 90 }, { name: 'body', label: 'Details - no passwords or confidential information', max: 1200, multiline: true }]} label="Save preparation note" submit={values => run(async () => {
    const title = values.title?.trim(), body = values.body?.trim();
    if (!title || !body || title.length > 90 || body.length > 1200) throw new Error('Add a subject (1–90 characters) and details (1–1200 characters).');
    await services.repository.save('HelpNotes', newKey(ownerDocument, 'help'), title, { ServiceDesk: desk.id, Body: body });
    await services.repository.read('HelpNotes');
  }, 'Preparation note saved and verified. No support ticket submitted.')} /></article><aside className={styles.marginNote}><Facts pairs={[['Service owner', text(desk, 'OwnerName')], ['Where to reach us', text(desk, 'LocationHours')], ['Next step', 'Take your saved preparation note to the desk.']]} />{noteList}</aside></div></>;
  return <><Head kicker="Employee services" title="HR & IT help." lead={text(settings, 'HelpIntro')} /><div className={styles.reading}><section><h2>Find the right desk</h2>{desks.map((item, index) => <Row key={item.key} to={`desk-${item.key}`} index={String(index + 1).padStart(2, '0')} title={item.title} description={text(item, 'Description')} />)}{!desks.length && <Empty>No service desks published.</Empty>}</section><aside className={styles.marginNote}><h2>My preparation notes</h2><p>Saved in SharePoint, not dispatched to a support system. Site owners and list managers can access these records.</p>{noteList}</aside></div></>;
}
export function Profile(): React.ReactElement {
  const { data, route, services, go, isSelected } = useDesk();
  if (route === 'preferences') return <><Head kicker="Workspace / Data preferences" title="Your workspace." lead="Work is stored in this SharePoint web, with author-scoped records. Reset view is non-destructive." /><div className={styles.reading}><section className={styles.prose}><h2>Start with a clear view</h2><p>Return to the depot desk and clear the current route, search and temporary form state. This never deletes notes, plans, saved stories, prepared slips or depot preferences.</p><Button appearance="primary" onClick={() => go('home')}>Reset view</Button><h2>Where your work lives</h2><p>List permissions enforce access. Administrators and people with Manage Lists may read author-scoped records; this is not a confidential HR system. Business data is not saved in browser storage.</p><Cta to="data">Data & definitions</Cta></section></div></>;
  const tools = rows(data, 'Tools').filter(item => isSelected('ToolPin', item, flag(item, 'DefaultPinned')));
  const events = rows(data, 'Events').filter(item => isSelected('Agenda', item));
  return <><Head kicker="ZavaCore / Authenticated identity" title="My profile." lead="The identity below is provided by the current SharePoint session. Fictional employee sample screens are clearly separate." /><div className={styles.reading}><section><div className={styles.profileIdentity}><span className={styles.personMark}>{initials(services.web.userName)}</span><div><Eyebrow>Signed in to {services.web.title}</Eyebrow><h2>{services.web.userName}</h2><p>SharePoint user #{services.web.userId}</p></div></div><Row to="my-tools" index="01" title={`${tools.length} tools on my counter`} /><Row to="events" index="02" title={`${events.length} saved agenda invitations`} /><Row to="preferences" index="03" title="Workspace preferences" description="Data, persistence and non-destructive Reset view." /></section><aside className={styles.marginNote}><img className={styles.samplePhoto} src={assets.profile} alt="Illustrative employee portrait, not the signed-in user" /><Eyebrow>Separate fictional employee sample</Eyebrow><p>Mauricio's illustrative rota, leave and pay screens are not linked to this account.</p><Link to="hr">View sample HR guidance →</Link></aside></div></>;
}
export function Search(): React.ReactElement {
  const { data, query, go, depot } = useDesk();
  const [value, setValue] = React.useState(query);
  React.useEffect(() => setValue(query), [query]);
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const staticEntries = searchableRoutes;
  const entries: { route: string; title: string; category: string; body: string }[] = staticEntries.map(([route, title]) => ({ route, title, category: 'Workspace', body: '' }));
  const sources: readonly [ListKey, (item: Item) => string, readonly string[]][] = [
    ['Articles', articleRoute, ['Topic', 'Deck', 'AuthorName']], ['Contacts', item => `person-${item.key}`, ['Role', 'Team', 'Skills', 'Biography']],
    ['Events', eventRoute, ['Lead', 'Location', 'OwnerName', 'Agenda', 'Bring']], ['Tools', item => text(item, 'Route'), ['Description']],
    ['Notices', item => text(item, 'Kind') === 'Access' ? 'yard-bulletin' : 'notice', ['Lead', 'Body']],
    ['ServiceDesks', item => `desk-${item.key}`, ['Description', 'OwnerName', 'Instructions']], ['ReturnOrders', () => 'returns', ['ReturnPoint', 'PreviousPoint', 'CounterInstructions']]
  ];
  sources.forEach(([list, to, fields]) => rows(data, list).forEach(item => {
    if ((list === 'Notices' || list === 'ReturnOrders') && numeric(item, 'Depot') !== depot.id) return;
    const sections = list === 'Articles' ? rows(data, 'ArticleSections')
      .filter(section => numeric(section, 'Article') === item.id)
      .map(section => `${section.title} ${text(section, 'Body')}`).join(' ') : '';
    entries.push({ route: to(item), title: item.title, category: list, body: [...fields.map(field => optionalText(item, field) || ''), sections].join(' ') });
  }));
  const results = terms.length ? entries.map(entry => ({ ...entry, score: terms.map(term => entry.title.toLocaleLowerCase().includes(term) ? 8 : entry.category.toLocaleLowerCase().includes(term) ? 4 : entry.body.toLocaleLowerCase().includes(term) ? 1 : 0) }))
    .filter(entry => entry.score.every(score => score > 0)).map(entry => ({ ...entry, rank: entry.score.reduce<number>((sum, score) => sum + score, 0) }))
    .sort((a, b) => b.rank - a.rank || a.title.localeCompare(b.title) || a.route.localeCompare(b.route))
    .filter((entry, index, list) => list.findIndex(other => other.route === entry.route) === index) : [];
  return <><Head kicker="ZavaCore / Search this workplace" title={query ? `Results for “${query}”` : 'Find a reference.'} lead="Fresh, permission-trimmed application-list content and registered workspace routes. Not tenant-wide search. Personal note bodies and payroll amounts are excluded." /><form role="search" className={styles.searchPanel} onSubmit={event => { event.preventDefault(); go(`search?q=${encodeURIComponent(value.trim())}`); }}><Input aria-label="Search this workplace" type="search" maxLength={160} value={value} onChange={(_, current) => setValue(current.value)} /><Button appearance="primary" type="submit">Search</Button></form>{terms.length ? <><Eyebrow>{results.length} matches</Eyebrow>{results.map((result, index) => <Row key={`${result.route}-${index}`} to={result.route} index={String(index + 1).padStart(2, '0')} title={result.title} description={result.category} />)}{!results.length && <Empty>No matches. Try a shorter phrase, team name or document reference.</Empty>}</> : <>{staticEntries.slice(0, 6).map(([route, label]) => <Row key={route} to={route} title={label} description="Often needed" />)}</>}</>;
}
export function Definitions(): React.ReactElement {
  const { data, settings, services } = useDesk();
  const setup = rows(data, 'Setup');
  const coordinator = one(setup.filter(item => item.values.EntryKind === 'Coordinator'), 'setup coordinator');
  const manifests = setup.filter(item => item.values.EntryKind === 'ListManifest');
  return <><Head kicker="Source desk / Data & definitions" title="Read the small print." lead="This application uses live SharePoint list data. Illustrative initial records are provisioned only after explicit consent; they are editable facts, not a live operational or HR integration." /><div className={styles.reading}><article className={styles.prose}><h2>Edition is not today</h2><p>The content edition is {displayDate(text(settings, 'EditionDate'))}. Read times show when the app last successfully read SharePoint, not when every published fact was authored. Refresh explicitly requests a new read.</p><h2>The source stays the source</h2><p>Opening received and matched counts are published aggregate snapshots. Own receipt match notes only reduce your handover remainder; they never post to a dispatch register. Equipment/help records prepare a conversation, not a technician or support ticket.</p><h2>Calculations & units</h2><p>Money is stored in major currency units and reconciled in integer cents. Closing percentage is the latest-minus-prior difference divided by the prior close, times 100. Leave plans count weekdays inclusively, excluding weekends but not local holidays.</p><h2>Persistence & permissions</h2><p>All business records live in the current web: {services.web.title}. Seven author-scoped lists hold your own work. List managers and administrators can access these lists. No business data is cached in browser storage and nothing here is a confidential payroll service.</p><h2>Safe editing</h2><p>Use the typed source columns below. Preserve stable RecordKey values and lookup relationships. Invalid or missing source facts produce an integrity state, never made-up zeroes. Deleting a record after setup does not trigger reseeding.</p><h2>Typography & credits</h2><p>Display type uses the bundled, licensed Roboto Condensed substitute for the reference’s system Bahnschrift. Body text uses the host’s Segoe UI/Arial stack. <a href={fontLicenseUrl} target="_blank" rel="noreferrer">Roboto Condensed font license ↗</a></p></article><aside className={styles.marginNote}><Facts pairs={[['Current web', services.web.url], ['Schema version', numeric(coordinator, 'SchemaVersion')], ['Seed version', numeric(coordinator, 'SeedVersion')], ['Setup state', text(coordinator, 'State')], ['Read manifest records', manifests.length], ['Edition', displayDate(text(settings, 'EditionDate'))]]} /><p>Manifest rows describe verified setup, not a fresh count of every live business item.</p></aside></div><h2 className={styles.listHeading}>Editable source lists</h2><div className={styles.listDirectory}>{allLists.map(list => <a key={list} href={services.repository.listUrl(list)} target="_blank" rel="noreferrer">{list} <span aria-hidden="true">↗</span></a>)}</div></>;
}
export function NotFound(): React.ReactElement {
  return <><Head kicker="Workspace / Not found" title="This reference is not here." lead="The route is unknown or its source record was removed. No other record has been substituted." /><Cta to="home">Return to the depot desk</Cta></>;
}
