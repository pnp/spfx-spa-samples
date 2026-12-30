import * as React from 'react';
import { Button, Select, Field } from '@fluentui/react-components';
import { Add24Regular, ArrowUpRight24Regular, Bookmark24Regular, Bookmark24Filled, BookOpen24Regular, Chat24Regular, Desktop24Regular, ShieldCheckmark24Regular } from '@fluentui/react-icons';
import { type Item, type ListName, type Records, type Workspace, number, text } from '../data/model';
import { dateLabel, isOpen, money } from '../data/domain';
import { media } from './media';
import { Empty, Kicker, LinkButton, Pill, Section } from './ui';
import { MarketChart, Reports } from './Charts';
import styles from './MsEmployeeHub.module.scss';
import worldLand from '../assets/world-land.svg';

export const navigation: Record<Workspace, string[]> = {
  Home: ['Today', 'News & stories', 'Around the world', 'Events', 'Saved'],
  HRWeb: ['For you', 'Benefits', 'Career', 'Workplace resources', 'Pay, stock, & rewards', 'My HR requests'],
  TechWeb: ['My day', 'My requests', 'Devices & apps', 'Service health', 'Manager view']
};
export interface SurfaceProps {
  workspace: Workspace; view: string; data: Records; userName: string; email: string; now: Date; doc: Document;
  query: string; filter: string; setFilter: (filter: string) => void; canWrite: boolean; canManage: boolean; actionBusy: boolean;
  go: (workspace: Workspace, view?: string) => void; open: (list: ListName, item: Item) => void;
  create: (list: ListName, category?: string, catalogId?: number, deviceId?: number) => void;
  toggle: (kind: string, key: string, value?: string) => void;
}
const activeNews = (rows: Item[], now: Date): Item[] => rows.filter(row => Date.parse(text(row, 'Published')) <= now.getTime() && (!row.Expires || Date.parse(text(row, 'Expires')) > now.getTime())).sort((a, b) => text(b, 'Published').localeCompare(text(a, 'Published')));
export function Surfaces(p: SurfaceProps): React.ReactElement {
  if (p.query) return <SearchResults {...p} />;
  const { data, view, workspace } = p;
  const action = (list: ListName, label: string, category?: string): React.ReactNode =>
    p.canWrite && <CreateButton p={p} list={list} label={label} category={category} />;
  const start = (title: string, copy: string, actions: React.ReactNode): React.ReactElement =>
    <section className={styles.firstUse}><div><Kicker>{workspace} / {view}</Kicker><h1>{title}</h1>
      <div className={styles.actions}>{actions}</div><p>{copy}</p>
      {!p.canWrite && <p>You have read access. A site contributor can add content here.</p>}</div>
      <img src={media.prism} alt="" /></section>;
  const story = action('News', 'Create a story');
  const request = action('Requests', workspace === 'HRWeb' ? 'Talk to HR' : 'Get technology help');
  const guides = data.Resources.filter(r => r.Workspace === workspace);
  const stories = activeNews(data.News.filter(r => r.Workspace === workspace), p.now);
  if (view === 'Today' && !stories.length) return <>
    {start('What’s happening today?', 'Your published stories will appear here. Events can be added independently of the newsroom.', <>{story}{action('Events', 'Create an event')}</>)}
    <Section kicker="UPCOMING EVENTS" title="Make room in your week." />
    <EventList p={p} rows={data.Events.filter(r => Date.parse(text(r, 'Ends')) >= p.now.getTime())} />
    <MarketPanel p={p} />
  </>;
  if (view === 'Around the world' && !data.Offices.length) return start('Where do we work?', 'Add a workplace with arrival guidance and a map position to make it available for selection.', action('Offices', 'Add a workplace'));
  if (view === 'Saved' && !data.Preferences.some(r => r.ReaderEmail === p.email && r.Kind === 'Bookmark'))
    return start('Good things. Kept close.', 'Your reading list is empty. Use Save for later on a story, guide or event to keep it here.', <LinkButton onClick={() => p.go('Home', 'News & stories')}>Browse stories</LinkButton>);
  if (view === 'For you' && !guides.length && !stories.length) return <>
    {start(`Hello, ${p.userName}.`, 'Start with a question, publish a guide or plan time away. Your HR requests stay available in My HR requests.', <>{request}{action('Resources', 'Create a resource', 'Learning')}{action('Requests', 'Plan time away', 'Time away')}{story}</>)}
    <RequestList p={p} rows={data.Requests.filter(r => r.Workspace === 'HRWeb' && r.RequesterEmail === p.email)} />
  </>;
  const techRequests = data.Requests.filter(r => r.Workspace === 'TechWeb');
  if (view === 'My day' && !guides.length && !data.Devices.some(r => r.OwnerEmail === p.email) && !data.Services.length) return <>
    {start('How can we help?', 'You can ask for help without an assigned device. Add equipment or a guide when you’re ready.', <>{request}{action('Devices', 'Add a device')}{action('Resources', 'Create a guide', 'Device support')}</>)}
    <RequestList p={p} rows={techRequests.filter(r => r.RequesterEmail === p.email)} />
  </>;
  if (view === 'Service health' && !data.Services.length) return start('No services listed yet.', 'Publish a service update to start tracking availability. No status has been reported.', action('Services', 'Add a service'));
  if (view === 'Manager view' && !techRequests.length) return start('No support history yet.', 'Trends will appear when requests arrive. Equipment decisions begin with a request from the catalog.', <>{request}<LinkButton onClick={() => p.go('TechWeb', 'Devices & apps')}>Browse equipment</LinkButton></>);
  return <>
    {view === 'Around the world' && action('Offices', 'Add a workplace')}
    {view === 'Service health' && action('Services', 'Add a service')}
    {view === 'Devices & apps' && <div className={styles.actions}>{action('Devices', 'Add a device')}{action('Catalog', 'Add catalog item')}</div>}
    {view === 'Devices & apps' && !data.Devices.some(r => r.OwnerEmail === p.email) && <p>No devices assigned to you. You can still request app access.</p>}
    {view === 'Devices & apps' && !data.Catalog.length && <p>No equipment is available to request yet.</p>}
    {view === 'My day' && action('Resources', 'Create a guide', 'Device support')}
    {view === 'For you' && <div className={styles.actions}>{story}{action('Resources', 'Create a resource', 'Learning')}</div>}
    {workspace === 'Home' ? <Home {...p} /> : workspace === 'HRWeb' ? <HR {...p} /> : <Tech {...p} />}
  </>;
}
function MarketPanel({ p }: { p: SurfaceProps }): React.ReactElement {
  return <div><MarketChart rows={p.data.Market} /><div className={styles.actions}>
    {p.canWrite && <CreateButton p={p} list="Market" label="Add closing price" />}
    {p.data.Market.length > 0 && <details><summary>Review price records</summary>{p.data.Market.map(r =>
      <Button key={r.Id} onClick={() => p.open('Market', r)}>{dateLabel(text(r, 'Observed'))} · {money(number(r, 'Close'), text(r, 'CurrencyCode'))}</Button>)}</details>}
  </div></div>;
}
function Intro({ kicker, title, copy, action }: { kicker: string; title: string; copy: string; action?: React.ReactNode }): React.ReactElement {
  return <div className={styles.intro}><div><Kicker>{kicker}</Kicker><h1>{title}</h1><p>{copy}</p></div>{action}</div>;
}
function StoryCards({ p, rows, editorial = false }: { p: SurfaceProps; rows: Item[]; editorial?: boolean }): React.ReactElement {
  const saved = (key: string): boolean => p.data.Preferences.some(r => r.ReaderEmail === p.email && r.Kind === 'Bookmark' && r.ResourceKey === key);
  return rows.length ? <div className={editorial ? styles.editorial : styles.storyGrid}>{rows.map(row => <article className={styles.story} key={row.Id}>
    <button className={styles.storyOpen} onClick={() => p.open('News', row)}><div className={styles.storyPhoto}>{media[text(row, 'ImageKey')] && <img src={media[text(row, 'ImageKey')]} alt="Editorial campaign portrait" loading="lazy" />}<small>{number(row, 'ReadMinutes')} min read</small></div>
      <div className={styles.storyCopy}><Kicker>{text(row, 'Category')}</Kicker><h3>{row.Title}</h3><p>{text(row, 'Summary')}</p><span>{text(row, 'ContentOwner')} <ArrowUpRight24Regular /></span></div>
    </button><Button className={styles.save} appearance="subtle" disabled={!p.canWrite || p.actionBusy} aria-label={`${saved(row.SeedKey) ? 'Unsave' : 'Save'} ${row.Title}`} icon={saved(row.SeedKey) ? <Bookmark24Filled /> : <Bookmark24Regular />} onClick={() => p.toggle('Bookmark', row.SeedKey)} />
  </article>)}</div> : <Empty title="Your next good read is on its way." />;
}
function EventList({ p, rows }: { p: SurfaceProps; rows: Item[] }): React.ReactElement {
  return rows.length ? <div className={styles.eventList}>{[...rows].sort((a, b) => text(a, 'Starts').localeCompare(text(b, 'Starts'))).map(row => <button key={row.Id} onClick={() => p.open('Events', row)}><span className={styles.dateTile}><b>{new Date(text(row, 'Starts')).getDate()}</b>{new Date(text(row, 'Starts')).toLocaleDateString(undefined, { month: 'short' })}</span><span><Kicker>{text(row, 'Category')}</Kicker><strong>{row.Title}</strong><small>{dateLabel(text(row, 'Starts'))} / {text(row, 'Location')}</small></span><ArrowUpRight24Regular /></button>)}</div> : <Empty title="Make room for a future conversation." />;
}
function Home(p: SurfaceProps): React.ReactElement {
  const news = activeNews(p.data.News.filter(r => r.Workspace === 'Home'), p.now);
  const featured = news.find(r => r.Featured) || news[0];
  const mine = p.data.Requests.filter(r => r.RequesterEmail === p.email);
  const reviewed = p.data.Preferences.filter(r => r.ReaderEmail === p.email && r.Kind === 'Review').map(r => r.ResourceKey);
  const learning = p.data.Resources.filter(r => r.Category === 'Learning' && !reviewed.includes(r.SeedKey));
  const upcoming = p.data.Events.filter(r => Date.parse(text(r, 'Ends')) >= p.now.getTime());
  if (p.view === 'Today') return <>
    <section className={`${styles.hero} ${styles.homeHero}`}><div className={styles.heroCopy}><Kicker>THE MICROSOFT WE MAKE, TOGETHER</Kicker><h1>A world of<br /><span>possibility.</span><br /><em>Made by us.</em></h1><p>Different minds. Shared ambition.<br />And a little more room for what comes next.</p><Button size="large" appearance="primary" icon={<ArrowUpRight24Regular />} iconPosition="after" disabled={!featured} onClick={() => featured && p.open('News', featured)}>Follow a possibility</Button><small>THE HUMAN SIDE OF WHAT&apos;S NEXT</small></div>
      <div className={styles.collage}><img className={styles.prism} src={media.prism} alt="" /><div className={styles.heroPortrait}><img src={media['company-cover']} alt="A person looking toward new possibilities in a sunlit setting" /><span>YOUR PERSPECTIVE<br /><strong>changes the picture.</strong></span></div><div className={styles.circlePortrait}><img src={media['company-inset']} alt="Two people sharing a moment" /><img src={media.ring} alt="" /></div><div className={styles.sticker}>A LITTLE<br /><b>what if?</b><br />GOES A LONG WAY.</div><small>01 / INFINITE PERSPECTIVES</small></div>
    </section>
    <div className={styles.ticker}><Kicker>IN THE PICTURE</Kicker><LinkButton onClick={() => p.go('Home', 'News & stories')}>Your week, in useful perspectives</LinkButton>{upcoming[0] && <LinkButton onClick={() => p.open('Events', upcoming[0])}>{dateLabel(text(upcoming[0], 'Starts'), { month: 'short', day: 'numeric' })} / {upcoming[0].Title}</LinkButton>}</div>
    <div className={styles.frontpage}><aside className={styles.personal}><Kicker>A LITTLE SPACE FOR YOU</Kicker><h2>Your day,<br />a little clearer.</h2><p>Hello, {p.userName}.<br />Here&apos;s what&apos;s close to home.</p>
      <button onClick={() => p.go('HRWeb', 'Career')}><BookOpen24Regular /><span><strong>{learning.length} learning next steps</strong><small>Your growth, in focus</small></span><ArrowUpRight24Regular /></button>
      <button onClick={() => p.go('TechWeb', 'My requests')}><Chat24Regular /><span><strong>{mine.filter(r => r.Workspace === 'TechWeb' && isOpen(r)).length} technology requests</strong><small>Pick up the conversation</small></span><ArrowUpRight24Regular /></button>
      <button onClick={() => p.go('Home', 'Around the world')}><Desktop24Regular /><span><strong>Your workplace day</strong><small>A place to connect</small></span><ArrowUpRight24Regular /></button>
      <LinkButton onClick={() => p.go('HRWeb')}>HRWeb</LinkButton><LinkButton onClick={() => p.go('TechWeb')}>TechWeb</LinkButton><LinkButton onClick={() => p.go('Home', 'Saved')}>Saved for later</LinkButton>
      <p className={styles.note}>Your counts come from this site&apos;s live lists. No confidential HR or device-management data is connected.</p>
    </aside><section><Section kicker="THE STORIES THAT CONNECT US" title="In good company." action={<LinkButton onClick={() => p.go('Home', 'News & stories')}>The newsroom</LinkButton>} /><StoryCards p={p} rows={news.filter(r => r.Id !== featured?.Id).slice(0, 3)} editorial /></section></div>
    <section className={styles.manifesto}><div><Kicker>OUR DIFFERENCES ARE WHERE POSSIBILITY BEGINS</Kicker><h2>Not one way<br />to see the world.<br /><em>A world of ways.</em></h2><p>Bring your perspective. Make room for another.<br />That&apos;s where the interesting things happen.</p><LinkButton onClick={() => p.go('Home', 'Around the world')}>Find a little connection</LinkButton></div><img src={media['company-edition']} alt="A person bringing a different perspective" /></section>
    <Section kicker="MAKE A LITTLE ROOM IN YOUR WEEK" title="Be part of the conversation." action={<LinkButton onClick={() => p.go('Home', 'Events')}>All events</LinkButton>} /><div className={styles.split}><EventList p={p} rows={upcoming.slice(0, 3)} /><MarketPanel p={p} /></div>
  </>;
  if (p.view === 'News & stories') {
    const categories = ['All stories', 'For you', ...new Set(news.map(r => text(r, 'Category')))];
    const interests = p.data.Preferences.filter(r => r.ReaderEmail === p.email && r.Kind === 'Interest').map(r => text(r, 'ResourceKey'));
    return <><Intro kicker="THE NEWSROOM / PEOPLE, IDEAS, IMPACT" title="A wider view. A closer connection." copy="Meet the ideas, the work, and the perspectives moving us forward." action={<CreateButton p={p} list="News" label="Create a story" />} /><Filters values={categories} value={p.filter} onChange={p.setFilter} />
      {p.filter === 'For you' && <div className={styles.interests}><Kicker>CHOOSE WHAT SPARKS YOUR CURIOSITY</Kicker>{categories.slice(2).map(c => <Button key={c} disabled={!p.canWrite || p.actionBusy} appearance={interests.includes(c) ? 'primary' : 'secondary'} onClick={() => p.toggle('Interest', c)}>{c}</Button>)}</div>}
      <StoryCards p={p} rows={news.filter(row => p.filter === 'All' || p.filter === 'All stories' || (p.filter === 'For you' ? interests.includes(text(row, 'Category')) : row.Category === p.filter))} />
    </>;
  }
  if (p.view === 'Events') return <><Intro kicker="GOOD THINGS HAPPEN WHEN WE COME TOGETHER" title="Make a little room for possibility." copy="A useful conversation. A fresh perspective. Something to look forward to." action={<CreateButton p={p} list="Events" label="Create an event" />} /><EventList p={p} rows={upcoming} /><p className={styles.note}>Times are shown in your browser&apos;s local time zone. Open an event for details and a calendar download.</p></>;
  if (p.view === 'Around the world') return <World p={p} />;
  const saved = p.data.Preferences.filter(row => row.ReaderEmail === p.email && row.Kind === 'Bookmark').map(row => row.ResourceKey);
  return <><Intro kicker="A LITTLE SPACE FOR LATER" title="Good things. Kept close." copy="Your stories, guides and events from every workspace, ready when you are." /><StoryCards p={p} rows={activeNews(p.data.News, p.now).filter(row => saved.includes(row.SeedKey))} /><Section kicker="YOUR READING LIST" title="A useful starting point, saved." /><ResourceCards p={p} rows={p.data.Resources.filter(row => saved.includes(row.SeedKey))} /><Section kicker="YOUR UPCOMING CONVERSATIONS" title="Something to look forward to." /><EventList p={p} rows={upcoming.filter(row => saved.includes(row.SeedKey))} /></>;
}
function World({ p }: { p: SurfaceProps }): React.ReactElement {
  const selectedKey = p.data.Preferences.find(r => r.ReaderEmail === p.email && r.Kind === 'Office')?.ResourceKey;
  const selected = p.data.Offices.find(r => r.SeedKey === selectedKey) || p.data.Offices[0];
  return <><Intro kicker="OUR PLACES / YOUR CONNECTIONS" title="The world feels a little closer." copy="Different places. Shared possibilities. Find a little more of your world." />
    <section className={styles.world}><div><Kicker>ONE MICROSOFT. A WORLD OF PERSPECTIVES.</Kicker><h2>Somewhere,<br />a new idea<br /><em>is waking up.</em></h2><p>Choose your workplace. This is an explicit preference, not inferred location or presence.</p><Field label="Your workplace"><Select disabled={!p.canWrite || p.actionBusy} value={selected?.SeedKey || ''} onChange={(_, d) => p.toggle('Office', d.value)}>{p.data.Offices.map(r => <option value={r.SeedKey} key={r.Id}>{r.Title}, {text(r, 'Country')}</option>)}</Select></Field></div><div className={styles.map}>
      <svg viewBox="0 0 640 330" role="img" aria-label="Illustrative global workplace connections"><image href={worldLand} width="640" height="330" opacity=".3" />{[70, 130, 190, 250].map(y => <path key={y} d={`M20 ${y}Q320 ${y - 100} 620 ${y}`} fill="none" stroke="currentColor" opacity=".13" />)}
        {p.data.Offices.map(r => <g key={r.Id}><circle cx={number(r, 'MapX') * 6.4} cy={number(r, 'MapY') * 3.3} r={r.Id === selected?.Id ? 13 : 7} fill="currentColor" /><text x={number(r, 'MapX') * 6.4} y={number(r, 'MapY') * 3.3 - 20} textAnchor="middle" fill="currentColor" fontSize="13">{r.Title}</text></g>)}</svg>
      {selected && <div><Kicker>{text(selected, 'Country')}</Kicker><h3>{selected.Title}</h3><p>{text(selected, 'Summary')}</p><LinkButton onClick={() => p.open('Offices', selected)}>Explore workplace</LinkButton></div>}</div></section>
    <div className={styles.resourceGrid}>{p.data.Offices.map(r => <button className={styles.resource} key={r.Id} onClick={() => p.open('Offices', r)}><Kicker>{text(r, 'Country')}</Kicker><h3>{r.Title}</h3><p>{text(r, 'Summary')}</p><ArrowUpRight24Regular /></button>)}</div></>;
}
function HR(p: SurfaceProps): React.ReactElement {
  const resources = p.data.Resources.filter(r => r.Workspace === 'HRWeb'), learning = resources.filter(r => r.Category === 'Learning');
  const reviews = p.data.Preferences.filter(r => r.ReaderEmail === p.email && r.Kind === 'Review').map(r => r.ResourceKey);
  const benefits = resources.find(r => r.Category === 'Benefits');
  const requests = p.data.Requests.filter(r => r.Workspace === 'HRWeb' && r.RequesterEmail === p.email);
  const plans = requests.filter(r => r.Category === 'Time away' && r.Status !== 'Cancelled');
  if (p.view === 'My HR requests') return <><Intro kicker="YOUR HR CONVERSATIONS" title="A human question. A clearer next step." copy="Create a non-confidential demonstration request and keep the conversation together." action={<CreateButton p={p} list="Requests" label="Talk to HR" />} /><RequestList p={p} rows={requests} /></>;
  if (p.view === 'For you') return <>
    <section className={`${styles.hero} ${styles.hrHero}`}><div className={styles.heroCopy}><Kicker>YOUR SPACE TO THRIVE / {dateLabel(p.now.toISOString())}</Kicker><h1>Hello,<br /><span>{p.userName}.</span></h1><p>A little less admin.<br />A little more possibility.</p><Button appearance="primary" size="large" onClick={() => p.go('HRWeb', 'Career')}>See what&apos;s next</Button><small>{learning.filter(r => !reviews.includes(r.SeedKey)).length} learning next steps. One place to start.</small></div><div className={styles.collage}><img className={styles.prism} src={media.prism} alt="" /><div className={styles.heroPortrait}><img src={media['hr-cover']} alt="A person laughing against a bright blue background" /><span>Room to grow.<br /><strong>Space to be you.</strong></span></div><div className={styles.insetPortrait}><img src={media['hr-inset']} alt="Two people sharing a lighthearted moment" /></div><div className={styles.sticker}>EVERY VERSION<br /><b>of you.</b></div></div></section>
    <Section kicker="A LITTLE CLARITY GOES A LONG WAY" title="Your next right step." />
    <div className={styles.hrCards}><section className={styles.learning}><h3>Your learning, in focus.</h3>{learning.map(row => <div key={row.Id} className={styles.learningRow}><button onClick={() => p.open('Resources', row)}><BookOpen24Regular /><span><small>{reviews.includes(row.SeedKey) ? 'REVIEWED' : `DUE ${dateLabel(text(row, 'Due'))}`}</small><strong>{row.Title}</strong><small>{number(row, 'ReadMinutes')} min / {reviews.includes(row.SeedKey) ? 'Reading complete' : 'Ready when you are'}</small></span></button><Button disabled={!p.canWrite || p.actionBusy} onClick={() => p.toggle('Review', row.SeedKey)}>{reviews.includes(row.SeedKey) ? 'Undo review' : 'Mark reviewed'}</Button></div>)}<LinkButton onClick={() => p.go('HRWeb', 'Career')}>Learning & growth</LinkButton></section>
      <section className={styles.rewards}><Kicker>YOUR REWARDS</Kicker><h2>A clearer view<br />of what matters.</h2><div className={styles.decorativeRing} aria-hidden="true" /><p>Pay, benefits and stock guidance.<br />Your private values stay in your approved employee systems.</p><LinkButton onClick={() => p.go('HRWeb', 'Pay, stock, & rewards')}>Explore your rewards</LinkButton></section>
      <section className={styles.timeCard}><Kicker>TIME FOR YOU</Kicker><h2>A little<br />breathing room.</h2><strong>{plans.reduce((sum, r) => sum + number(r, 'Days'), 0)}</strong><p>weekdays in your plans.<br />Not a leave balance or approved absence.</p><LinkButton onClick={() => p.create('Requests', 'Time away')}>Plan time away</LinkButton></section></div>
    {benefits && <button className={styles.benefitBanner} onClick={() => p.open('Resources', benefits)}><ShieldCheckmark24Regular /><span><Kicker>ONE FOR YOUR RADAR</Kicker><h3>{benefits.Title}</h3><p>{text(benefits, 'Summary')}</p></span><ArrowUpRight24Regular /></button>}
    <Section kicker="WORK FITS INTO A LIFE. NOT THE OTHER WAY AROUND." title="Whatever life looks like next." /><div className={styles.split}><img className={styles.chapterImage} src={media['hr-inset']} alt="A shared moment and room for a different perspective" /><ResourceCards p={p} rows={resources.filter(r => ['Life & work', 'Career'].includes(text(r, 'Category')))} /></div>
    <Section kicker="PEOPLE. PERSPECTIVES. POSSIBILITIES." title="There’s more than one way to thrive." /><StoryCards p={p} rows={activeNews(p.data.News.filter(r => r.Workspace === 'HRWeb'), p.now)} />
    <section className={styles.humanSupport}><Kicker>THERE&apos;S A PERSON BEHIND THE ANSWER</Kicker><h2>Some things deserve<br />a human conversation.</h2><p>Ask a question. Find the right guide. Pick up where you left off.</p><CreateButton p={p} list="Requests" label="Talk to HR" /></section>
  </>;
  const category = p.view === 'Career' ? ['Career', 'Learning'] : p.view === 'Benefits' ? ['Benefits', 'Life & work'] : p.view === 'Pay, stock, & rewards' ? ['Benefits', 'Pay & rewards'] : ['Workplace', 'Life & work'];
  return <><Intro kicker={`${p.view.toUpperCase()} / YOUR WORKING LIFE`} title={p.view === 'Career' ? 'Keep your curiosity. Build your next.' : p.view === 'Benefits' ? 'Big moments. Human support.' : p.view === 'Pay, stock, & rewards' ? 'See the whole picture. Keep the detail clear.' : 'Less looking around. More getting on.'} copy="Find guidance for your role and location." action={<CreateButton p={p} list="Resources" label="Create a resource" category={p.view === 'Pay, stock, & rewards' ? 'Pay & rewards' : category[0]} />} />
    <ResourceCards p={p} rows={resources.filter(r => category.includes(text(r, 'Category')))} />
    {(p.view === 'Benefits' || p.view === 'Workplace resources') && <><Section kicker="YOUR TIME-AWAY PLANS" title="A plan is a starting point." action={<CreateButton p={p} list="Requests" label="Plan time away" category="Time away" />} /><RequestList p={p} rows={plans} /></>}
  </>;
}
function Tech(p: SurfaceProps): React.ReactElement {
  const mine = p.data.Requests.filter(r => r.Workspace === 'TechWeb' && r.RequesterEmail === p.email);
  const devices = p.data.Devices.filter(r => r.OwnerEmail === p.email);
  const services = p.data.Services;
  const openCount = mine.filter(isOpen).length;
  const decisions = (id: number): Item | undefined => [...p.data.Decisions].filter(r => r.RequestId === id).sort((a, b) => text(b, 'Decided').localeCompare(text(a, 'Decided')))[0];
  const pending = p.data.Requests.filter(r => r.Category === 'Equipment' && r.Status === 'Awaiting approval' && !decisions(r.Id));
  if (p.view === 'My day') return <>
    <section className={`${styles.hero} ${styles.techHero}`}><div className={styles.heroCopy}><Kicker>HELLO, {p.userName.toUpperCase()}</Kicker><h1>More flow.<br /><span>Less friction.</span></h1><p>Your technology should open doors.<br />Let&apos;s keep yours moving.</p><div className={styles.actions}><CreateButton p={p} list="Requests" label="Get technology help" /><LinkButton onClick={() => p.go('TechWeb', 'My requests')}>Your requests</LinkButton></div><small>{openCount} requests in progress / {devices.length} devices, one place</small></div>
      <div className={styles.collage}><img className={styles.prism} src={media.prism} alt="" /><div className={styles.heroPortrait}><img src={media['tech-cover']} alt="A person smiling in a bright workplace" /><span>Behind the technology.<br /><strong>A person like you.</strong></span></div><div className={styles.sticker}>A LITTLE HELP.<br /><b>A lot of possibility.</b></div><div className={styles.floatCard}><ShieldCheckmark24Regular /><span>YOUR WORKSPACE<br /><strong>Ready for a good day.</strong><small>Device information from this site&apos;s lists</small></span></div></div></section>
    {services.find(r => r.Status !== 'Operational') && <button className={styles.serviceNotice} onClick={() => p.open('Services', services.find(r => r.Status !== 'Operational')!)}><ShieldCheckmark24Regular /><span><strong>A note for your working day</strong><small>{text(services.find(r => r.Status !== 'Operational')!, 'Summary')}</small></span><ArrowUpRight24Regular /></button>}
    <div className={styles.shortcuts}>{[
      { icon: <Chat24Regular />, title: 'Something not working?', detail: 'Start a support request', action: () => p.create('Requests') },
      { icon: <Desktop24Regular />, title: 'A better setup', detail: 'Devices & accessories', action: () => p.go('TechWeb', 'Devices & apps') },
      { icon: <BookOpen24Regular />, title: 'The right access', detail: 'Apps, tools & permissions', action: () => p.create('Requests', 'Apps & access') },
      { icon: <ShieldCheckmark24Regular />, title: 'See the whole picture', detail: 'Current service updates', action: () => p.go('TechWeb', 'Service health') }
    ].map(task => <button key={task.title} onClick={task.action}>{task.icon}<span><strong>{task.title}</strong><small>{task.detail}</small></span><ArrowUpRight24Regular /></button>)}</div>
    <div className={styles.split}><section><Section kicker="NO NEED TO CHASE THE THREAD" title="Right where you left off." action={<LinkButton onClick={() => p.go('TechWeb', 'My requests')}>All requests</LinkButton>} /><RequestList p={p} rows={mine.filter(isOpen).slice(0, 4)} /></section><aside className={styles.deviceFeature}><Kicker>YOUR EVERYDAY COMPANION</Kicker>{devices[0] ? <><h2>A little care.<br />A lot of good work.</h2><DeviceArt kind={text(devices[0], 'Kind')} /><h3>{devices[0].Title}</h3><Pill value={text(devices[0], 'Status')} /><LinkButton onClick={() => p.open('Devices', devices[0])}>Your device details</LinkButton></> : <><h2>No assigned devices yet.</h2><LinkButton onClick={() => p.go('TechWeb', 'Devices & apps')}>Devices & apps</LinkButton></>}</aside></div>
    <Section kicker="SMALL ANSWERS. USEFUL MOMENTUM." title="A good place to start." /><ResourceCards p={p} rows={p.data.Resources.filter(r => r.Workspace === 'TechWeb')} />
    <section className={styles.managerTeaser}><Kicker>A CLEARER VIEW FOR MANAGERS</Kicker><h2>Help your team<br />keep their momentum.</h2><p>{pending.length} equipment decisions are waiting. See the context, the cost, and the support picture.</p><LinkButton onClick={() => p.go('TechWeb', 'Manager view')}>Open manager view</LinkButton></section>
  </>;
  if (p.view === 'My requests') return <><Intro kicker="YOUR REQUESTS / EVERY NEXT STEP" title="Less chasing. More clarity." copy="The conversation, the owner, and what happens next." action={<CreateButton p={p} list="Requests" label="New support request" />} /><Filters values={['All', 'Open requests', 'Resolved']} value={p.filter} onChange={p.setFilter} /><RequestList p={p} rows={mine.filter(r => p.filter === 'All' || (p.filter === 'Resolved' ? r.Status === 'Resolved' : isOpen(r)))} /></>;
  if (p.view === 'Devices & apps') return <><Intro kicker="YOUR SETUP / READY FOR WHAT’S NEXT" title="Tools for your kind of work." copy="Know what you have. Find what helps. Keep the good work moving." action={<CreateButton p={p} list="Requests" label="Request app access" category="Apps & access" />} /><div className={styles.deviceGrid}>{devices.map(row => <button className={styles.deviceCard} key={row.Id} onClick={() => p.open('Devices', row)}><Kicker>ASSIGNED TO YOU / {text(row, 'AssetTag')}</Kicker><Pill value={text(row, 'Status')} /><DeviceArt kind={text(row, 'Kind')} /><h2>{row.Title}</h2><p>{text(row, 'Summary')}</p><span>View device ↗</span></button>)}</div>
    <Section kicker="A WORKSPACE THAT WORKS FOR YOU" title="Find your next useful thing." /><div className={styles.catalog}>{p.data.Catalog.map(row => <article key={row.Id}><DeviceArt kind={text(row, 'Kind')} /><Kicker>{text(row, 'Kind')}</Kicker><h3>{row.Title}</h3><p>{text(row, 'Summary')}</p><div className={styles.row}><strong>{money(number(row, 'Cost'), text(row, 'CurrencyCode'))}</strong><small>{number(row, 'LeadDays')} business days</small></div><Button disabled={!p.canWrite} onClick={() => p.open('Catalog', row)}>Explore & request</Button></article>)}</div></>;
  if (p.view === 'Service health') return <><Intro kicker="SERVICE HEALTH / LIVE LIST RECORDS" title="See the picture. Plan your next step." copy="Current service updates and information that helps you work around an interruption. This is not automated tenant monitoring." /><div className={styles.healthSummary}><strong>{services.filter(r => r.Status === 'Operational').length}/{services.length}</strong><span>services recorded as operating normally</span></div><div className={styles.requestList}>{services.map(row => <button key={row.Id} onClick={() => p.open('Services', row)}><ShieldCheckmark24Regular /><span><strong>{row.Title}</strong><small>{text(row, 'Summary')}</small></span><Pill value={text(row, 'Status')} /><ArrowUpRight24Regular /></button>)}</div></>;
  return <><Intro kicker="MANAGER VIEW / WORKPLACE TECHNOLOGY" title="See the friction. Help the flow." copy="Understand the support picture and review equipment requests. Only site owners can write protected decisions; this view grants no permissions." /><Reports rows={p.data.Requests.filter(r => r.Workspace === 'TechWeb')} now={p.now} doc={p.doc} />
    <Section kicker="A USEFUL NEXT STEP" title="Equipment decisions." /><RequestList p={p} rows={pending} /><Section kicker="CONTEXT THAT STAYS WITH THE REQUEST" title="Decision history." /><RequestList p={p} rows={p.data.Requests.filter(r => !!decisions(r.Id))} />
  </>;
}
export function RequestList({ p, rows }: { p: SurfaceProps; rows: Item[] }): React.ReactElement {
  return rows.length ? <div className={styles.requestList}>{rows.map(row => {
    const decision = [...p.data.Decisions].filter(r => r.RequestId === row.Id).sort((a, b) => text(b, 'Decided').localeCompare(text(a, 'Decided')))[0];
    return <button key={row.Id} onClick={() => p.open('Requests', row)}><Chat24Regular /><span><small>EH-{row.Id} / {text(row, 'Category')}</small><strong>{row.Title}</strong><small>{text(row, 'Assignee')} / {dateLabel(text(row, 'Requested'))}</small></span><Pill value={decision && row.Status !== 'Cancelled' ? text(decision, 'Outcome') : text(row, 'Status')} /><ArrowUpRight24Regular /></button>;
  })}</div> : <Empty title="A little more space to focus." />;
}
function ResourceCards({ p, rows }: { p: SurfaceProps; rows: Item[] }): React.ReactElement {
  return rows.length ? <div className={styles.resourceGrid}>{rows.map(row => {
    const reviewed = p.data.Preferences.some(r => r.ReaderEmail === p.email && r.Kind === 'Review' && r.ResourceKey === row.SeedKey);
    return <article className={styles.resource} key={row.Id}><button className={styles.resourceOpen} onClick={() => p.open('Resources', row)}><BookOpen24Regular /><Kicker>{text(row, 'Category')} / {number(row, 'ReadMinutes')} MIN</Kicker><h3>{row.Title}</h3><p>{text(row, 'Summary')}</p><span>Open guide ↗</span></button><Button disabled={!p.canWrite || p.actionBusy} appearance="subtle" onClick={() => p.toggle('Review', row.SeedKey)}>{reviewed ? 'Reviewed ✓ · undo' : 'Mark reviewed'}</Button></article>;
  })}</div> : <Empty title="A useful resource is on its way." />;
}
function Filters({ values, value, onChange }: { values: string[]; value: string; onChange: (value: string) => void }): React.ReactElement {
  return <div className={styles.pills} aria-label="Filter records">{values.map(v => <button key={v} onClick={() => onChange(v)} aria-pressed={value === v || value === 'All' && v === values[0]}>{v}</button>)}</div>;
}
function CreateButton({ p, list, label, category }: { p: SurfaceProps; list: ListName; label: string; category?: string }): React.ReactElement {
  return <Button appearance="primary" disabled={!p.canWrite} icon={<Add24Regular />} onClick={() => p.create(list, category)}>{label}</Button>;
}
function SearchResults(p: SurfaceProps): React.ReactElement {
  const types: ListName[] = ['News', 'Events', 'Resources', 'Offices', 'Requests', 'Catalog', 'Services'];
  const results = types.flatMap(list => p.data[list].filter(row => {
    if (row.Workspace && row.Workspace !== p.workspace) return false;
    if (list === 'Requests' && row.RequesterEmail !== p.email) return false;
    if (list === 'News' && !activeNews([row], p.now).length) return false;
    return `${row.Title} ${text(row, 'Summary')} ${text(row, 'Category')}`.toLowerCase().includes(p.query.toLowerCase());
  }).map(row => ({ list, row })));
  return <><Intro kicker={`ONE SEARCH / ${p.workspace.toUpperCase()}`} title={`Results for “${p.query}”`} copy={`${results.length} results across this workspace’s live content.`} /><div className={styles.searchResults}>{results.map(({ list, row }) => <button key={`${list}-${row.Id}`} onClick={() => p.open(list, row)}><Kicker>{list}</Kicker><h2>{row.Title}</h2><p>{text(row, 'Summary') || text(row, 'Category')}</p><ArrowUpRight24Regular /></button>)}</div>{!results.length && <Empty title="A different word might open a door.">Try a shorter phrase, another workspace, or clear your search.</Empty>}</>;
}
function DeviceArt({ kind }: { kind: string }): React.ReactElement {
  const id = React.useId();
  return <svg className={styles.deviceArt} viewBox="0 0 360 240" aria-hidden="true"><defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="1"><stop stopColor="#abb7e7" /><stop offset=".5" stopColor="#e9ddf9" /><stop offset="1" stopColor="#95cfdc" /></linearGradient></defs><ellipse cx="180" cy="213" rx="125" ry="10" fill="#353854" opacity=".09" />
    {kind === 'Phone' ? <><rect x="126" y="12" width="108" height="196" rx="20" fill="#424750" /><rect x="132" y="18" width="96" height="184" rx="16" fill={`url(#${id})`} /><rect x="157" y="25" width="46" height="7" rx="4" fill="#424750" /></> :
      kind === 'Headset' ? <><path d="M105 155V104C105 12 255 12 255 104V155" fill="none" stroke="#424754" strokeWidth="18" /><rect x="87" y="110" width="44" height="85" rx="20" fill="#575c6a" /><rect x="229" y="110" width="44" height="85" rx="20" fill="#575c6a" /></> :
        kind === 'Dock' ? <><path d="M75 132L260 100L290 150L102 186Z" fill="#9299b2" /><path d="M102 186L290 150V169L102 205Z" fill="#434854" /><path d="M260 103Q305 63 326 112" fill="none" stroke="#4b5060" strokeWidth="7" /></> :
          <><rect x="51" y="24" width="258" height="162" rx="9" fill="#636a78" /><rect x="58" y="31" width="244" height="146" rx="4" fill={`url(#${id})`} /><path d="M58 157Q129 30 190 135T302 48V177H58Z" fill="#6153b1" opacity=".55" /><path d="M58 173Q145 67 210 156T302 86V177H58Z" fill="#e1c0ee" opacity=".8" />{kind === 'Display' ? <path d="M168 186H193L202 210H159Z M130 214H230" stroke="#68717f" strokeWidth="6" fill="#858b99" /> : <><path d="M51 186H309L340 204Q180 224 20 204Z" fill="#b5bac5" /><path d="M20 204H340L326 212H34Z" fill="#7e8592" /></>}</>}
  </svg>;
}
