import * as React from 'react';
import { Button } from '@fluentui/react-components';
import { scaleLinear } from 'd3-scale';
import { line } from 'd3-shape';
import { flag, Item, numeric, optionalText, text } from '../core/contracts';
import { byOrder, closingSummary, displayDate, localDate, localTime, minuteTime, money, one, own, related, returnSummary, rows } from '../ui/domain';
import { articleImage, articleRoute, assets, Cta, dateLeaf, Empty, eventRoute, Eyebrow, Link, Row, selectedEvents, useDesk } from './shared';
import styles from './DepotPortal.module.scss';

export function YardDrawing(): React.ReactElement {
  const { data, depot } = useDesk();
  const order = one(related(rows(data, 'ReturnOrders'), 'Depot', depot.id), 'current return order');
  const north = text(depot, 'DrawingKind') === 'NorthYard';
  return <figure className={styles.model}>
    {north ? <div className={styles.annotatedYard}><img src={assets.yard} alt="Illustrative axonometric model of the depot, with the current return building highlighted." />
      <svg viewBox="22 38 766 416" role="img" aria-label={`Previous: ${text(order, 'PreviousPoint')}. Current: ${text(order, 'ReturnPoint')}.`}>
        <g fill="none" strokeWidth="1.25"><path d="M260 278 149 353H47" stroke="currentColor" strokeDasharray="4 3" /><path d="m576 172 64-89h104" stroke="#963c20" /></g>
        <g fontFamily="Consolas,monospace" fontSize="13" fill="currentColor"><text x="47" y="372">01 / {text(order, 'PreviousPoint').toUpperCase()}</text><text x="555" y="75">02 / {text(order, 'ReturnPoint').toUpperCase()}</text></g>
      </svg></div>
      : <svg className={styles.quayPlan} viewBox="0 0 640 290" role="img" aria-label={`Illustrative intake plan. Previous: ${text(order, 'PreviousPoint')}. Current: ${text(order, 'ReturnPoint')}.`}>
        <g fill="none" stroke="#829b8f">{[170, 190, 210, 230, 250].map(y => <path key={y} d={`M30 ${y} Q70 ${y - 10} 110 ${y} T190 ${y} T270 ${y} T350 ${y} T430 ${y} T510 ${y} T610 ${y}`} />)}</g>
        <path d="m60 148 145-80 320 30 55 48-135 52Z" fill="#c6c1ac" stroke="#424940" /><path d="m130 111 57-32 89 9-45 38Z" fill="#f3eddb" stroke="#454b40" />
        <path d="m340 125 64-34 97 14-50 37Z" fill="#ff8546" stroke="#454b40" /><path d="m204 139 62-30 118 18" fill="none" stroke="#c94c1c" strokeWidth="5" />
        <g fill="currentColor" fontFamily="Consolas,monospace" fontSize="14"><text x="40" y="55">01 / {text(order, 'PreviousPoint').toUpperCase()}</text><text x="365" y="62">02 / {text(order, 'ReturnPoint').toUpperCase()}</text></g>
      </svg>}
    <figcaption>{text(depot, 'Code')}.{text(order, 'Edition')} &nbsp; / &nbsp; {text(order, 'PreviousPoint')} → {text(order, 'ReturnPoint')}</figcaption>
  </figure>;
}
export function useReturns(): { snapshot: Item; exceptions: readonly Item[]; summary: ReturnType<typeof returnSummary> } {
  const { data, depot, services } = useDesk();
  const snapshot = one(related(rows(data, 'ReturnSnapshots'), 'Depot', depot.id), 'opening return snapshot');
  const exceptions = related(rows(data, 'ReturnExceptions'), 'Snapshot', snapshot.id);
  const matches = own(rows(data, 'HandoverMatches'), services.web.userId).filter(match => exceptions.some(item => item.id === numeric(match, 'Exception')));
  return { snapshot, exceptions, summary: returnSummary(snapshot, rows(data, 'ReturnExceptions'), rows(data, 'ReceiptCandidates'), matches) };
}
export function StockChart({ detailed = false }: { detailed?: boolean }): React.ReactElement {
  const { data } = useDesk();
  const summary = closingSummary(rows(data, 'ShareCloses'));
  const prices = summary.sorted.map(item => numeric(item, 'ClosePrice'));
  const min = Math.min(...prices), max = Math.max(...prices), padding = Math.max((max - min) * .18, .05);
  const x = scaleLinear().domain([0, prices.length - 1]).range([28, 492]);
  const y = scaleLinear().domain([min - padding, max + padding]).range([140, 16]);
  const path = line<number>().x((_, index) => x(index)).y(value => y(value))(prices) || '';
  return <figure className={styles.stockChart} aria-label={`${text(summary.latest, 'Symbol')} closing-price bulletin`}>
    <svg viewBox="0 0 520 170" role="img" aria-label={`${prices.length} dated closes. Latest ${money(numeric(summary.latest, 'ClosePrice'), text(summary.latest, 'CurrencyCode'))}; change ${summary.change.toFixed(2)}, ${summary.percent.toFixed(2)} percent.`}>
      {[40, 90, 140].map(value => <line key={value} x1="20" x2="500" y1={value} y2={value} stroke="currentColor" opacity=".18" />)}
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" />
      {prices.map((price, index) => <circle key={summary.sorted[index].key} cx={x(index)} cy={y(price)} r="3.5" fill="currentColor"><title>{displayDate(text(summary.sorted[index], 'CloseDate'))}: {price.toFixed(2)}</title></circle>)}
      <text x="25" y="163" fill="currentColor" fontSize="11">{displayDate(text(summary.sorted[0], 'CloseDate'), { year: undefined })}</text>
      <text x="492" y="163" textAnchor="end" fill="currentColor" fontSize="11">{displayDate(text(summary.latest, 'CloseDate'), { year: undefined })}</text>
    </svg>
    <figcaption>Illustrative closes · {text(summary.latest, 'CurrencyCode')} · as of {displayDate(text(summary.latest, 'CloseDate'))}</figcaption>
    <table className={detailed ? styles.table : styles.srOnly}><caption>Exact closing prices</caption><thead><tr><th scope="col">Session</th><th scope="col">Close ({text(summary.latest, 'CurrencyCode')})</th></tr></thead><tbody>{summary.sorted.map(item => <tr key={item.key}><th scope="row">{displayDate(text(item, 'CloseDate'))}</th><td>{numeric(item, 'ClosePrice').toFixed(2)}</td></tr>)}</tbody></table>
  </figure>;
}
function ReturnBand(): React.ReactElement {
  const { data, depot, isSelected, inspect } = useDesk();
  const headingId = React.useId();
  const { snapshot, summary } = useReturns();
  const bulletin = one(related(rows(data, 'Notices'), 'Depot', depot.id).filter(item => text(item, 'Kind') === 'Access'), 'access bulletin');
  return <section className={styles.returnBand} aria-labelledby={headingId}>
    <div><Eyebrow>Service register / {depot.title}</Eyebrow><h2 id={headingId}>Return control.</h2><p className={styles.signalNumber}>{summary.matched}<small> / {summary.received}</small></p><p>Receipts matched at opening · {displayDate(text(snapshot, 'CapturedAt'), { year: undefined })}, {localTime(text(snapshot, 'CapturedAt'), text(depot, 'TimeZoneId'))}</p>
      {summary.received ? <meter min={0} max={summary.received} value={summary.matched} aria-label={`${summary.matched} of ${summary.received} receipts matched at opening`} /> : <p>No returns received.</p>}
      <Button appearance="transparent" onClick={() => inspect('returns')}>Inspect source & calculation ↗</Button></div>
    <div className={styles.queue}><Eyebrow>My handover notebook / {summary.remaining.length} open</Eyebrow><h3>{summary.remaining.length ? 'Unpaired at the counter' : 'All own matches prepared'}</h3>
      {summary.remaining.map(item => <Row key={item.key} to={`match-${text(item, 'CaseLabel').toLowerCase()}`} index={text(item, 'CaseLabel')} title={text(item, 'LoanReference')} description="Needs receipt match" />)}
      <Link to="return-control">Open return control →</Link></div>
    <aside className={styles.dutyBill}><Eyebrow>Duty notice / {isSelected('NoticeRead', bulletin) ? 'Read' : 'Unread'}</Eyebrow><h3>{bulletin.title}</h3><p>Current arrival instructions · {depot.title}</p><Cta to="yard-bulletin">Read site notice</Cta></aside>
  </section>;
}
function ToolsAndEvents(): React.ReactElement {
  const { data, settings, depot, isSelected, selection, busy } = useDesk();
  const tools = rows(data, 'Tools').slice().sort(byOrder).filter(item => isSelected('ToolPin', item, flag(item, 'DefaultPinned')));
  const events = selectedEvents(data, depot);
  return <div className={styles.counter}><section><div className={styles.sectionHeading}><div><Eyebrow>Shift desk / Quick issue</Eyebrow><h2>My Tools</h2></div><Link to="my-tools">Edit tools</Link></div><p>{text(settings, 'ToolIntro')}</p><div className={styles.toolGrid}>{tools.map(item => <Link key={item.key} to={text(item, 'Route')} className={styles.tool}><span className={styles.toolSymbol} aria-hidden="true">{text(item, 'Icon') === 'clock' ? '◷' : text(item, 'Icon') === 'book' ? '▤' : '↗'}</span><strong>{item.title}</strong><small>{text(item, 'Description')}</small></Link>)}</div>{!tools.length && <Empty>No tools pinned. The complete shelf is still available.</Empty>}</section>
    <section><div className={styles.sectionHeading}><div><Eyebrow>What’s on / Edition diary</Eyebrow><h2>Upcoming events</h2></div><Link to="events">Full calendar · {events.length} sessions</Link></div>{events.slice(0, 5).map(item => <div key={item.key} className={styles.eventRow}>{dateLeaf(localDate(text(item, 'StartsAt'), text(item, 'TimeZoneId')))}<Link to={eventRoute(item)}><strong>{item.title}</strong><small>{localTime(text(item, 'StartsAt'), text(item, 'TimeZoneId'))} · {text(item, 'Location')}</small></Link><Button size="small" disabled={busy} aria-label={`${isSelected('Agenda', item) ? 'Remove' : 'Save'} ${item.title} ${isSelected('Agenda', item) ? 'from' : 'to'} my agenda`} aria-pressed={isSelected('Agenda', item)} onClick={() => selection('Agenda', item, !isSelected('Agenda', item))}>{isSelected('Agenda', item) ? 'Saved' : 'Save'}</Button></div>)}{!events.length && <Empty>No sessions published.</Empty>}</section></div>;
}
function NewsWire(): React.ReactElement {
  const { data } = useDesk();
  const articles = rows(data, 'Articles').filter(item => text(item, 'Kind') === 'Feature' || text(item, 'Kind') === 'Bulletin').slice().sort(byOrder);
  const features = articles.filter(item => text(item, 'Kind') === 'Feature');
  const main = features[0], others = features.slice(1), bulletins = articles.filter(item => text(item, 'Kind') === 'Bulletin');
  return <section className={styles.newsWire}><div className={styles.sectionHeading}><div><Eyebrow>Company news / Editor’s selection</Eyebrow><h2>Across the yards.</h2></div><Link to="newsroom">Newsroom · {articles.length} stories ↗</Link></div>
    <div className={styles.newsGrid}>{main ? <article className={styles.newsCover}><Link to={articleRoute(main)}>{articleImage(main) && <img src={articleImage(main)} alt={optionalText(main, 'ImageAlt') || ''} />}<div><Eyebrow>{text(main, 'Topic')} / {displayDate(text(main, 'PublishedOn'), { year: undefined })}</Eyebrow><h3>{main.title}</h3></div></Link><p>{text(main, 'Deck')}</p><small>{text(main, 'AuthorName')}</small></article> : <Empty>No stories published.</Empty>}
      <div className={styles.newsStack}>{others.map(item => <article key={item.key} className={styles.newsBrief}><Link to={articleRoute(item)}>{articleImage(item) && <img src={articleImage(item)} alt={optionalText(item, 'ImageAlt') || ''} />}<div><Eyebrow>{text(item, 'Topic')} / {displayDate(text(item, 'PublishedOn'), { year: undefined })}</Eyebrow><h3>{item.title}</h3></div></Link><p>{text(item, 'Deck')}</p></article>)}</div></div><div className={styles.bulletinWire} aria-label="Latest desk bulletins">{bulletins.slice(0, 3).map(item => <Link key={item.key} to={articleRoute(item)}><small>{displayDate(text(item, 'PublishedOn'), { year: undefined })} / {text(item, 'Topic')}</small><strong>{item.title}</strong></Link>)}</div></section>;
}
function CrewRoom(): React.ReactElement {
  const { data, settings, depot } = useDesk();
  const employee = one(rows(data, 'EmployeeSamples'), 'illustrative employee');
  if (!flag(employee, 'IsIllustrative')) throw new Error('The HR record must be explicitly illustrative.');
  const dining = one(related(rows(data, 'Dining'), 'Depot', depot.id), 'dining service');
  const menu = related(rows(data, 'Menus'), 'DiningService', dining.id).find(item => text(item, 'MenuDate').slice(0, 10) === text(settings, 'EditionDate').slice(0, 10));
  return <div className={styles.crewRoom}><section><Eyebrow>People services / Fictional employee sample</Eyebrow><h2>HR self-service</h2><p>{text(settings, 'HrIntro')}</p><div className={styles.hrNumbers}><div><strong>{numeric(employee, 'AvailableLeaveDays')}</strong><span>sample annual leave days available</span></div><div><strong>{new Date(text(settings, 'PayrollDate')).getUTCDate()}</strong><span>{displayDate(text(settings, 'PayrollDate'), { day: undefined, month: 'long', year: undefined })} pay date</span></div></div><p>{employee.title} is illustrative, not your employment record.</p><div className={styles.actions}><Link to="my-pay">My pay statements</Link><Link to="leave">Plan time away</Link><Link to="pay-benefits">Pay & benefits</Link><Link to="hr">HR service centre</Link></div></section>
    <section><Eyebrow>Lunch / Edition {displayDate(text(settings, 'EditionDate'), { year: undefined })}</Eyebrow><h2>{dining.title}</h2><p>{depot.title} · {minuteTime(numeric(dining, 'OpensMinute'))}–{minuteTime(numeric(dining, 'ClosesMinute'))}</p>{menu ? <><div className={styles.menuLine}><Eyebrow>Hot counter</Eyebrow><strong>{text(menu, 'MainDish')}</strong></div><div className={styles.menuLine}><Eyebrow>Vegetarian</Eyebrow><strong>{text(menu, 'VegetarianDish')}</strong></div></> : <Empty>No menu published for this edition date.</Empty>}<p className={styles.price}>Crew plate {money(numeric(dining, 'PlatePrice'), text(dining, 'CurrencyCode'))} · soup {money(numeric(dining, 'SoupPrice'), text(dining, 'CurrencyCode'))}</p><Link to="lunch">See the week’s menu →</Link></section></div>;
}
function ClosingRow(): React.ReactElement {
  const { data, inspect } = useDesk();
  const leadership = rows(data, 'Articles').filter(item => text(item, 'Kind') === 'Leadership');
  const close = closingSummary(rows(data, 'ShareCloses'));
  return <div className={styles.closing}><section><Eyebrow>Message from the CEO / Edition letter</Eyebrow>{leadership.map(item => <React.Fragment key={item.key}><h2>{item.title}</h2>{optionalText(item, 'Quote') && <blockquote>{text(item, 'Quote')}</blockquote>}<p className={styles.ceoSign}>{text(item, 'AuthorName')}<small>Chief Executive Officer · ZavaCore</small></p><Link to="ceo-letter">Read the full letter →</Link></React.Fragment>)}{!leadership.length && <Empty>No leadership letter published.</Empty>}</section>
    <section><Eyebrow>Stock / Corporate treasury</Eyebrow><h2>ZavaCore shares</h2><p className={styles.marketValue}><strong className={styles.closePrice}>{money(numeric(close.latest, 'ClosePrice'), text(close.latest, 'CurrencyCode'))}</strong><span>{text(close.latest, 'Symbol')} · {text(close.latest, 'CurrencyCode')}</span></p><StockChart /><p>{close.change > 0 ? '+' : ''}{close.change.toFixed(2)} / {close.percent.toFixed(2)}% vs prior close</p><div className={styles.actions}><Link to="share-price">View price history →</Link><Button appearance="transparent" onClick={() => inspect('stock')}>Inspect data ↗</Button></div></section></div>;
}
export default function Dashboard(): React.ReactElement {
  const { data, depot, settings, prepare, busy } = useDesk();
  const order = one(related(rows(data, 'ReturnOrders'), 'Depot', depot.id), 'current return order');
  const shifts = related(rows(data, 'Rota'), 'Depot', depot.id).slice().sort((a, b) => text(a, 'StartsAt').localeCompare(text(b, 'StartsAt')));
  const shift = shifts[0];
  if (shift && Date.parse(text(shift, 'EndsAt')) <= Date.parse(text(shift, 'StartsAt'))) throw new Error('A shift ends before it starts.');
  const news = one(related(rows(data, 'Notices'), 'Depot', depot.id).filter(item => text(item, 'Kind') === 'DepotNews'), 'depot news notice');
  const owner = one(rows(data, 'Contacts').filter(item => item.id === numeric(order, 'OwnerContact')), 'order owner');
  const brief = rows(data, 'Events').find(item => item.id === news.values.RelatedEvent);
  const times = shift ? `${localTime(text(shift, 'StartsAt'), text(depot, 'TimeZoneId'))} – ${localTime(text(shift, 'EndsAt'), text(depot, 'TimeZoneId'))}` : 'No shift published';
  return <><Link to="rota" className={styles.mobileTask}>Sample rota · {times}</Link><div className={styles.dispatch}><section className={styles.drawing}><Eyebrow>Depot Dispatch / Edition {displayDate(text(settings, 'EditionDate'))}</Eyebrow><h1>{depot.title}</h1><Link to="depots" className={styles.siteSwitch}>Service yard / Change depot ↗</Link><YardDrawing /><div className={styles.fieldFoot}><div><Eyebrow>01 / Depot news</Eyebrow><Link to="notice">{news.title}</Link><Eyebrow>02 / Next briefing</Eyebrow>{brief ? <Link to={eventRoute(brief)}>Crew briefing / {localTime(text(brief, 'StartsAt'), text(brief, 'TimeZoneId'))}</Link> : <span>No briefing published</span>}</div><div><Eyebrow>Field tools</Eyebrow><Link to="manual">Service manual ↗</Link><Link to="equipment">Prepare equipment note ↗</Link></div></div></section>
      <aside className={styles.shiftRail}><Eyebrow>Change Press / Current edition</Eyebrow><div className={styles.ticket}><Eyebrow>Work order / Loan kit returns</Eyebrow><h2>Returns<br />moved.</h2><p className={styles.previous}>Previous &nbsp; {text(order, 'PreviousPoint')}</p><strong>Now: {text(order, 'ReturnPoint')}</strong><small>Edition {text(order, 'Edition')} / Effective {displayDate(text(order, 'EffectiveDate'), { year: undefined })}</small><Button appearance="primary" disabled={busy} onClick={() => void prepare()}>Prepare bench slip</Button></div><div className={styles.railShift}><Eyebrow>Fictional sample shift / {depot.title}</Eyebrow><h2>{times}</h2><div className={styles.actions}><Cta to="rota">My rota</Cta><Link to="people">Duty contacts</Link></div></div><div className={styles.railOwner}><img src={assets.worker} alt="" /><Link to="returns">Service operations / {owner.title} ↗</Link></div></aside></div>
    <div className={styles.edition}><ReturnBand /><ToolsAndEvents /><NewsWire /><CrewRoom /><ClosingRow /></div></>;
}
