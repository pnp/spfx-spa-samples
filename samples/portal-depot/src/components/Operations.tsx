import * as React from 'react';
import { Button, Radio, RadioGroup } from '@fluentui/react-components';
import { numeric, optionalText, text } from '../core/contracts';
import { byDate, calendarFile, displayDate, isCurrentSlip, localDate, localTime, one, own, receiptMatch, related, rows, selectedDepot } from '../ui/domain';
import { useReturns } from './Dashboard';
import { assets, Cta, dateLeaf, download, Empty, eventRoute, Eyebrow, Facts, Head, Link, Row, selectedEvents, SourceLinks, TextForm, useDesk } from './shared';
import styles from './DepotPortal.module.scss';

export function newKey(document: Document, kind: string): string {
  const crypto = document.defaultView?.crypto;
  if (!crypto) throw new Error('Secure record identifiers are not available in this host.');
  return `${kind}-${crypto.randomUUID()}`;
}
export function Network(): React.ReactElement {
  const { data, route, depot, services, run, go } = useDesk();
  return <><Head kicker="ZavaCore / Field services network" title={route === 'depots' ? 'Choose your depot.' : 'Across the depots.'} lead="One service network; local shifts and editions. Changing your desk never relabels a prepared slip or an earlier invitation." />
    {route === 'company' ? <div className={styles.reading}><figure><img className={styles.heroPhoto} src={assets.crew} alt="Field services crew at work" /><figcaption>Field operations / Winter desk edition</figcaption></figure><div><Row to="depots" index="01" title="Choose your depot" description="Switch the local desk, manual, shift and returns edition together." /><Row to="handover" index="02" title="A receipt travels with the case" description="Network reference FS-12" /><Row to="people" index="03" title="Duty directory" description="Find the desk owner before moving a booking." /><Row to="home" index="04" title={`${depot.title} desk`} /></div></div>
      : <div className={styles.sites}>{rows(data, 'Depots').map(item => {
        const order = one(related(rows(data, 'ReturnOrders'), 'Depot', item.id), `${item.title} return order`);
        return <article key={item.key}><Eyebrow>{text(item, 'Code')} / {item.id === depot.id ? 'Selected depot' : 'Service location'}</Eyebrow><h2>{item.title}</h2><p>{text(item, 'Desk')}</p><Facts pairs={[['Current return point', text(order, 'ReturnPoint')], ['Edition', text(order, 'Edition')], ['Local zone', text(item, 'TimeZoneId')]]} /><Button appearance="primary" onClick={() => void run(async () => {
          const current = own((await services.repository.read('UserPreferences')).items, services.web.userId);
          await services.repository.save('UserPreferences', `u-${services.web.userId}-preferences`, 'My depot preference', { SelectedDepot: item.id }, current[0]);
          await services.repository.read('UserPreferences'); go('home');
        }, 'Depot preference saved in SharePoint.')}>{item.id === depot.id ? 'Open current desk' : `Use ${item.title}`}</Button></article>;
      })}</div>}</>;
}
export function Manual(): React.ReactElement {
  const { data, depot, route, prepare, busy, ownerDocument, run, services } = useDesk();
  const order = one(related(rows(data, 'ReturnOrders'), 'Depot', depot.id), 'current return order');
  const owner = one(rows(data, 'Contacts').filter(item => item.id === numeric(order, 'OwnerContact')), 'order owner');
  if (route === 'manual') return <div className={styles.binder}><div className={styles.binderCover}><Eyebrow>Field Operations / Desk reference</Eyebrow><h1>Service<br />manual.</h1><div className={styles.binderLabel}><Eyebrow>Issued to</Eyebrow><strong>{depot.title}</strong><small>FS / {text(depot, 'Code')} / 12</small></div><div className={styles.binderBars} aria-hidden="true" /></div><section className={styles.binderLeaves}><Eyebrow>Contents / Working edition</Eyebrow><h2>At the bench</h2><p>Start with the job. Check the site and revision before replacing a printed copy.</p><Row to="returns" index="01" title="Loan kit returns" description={`${text(order, 'ReturnPoint')} · edition ${text(order, 'Edition')}`} /><Row to="handover" index="02" title="Case handover standard" description="Network reference FS-12" /><Row to="equipment" index="03" title="Equipment issue desk" description="Prepare an issue record for the equipment coordinator." /><Eyebrow>Edition control</Eyebrow><p>A prepared slip keeps the depot printed on it.</p><Link to="depots">Change depot →</Link></section></div>;
  if (route.startsWith('slip-')) {
    const original = route.slice(5);
    if (!rows(data, 'Depots').some(item => item.key === original)) return <><Head kicker="Edition control" title="This depot slip is not registered." /><Cta to="manual">Open service manual</Cta></>;
    const slips = own(rows(data, 'PreparedSlips'), services.web.userId).filter(item => item.values.Depot === depot.id).slice().sort((a, b) => b.modified.localeCompare(a.modified));
    const slip = slips[0];
    if (original !== depot.key || !slip) return <><Head kicker="Edition control" title={original !== depot.key ? 'Different depot selected.' : 'Prepare the current edition.'} lead="Prepared slips keep their original site and source revision." /><Cta to={original !== depot.key ? 'depots' : 'returns'}>{original !== depot.key ? 'Choose depot' : 'Open work order'}</Cta></>;
    const current = isCurrentSlip(slip, order, owner, depot);
    return <article className={styles.printSlip}><Eyebrow>ZavaCore / {current ? 'Verified current bench slip' : 'Superseded prepared copy - do not use'}</Eyebrow><h1>{text(slip, 'PreparedReturnPoint')}</h1><p>Loan kit returns · {depot.title}</p><Facts pairs={[['Order', `${text(depot, 'Code')} / ${text(slip, 'PreparedEdition')}`], ['Replaces', text(slip, 'PreparedPreviousPoint')], ['Effective', displayDate(text(slip, 'PreparedEffectiveDate'))], ['Owner', text(slip, 'PreparedOwnerName')], ['Source version', text(slip, 'SourceVersion')]]} />
      <div className={styles.actions}><Button appearance="primary" disabled={!current || busy} onClick={() => void run(async () => {
        const fresh = await services.repository.readMany(['ReturnOrders', 'PreparedSlips', 'Contacts', 'Depots', 'UserPreferences']);
        const liveOrder = one(rows(fresh, 'ReturnOrders').filter(item => item.id === order.id), 'current source order');
        const liveSlip = one(rows(fresh, 'PreparedSlips').filter(item => item.id === slip.id), 'prepared slip');
        const liveOwner = one(rows(fresh, 'Contacts').filter(item => item.id === numeric(liveOrder, 'OwnerContact')), 'fresh order owner');
        if (selectedDepot(fresh, services.web.userId).id !== depot.id || !isCurrentSlip(liveSlip, liveOrder, liveOwner, depot)) throw new Error('This copy is no longer current for the selected depot. Prepare a new bench slip.');
        if (!ownerDocument.defaultView) throw new Error('Printing is unavailable in this host.');
        ownerDocument.defaultView.print();
      }, 'Print dialog requested. Physical printing is not confirmed.', false)}>Print bench slip</Button>{!current && <Button onClick={() => void prepare()} disabled={busy}>Prepare current copy</Button>}<Link to="returns">View source record →</Link></div></article>;
  }
  return <><Head kicker={`${text(depot, 'Code')} / Work order ${text(order, 'Edition')}`} title="Loan kit returns." lead={`Use the current return point for ${depot.title}.`} /><div className={styles.reading}><article className={styles.prose}><div className={styles.changeLine}><del>{text(order, 'PreviousPoint')}</del><span>→</span><strong>{text(order, 'ReturnPoint')}</strong></div><h2>At the counter</h2><p>{text(order, 'CounterInstructions')}</p><h2>Replace a bench copy</h2><p>Prepare the current slip, read its depot and edition, and print it for the bench folder. Remove superseded copies at handover.</p><Button appearance="primary" disabled={busy} onClick={() => void prepare()}>Prepare bench slip</Button></article><aside className={styles.marginNote}><Facts pairs={[['Depot', depot.title], ['Edition', text(order, 'Edition')], ['Effective', displayDate(text(order, 'EffectiveDate'))], ['Owner', owner.title]]} /><SourceLinks lists={['ReturnOrders', 'Contacts']} /></aside></div></>;
}
export function Rota(): React.ReactElement {
  const { data, depot } = useDesk();
  const employee = one(rows(data, 'EmployeeSamples'), 'fictional sample employee');
  const shifts = related(rows(data, 'Rota'), 'Depot', depot.id).filter(item => numeric(item, 'EmployeeSample') === employee.id).slice().sort(byDate('StartsAt'));
  const briefing = selectedEvents(data, depot).find(item => item.values.Depot === depot.id);
  return <><Head kicker={`Shift desk / ${depot.title}`} title="My rota." lead={`Fictional employee sample: ${employee.title}. These are not the authenticated user's assignments. Times are local to ${depot.title} (${text(depot, 'TimeZoneId')}).`} /><div className={styles.reading}><section className={styles.shiftList}>{shifts.map(item => {
    if (Date.parse(text(item, 'StartsAt')) >= Date.parse(text(item, 'EndsAt'))) throw new Error(`${item.key}: shift start must precede end.`);
    return <div key={item.key}><Eyebrow>{displayDate(localDate(text(item, 'StartsAt'), text(depot, 'TimeZoneId')))} / Edition assignment</Eyebrow><h2>{localTime(text(item, 'StartsAt'), text(depot, 'TimeZoneId'))} – {localTime(text(item, 'EndsAt'), text(depot, 'TimeZoneId'))}</h2><p>{text(item, 'Duty')}</p></div>;
  })}{!shifts.length && <Empty>No assignments published for this sample and depot.</Empty>}</section><aside className={styles.marginNote}><Eyebrow>Shift handover</Eyebrow><h2>Bring the open references.</h2><p>Flag any bench copy carrying the previous edition.</p>{briefing && <Cta to={eventRoute(briefing)}>Open crew briefing</Cta>}<Row to="depots" title="Change depot" description={depot.title} /></aside></div></>;
}
export function Notice(): React.ReactElement {
  const { data, route, depot, isSelected, selection, busy } = useDesk();
  const access = route === 'yard-bulletin';
  const notice = one(related(rows(data, 'Notices'), 'Depot', depot.id).filter(item => text(item, 'Kind') === (access ? 'Access' : 'DepotNews')), 'depot notice');
  const owner = one(rows(data, 'Contacts').filter(item => item.id === numeric(notice, 'OwnerContact')), 'notice owner');
  const event = rows(data, 'Events').find(item => item.id === notice.values.RelatedEvent);
  return <><Head kicker={`${depot.title} / ${access ? 'Duty notice' : 'Local notice'}`} title={notice.title} lead={text(notice, 'Lead')} /><div className={styles.reading}><article className={styles.prose}>{optionalText(notice, 'Body') && <p className={styles.userText}>{text(notice, 'Body')}</p>}{access && <><h2>Before the handover</h2><p>Check the staffed desk if the posted route differs. This is arrival planning, not a substitute for on-site instructions. Read status is not a formal safety acknowledgement.</p><Button disabled={busy} onClick={() => void selection('NoticeRead', notice, !isSelected('NoticeRead', notice))}>{isSelected('NoticeRead', notice) ? 'Mark unread' : 'Mark as read in my notebook'}</Button></>}{event && <Cta to={eventRoute(event)}>Open related briefing</Cta>}</article><aside className={styles.marginNote}><Facts pairs={[['Owner', owner.title], ['Desk', text(depot, 'Desk')], ['Edition', text(notice, 'Edition')], ['Published', displayDate(text(notice, 'PublishedOn'))], ...(access ? [['My read status', isSelected('NoticeRead', notice) ? 'Read' : 'Unread'] as const] : [])]} /><SourceLinks lists={['Notices']} /></aside></div></>;
}
export function Equipment(): React.ReactElement {
  const { data, depot, services, run, ownerDocument } = useDesk();
  const issues = related(own(rows(data, 'EquipmentIssues'), services.web.userId), 'Depot', depot.id).slice().sort((a, b) => b.modified.localeCompare(a.modified));
  return <><Head kicker={`Equipment desk / ${text(depot, 'Code')}`} title="Equipment issue desk." lead="Prepare a record for the receiving coordinator. Include the fixed asset label. This does not dispatch a technician." /><div className={styles.reading}><TextForm fields={[{ name: 'asset', label: 'Asset or case label', max: 50 }, { name: 'detail', label: 'What needs attention?', max: 750, multiline: true }]} label="Prepare issue record" submit={values => run(async () => {
    const asset = values.asset?.trim(), detail = values.detail?.trim();
    if (!asset || !detail || asset.length > 50 || detail.length > 750) throw new Error('Add an asset label (1–50 characters) and detail (1–750 characters).');
    await services.repository.save('EquipmentIssues', newKey(ownerDocument, 'issue'), asset, { Depot: depot.id, AssetLabel: asset, Detail: detail });
    await services.repository.read('EquipmentIssues');
  }, 'Issue record saved and verified in SharePoint. No technician has been dispatched.')} /><aside className={styles.marginNote}><Eyebrow>{depot.title} / My prepared records</Eyebrow><h2>{issues.length} on file</h2><p>Take the prepared record to {text(depot, 'Desk')}.</p>{issues.map(item => <details key={item.key}><summary>#{item.id} · {text(item, 'AssetLabel')}</summary><p className={styles.userText}>{text(item, 'Detail')}</p></details>)}{!issues.length && <Empty>No equipment records prepared.</Empty>}</aside></div></>;
}
export function ReturnControl(): React.ReactElement {
  const { depot, inspect } = useDesk();
  const { snapshot, exceptions, summary } = useReturns();
  return <><Head kicker={`${depot.title} / Dispatch register`} title="Return control." lead={`Published opening snapshot: ${summary.matched} of ${summary.received} returns matched. Own handover notes do not post changes to the source register.`} /><div className={styles.reading}><section>{exceptions.map(item => <Row key={item.key} to={`match-${text(item, 'CaseLabel').toLowerCase()}`} index={text(item, 'CaseLabel')} title={text(item, 'LoanReference')} description={summary.remaining.some(open => open.id === item.id) ? 'Needs receipt match' : 'Matched in my handover notes'} />)}{!exceptions.length && <Empty>No opening exceptions.</Empty>}</section><aside className={styles.marginNote}><Eyebrow>Own next handover</Eyebrow><h2>{summary.remaining.length} still to match</h2><p>Opening captured {displayDate(text(snapshot, 'CapturedAt'))}, {localTime(text(snapshot, 'CapturedAt'), text(depot, 'TimeZoneId'))} local.</p>{summary.invalid > 0 && <p role="alert">{summary.invalid} saved match notes no longer agree with the source. Review their candidates.</p>}<Button onClick={() => inspect('returns')}>Inspect source & calculation</Button><SourceLinks lists={['ReturnSnapshots', 'ReturnExceptions', 'HandoverMatches']} /></aside></div></>;
}
export function Receipt(): React.ReactElement {
  const { data, depot, route, services, run, busy } = useDesk();
  const exception = rows(data, 'ReturnExceptions').find(item => item.key === route.slice(6) || text(item, 'CaseLabel').toLowerCase() === route.slice(6));
  const [candidateId, setCandidateId] = React.useState('');
  if (!exception) return <><Head kicker="Return control" title="Exception not found." lead="The record may have been removed. No different case has been substituted." /><Cta to="return-control">Open return queue</Cta></>;
  const snapshot = one(rows(data, 'ReturnSnapshots').filter(item => item.id === numeric(exception, 'Snapshot')), 'exception snapshot');
  if (numeric(snapshot, 'Depot') !== depot.id) return <><Head kicker="Location check" title="This case belongs to another depot." /><Cta to="depots">Choose depot</Cta></>;
  const candidates = related(rows(data, 'ReceiptCandidates'), 'Exception', exception.id);
  const saved = own(rows(data, 'HandoverMatches'), services.web.userId).filter(item => item.values.Exception === exception.id);
  if (saved.length > 1) throw new Error('Duplicate match notes exist. Review HandoverMatches.');
  const savedCandidate = candidates.find(item => item.id === saved[0]?.values.Candidate);
  return <><Head kicker={`${depot.title} / Receipt exception`} title={`${text(exception, 'CaseLabel')} · match the receipt.`} lead={text(exception, 'Reason')} /><div className={styles.reading}><section><h2>Receiving slips</h2><p>Both the fixed case label and loan reference must match. A note never changes the published opening tally.</p><form className={styles.form} onSubmit={event => {
    event.preventDefault();
    void run(async () => {
      const fresh = await services.repository.readMany(['ReturnExceptions', 'ReceiptCandidates', 'ReturnSnapshots', 'HandoverMatches']);
      const source = one(rows(fresh, 'ReturnExceptions').filter(item => item.id === exception.id), 'fresh exception');
      const sourceSnapshot = one(rows(fresh, 'ReturnSnapshots').filter(item => item.id === numeric(source, 'Snapshot')), 'fresh snapshot');
      const candidate = one(rows(fresh, 'ReceiptCandidates').filter(item => item.id === Number(candidateId)), 'selected receipt candidate');
      if (numeric(sourceSnapshot, 'Depot') !== depot.id || !receiptMatch(source, candidate, rows(fresh, 'ReceiptCandidates'))) throw new Error('No match saved. Check both case label and loan; the exact candidate must be unambiguous and belong to this depot.');
      const existing = own(rows(fresh, 'HandoverMatches'), services.web.userId).find(item => item.values.Exception === exception.id);
      await services.repository.save('HandoverMatches', `u-${services.web.userId}-match-${exception.key}`, `Handover ${text(source, 'CaseLabel')}`, { Exception: exception.id, Candidate: candidate.id }, existing);
      await services.repository.readMany(['HandoverMatches', 'ReturnExceptions', 'ReceiptCandidates', 'ReturnSnapshots']);
    }, 'Own handover match saved and verified. The published opening tally is unchanged.');
  }}><fieldset><legend>Select the slip to carry forward</legend><RadioGroup value={candidateId} onChange={(_, value) => setCandidateId(value.value)}>{candidates.map(item => <Radio key={item.key} value={String(item.id)} label={`${text(item, 'ReceiptReference')} · ${text(item, 'CaseLabel')} / ${text(item, 'LoanReference')}`} />)}</RadioGroup></fieldset><Button appearance="primary" type="submit" disabled={busy || !candidateId}>Save receipt match</Button></form><Cta to="return-control">Return to shift queue</Cta></section><aside className={styles.marginNote}><Facts pairs={[['Fixed case', text(exception, 'CaseLabel')], ['Loan reference', text(exception, 'LoanReference')], ['Receiving counter', text(exception, 'ReceivingCounter')], ['Own saved note', savedCandidate ? text(savedCandidate, 'ReceiptReference') : 'Not yet matched']]} />{savedCandidate && !receiptMatch(exception, savedCandidate, candidates) && <p role="alert">Your earlier note is no longer a valid exact match.</p>}</aside></div></>;
}
export function Events(): React.ReactElement {
  const { data, route, depot, isSelected, selection, busy, ownerDocument, run, settings, services } = useDesk();
  const all = rows(data, 'Events');
  const detail = all.find(item => route === eventRoute(item) || route === item.key);
  if (detail) return <><Head kicker="Calendar / Staff invitation" title={detail.title} lead={text(detail, 'Lead')} /><div className={styles.reading}><article className={styles.prose}><h2>On the board</h2>{text(detail, 'AgendaFormat') === 'OrderedList' ? <ol>{text(detail, 'Agenda').split('\n').filter(Boolean).map((value, index) => <li key={index}>{value}</li>)}</ol> : <p>{text(detail, 'Agenda')}</p>}{optionalText(detail, 'Bring') && <><h2>Bring this along</h2><p>{text(detail, 'Bring')}</p></>}<div className={styles.actions}><Button appearance="primary" onClick={() => void run(async () => {
    const current = one((await services.repository.read('Events')).items.filter(item => item.id === detail.id), 'fresh event');
    download(ownerDocument, `${current.key}.ics`, calendarFile(current), 'text/calendar;charset=utf-8');
  }, 'Calendar invitation downloaded; no meeting response has been sent.', false)}>Download calendar invite</Button><Button disabled={busy} onClick={() => void selection('Agenda', detail, !isSelected('Agenda', detail))}>{isSelected('Agenda', detail) ? 'Remove from my agenda' : 'Save to my agenda'}</Button></div></article><aside className={styles.marginNote}><Facts pairs={[['When', `${displayDate(text(detail, 'StartsAt'))} · ${localTime(text(detail, 'StartsAt'), text(detail, 'TimeZoneId'))}–${localTime(text(detail, 'EndsAt'), text(detail, 'TimeZoneId'))}`], ['Time zone', text(detail, 'TimeZoneId')], ['Where', text(detail, 'Location')], ['Hosted by', text(detail, 'OwnerName')], ['My agenda', isSelected('Agenda', detail) ? 'Saved' : 'Not saved']]} /></aside></div></>;
  const events = selectedEvents(data, depot);
  const edition = Date.parse(text(settings, 'EditionDate').slice(0, 10) + 'T00:00:00Z');
  const editionDay = new Date(edition);
  const firstEnd = edition + ((7 - editionDay.getUTCDay()) % 7) * 86400000;
  const monthEnd = Date.UTC(editionDay.getUTCFullYear(), editionDay.getUTCMonth() + 1, 0);
  const windowLabel = (first: number, last: number): string => `${new Date(first).getUTCDate()}–${displayDate(new Date(last).toISOString(), { year: undefined })}`;
  const filters = [
    ['events', `All ${displayDate(text(settings, 'EditionDate'), { day: undefined, month: 'long', year: undefined })}`],
    ['events-week-one', windowLabel(edition, firstEnd)],
    ['events-week-two', windowLabel(firstEnd + 86400000, firstEnd + 7 * 86400000)],
    ['events-later', windowLabel(firstEnd + 8 * 86400000, monthEnd)]
  ];
  const filtered = events.filter(item => {
    const date = Date.parse(localDate(text(item, 'StartsAt'), text(item, 'TimeZoneId')) + 'T00:00:00Z');
    return date >= edition && date <= monthEnd && (route === 'events-week-one' ? date <= firstEnd : route === 'events-week-two' ? date > firstEnd && date <= firstEnd + 7 * 86400000 : route === 'events-later' ? date > firstEnd + 7 * 86400000 : true);
  });
  const saved = all.filter(item => isSelected('Agenda', item));
  return <><Head kicker={`ZavaCore / Calendar / ${depot.title}`} title="Events & my agenda" lead="Local briefing and network sessions for the edition. Your saved agenda retains the original event across depot changes." /><div className={styles.filterBar}>{filters.map(([to, label]) => <Link key={to} to={to} className={route === to ? styles.selected : undefined}>{label}</Link>)}</div><div className={styles.reading}><section><h2>{filters.find(([to]) => to === route)?.[1]} · {filtered.length} sessions</h2>{filtered.map(item => <div key={item.key} className={styles.eventRow}>{dateLeaf(localDate(text(item, 'StartsAt'), text(item, 'TimeZoneId')))}<Link to={eventRoute(item)}><strong>{item.title}</strong><small>{localTime(text(item, 'StartsAt'), text(item, 'TimeZoneId'))} · {text(item, 'Location')}</small></Link><Button size="small" disabled={busy} aria-label={`${isSelected('Agenda', item) ? 'Remove' : 'Save'} ${item.title} ${isSelected('Agenda', item) ? 'from' : 'to'} my agenda`} aria-pressed={isSelected('Agenda', item)} onClick={() => selection('Agenda', item, !isSelected('Agenda', item))}>{isSelected('Agenda', item) ? 'Saved' : 'Save'}</Button></div>)}{!filtered.length && <Empty>No sessions in this window.</Empty>}</section><aside className={styles.marginNote}><h2>My agenda / {saved.length}</h2>{saved.map(item => <Row key={item.key} to={eventRoute(item)} title={item.title} description={text(item, 'Location')} />)}{!saved.length && <Empty>No invitations saved.</Empty>}</aside></div></>;
}
