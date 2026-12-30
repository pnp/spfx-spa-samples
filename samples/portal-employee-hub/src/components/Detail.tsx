import * as React from 'react';
import { Button, Field, Textarea, Select } from '@fluentui/react-components';
import { type Item, type ListName, text, number, newKey, errorMessage } from '../data/model';
import type { Repository } from '../data/repository';
import { detailDependencies, dateLabel, calendar, money, isOpen } from '../data/domain';
import { useRead } from './hooks';
import { Busy, Empty, ErrorState, Kicker, Modal, Pill, download } from './ui';
import { media } from './media';
import styles from './MsEmployeeHub.module.scss';

export interface Selection { list: ListName; id: number }
interface Props {
  repo: Repository; selection: Selection; mountNode: HTMLElement; canManage: boolean; canWrite: boolean;
  onClose: () => void; onEdit: (list: ListName, row: Item) => void;
  onRequest: (category?: string, catalogId?: number, deviceId?: number) => void;
}
export default function Detail(p: Props): React.ReactElement {
  const { list, id } = p.selection;
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState<string>();
  const [message, setMessage] = React.useState(''), [decision, setDecision] = React.useState('Approved'), [decisionNote, setDecisionNote] = React.useState('');
  const [receipt, setReceipt] = React.useState(''), messageKey = React.useRef(newKey());
  const [discard, setDiscard] = React.useState(false);
  const draft = !!message.trim() || !!decisionNote.trim();
  const read = useRead(p.repo, detailDependencies(list), `${list}:${id}`, p.repo.host.document, !busy && !draft, id);
  const row = read.data?.[list].find(item => item.Id === id);
  const close = (): void => { if (busy) return; if (draft) setDiscard(true); else p.onClose(); };
  const run = async (action: () => Promise<void>, success: string): Promise<void> => {
    if (busy) return;
    setBusy(true); setError(undefined); setReceipt('');
    try { await action(); setReceipt(success); }
    catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  };
  const canEdit = p.canWrite && (p.canManage || list !== 'Requests' || row?.AuthorId === p.repo.host.user.id);
  const updateStatus = async (status: string): Promise<void> => {
    if (!row) return;
    await p.repo.update('Requests', row, { Status: status, Resolved: status === 'Resolved' ? new Date().toISOString() : null });
  };
  return <Modal title={row?.Title || 'A closer look'} mountNode={p.mountNode} onClose={close}
    actions={<><Button disabled={busy || draft || read.busy} onClick={() => { for (const name of detailDependencies(list)) p.repo.invalidate(name); read.refresh(); }}>Refresh detail</Button>{row && canEdit && ['News', 'Events', 'Resources', 'Requests', 'Market', 'Offices', 'Services', 'Devices', 'Catalog'].includes(list) && <Button disabled={busy || draft || read.busy || !!read.error} onClick={() => p.onEdit(list, row)}>Edit details</Button>}<Button appearance="primary" disabled={busy} onClick={close}>Done</Button></>}>
    {discard && <div className={styles.discard} role="alert"><strong>Leave this unsent update?</strong><Button onClick={() => setDiscard(false)}>Keep composing</Button><Button onClick={p.onClose}>Discard update</Button></div>}
    {read.busy && !row ? <Busy /> : read.error ? <ErrorState error={read.error} retry={read.refresh} /> : !row ? <Empty title="This record is no longer available.">It may have been deleted. Close this dialog and refresh the view.</Empty> : <>
      <div aria-busy={read.busy || busy}>
        {media[text(row, 'ImageKey')] && <img className={styles.readerImage} src={media[text(row, 'ImageKey')]} alt="Microsoft campaign portrait; not the author or subject of this record" />}
        <Kicker>{text(row, 'Workspace') || list} / {text(row, 'Category') || 'DETAILS'}</Kicker>
        {row.Status && <Pill value={list === 'Requests' && row.Status !== 'Cancelled' && read.data?.Decisions.some(d => d.RequestId === row.Id) ? text([...read.data.Decisions].filter(d => d.RequestId === row.Id).sort((a, b) => text(b, 'Decided').localeCompare(text(a, 'Decided')))[0], 'Outcome') : text(row, 'Status')} />}
        <p className={styles.readerDeck}>{text(row, 'Summary') || text(row, 'Description')}</p>
        {list === 'Market' && <p>{dateLabel(text(row, 'Observed'))} · {money(number(row, 'Close'), text(row, 'CurrencyCode'))} · Illustrative closing price</p>}
        {text(row, 'Body').split('\n\n').filter(Boolean).map((paragraph, i) => <p className={styles.paragraph} key={i}>{paragraph}</p>)}
        {error && <ErrorState error={error} />}
        {receipt && <p className={styles.success} role="status">{receipt}</p>}
        {['News', 'Events', 'Resources', 'Services'].includes(list) && <Button disabled={!p.canWrite || busy} onClick={() => {
          void run(() => p.repo.togglePreference(list === 'Services' ? 'Follow' : 'Bookmark', row.SeedKey), list === 'Services' ? 'Your follow preference is saved. It does not configure notifications.' : 'Your saved-items preference is updated.');
        }}>{read.data?.Preferences.some(r => r.ReaderEmail === p.repo.host.user.email && r.Kind === (list === 'Services' ? 'Follow' : 'Bookmark') && r.ResourceKey === row.SeedKey) ? list === 'Services' ? 'Following updates · unfollow' : 'Saved for later · remove' : list === 'Services' ? 'Follow updates' : 'Save for later'}</Button>}
        {list === 'Events' && <>
          <dl className={styles.review}><div><dt>When</dt><dd>{new Date(text(row, 'Starts')).toLocaleString()} – {new Date(text(row, 'Ends')).toLocaleString()}</dd></div><div><dt>Where</dt><dd>{text(row, 'Location')}</dd></div><div><dt>Capacity</dt><dd>{number(row, 'Capacity')}</dd></div></dl>
          <Button onClick={() => download(p.repo.host.document, calendar(row, new Date()), 'text/calendar;charset=utf-8', 'employee-hub-event.ics')}>Download calendar file</Button><p className={styles.note}>Downloading is not registration or an invitation.</p>
        </>}
        {list === 'Resources' && <p className={styles.note}>{text(row, 'Category') === 'Learning' ? 'Due' : 'Review date'}: {dateLabel(text(row, 'Due'))} / {number(row, 'ReadMinutes')} min read. Review actions on the page record reading only, not certification.</p>}
        {list === 'Offices' && <p>Country: {text(row, 'Country')}. This is illustrative arrival guidance; verify access and local arrangements with your host.</p>}
        {list === 'Services' && <><p>Updated {new Date(text(row, 'Updated')).toLocaleString()}. This is the latest list record, not automated monitoring.</p><Button disabled={!p.canWrite} onClick={() => p.onRequest('Service support')}>Get help with this service</Button></>}
        {list === 'Devices' && <><dl className={styles.review}>{['AssetTag', 'OperatingSystem', 'Battery', 'Location', 'Checked', 'Refresh'].map(name => <div key={name}><dt>{name}</dt><dd>{String(row[name] ?? 'Not recorded')}{name === 'Battery' ? '%' : ''}</dd></div>)}</dl><Button disabled={!p.canWrite} onClick={() => p.onRequest('Device support', undefined, row.Id)}>Get help with this device</Button></>}
        {list === 'Catalog' && <><p><strong>{money(number(row, 'Cost'), text(row, 'CurrencyCode'))}</strong> / estimated {number(row, 'LeadDays')} business days</p><Button appearance="primary" disabled={!p.canWrite} onClick={() => p.onRequest('Equipment', row.Id)}>Request this equipment</Button><p className={styles.note}>Illustrative price and lead time. No purchase or fulfillment is initiated.</p></>}
        {list === 'Requests' && read.data && <>
          <dl className={styles.review}><div><dt>Request</dt><dd>EH-{row.Id} / {text(row, 'Priority')}</dd></div><div><dt>Requested</dt><dd>{dateLabel(text(row, 'Requested'))}</dd></div><div><dt>Assigned to</dt><dd>{text(row, 'Assignee')}</dd></div>
            {row.Starts && <div><dt>Time-away plan</dt><dd>{dateLabel(text(row, 'Starts'), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })} – {dateLabel(text(row, 'Ends'), { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })} / {number(row, 'Days')} weekdays. Not an approved absence.</dd></div>}
            {row.DeviceId && read.data.Devices.filter(device => device.Id === row.DeviceId).map(device => <div key={device.Id}><dt>Related device</dt><dd>{device.Title} / {text(device, 'AssetTag')}</dd></div>)}
            {row.CatalogItemId && read.data.Catalog.filter(item => item.Id === row.CatalogItemId).map(item => <div key={item.Id}><dt>Equipment & estimate</dt><dd>{item.Title}<br />{money(number(item, 'Cost'), text(item, 'CurrencyCode'))} / {number(item, 'LeadDays')} business days. Illustrative; no order is placed.</dd></div>)}
          </dl>
          <h3>The conversation</h3><div className={styles.thread}>{read.data.Messages.filter(m => m.RequestId === row.Id).sort((a, b) => text(a, 'Sent').localeCompare(text(b, 'Sent'))).map(m => <article key={m.Id}><small>Site contributor / {new Date(text(m, 'Sent')).toLocaleString()}</small><p>{text(m, 'Body')}</p></article>)}</div>
          {p.canWrite && <form onSubmit={e => { e.preventDefault(); void run(async () => {
            if (message.trim().length < 10) throw new Error('Add at least ten characters of useful context.');
            await p.repo.create('Messages', { Title: `Update on EH-${row.Id}`, RequestId: row.Id, Body: message.trim(), Sent: new Date().toISOString() }, messageKey.current);
            setMessage(''); messageKey.current = newKey();
          }, 'Your update is saved in the conversation. No notification was sent.'); }} className={styles.reply}>
            <Field label="Add an update" required hint="Fictional, non-confidential details only."><Textarea value={message} onChange={(_, d) => setMessage(d.value)} rows={4} maxLength={4000} required /></Field>
            <Button appearance="primary" type="submit" disabled={busy || message.trim().length < 10}>{busy ? 'Saving…' : 'Send update'}</Button>
          </form>}
          {canEdit && row.Category !== 'Equipment' && <div className={styles.actions}>{isOpen(row) ? <Button disabled={busy} onClick={() => { void run(() => updateStatus('Resolved'), 'This request is now resolved.'); }}>Confirm resolution</Button> : row.Status === 'Resolved' ? <Button disabled={busy} onClick={() => { void run(() => updateStatus('Open'), 'This request has been reopened.'); }}>Reopen request</Button> : null}
            {p.canManage && isOpen(row) && ['In progress', 'Awaiting you', 'Open'].filter(status => status !== row.Status).map(status => <Button key={status} disabled={busy} onClick={() => { void run(() => updateStatus(status), `Status changed to ${status}.`); }}>Set {status.toLowerCase()}</Button>)}
          </div>}
          {row.Category === 'Equipment' && <>
            <h3>Decision history</h3>{read.data.Decisions.filter(d => d.RequestId === row.Id).map(d => <article className={styles.decision} key={d.Id}><Pill value={text(d, 'Outcome')} /><p>{text(d, 'Note')}</p><small>{dateLabel(text(d, 'Decided'))}</small></article>)}
            {canEdit && row.Status === 'Awaiting approval' && <Button disabled={busy} onClick={() => { void run(() => updateStatus('Cancelled'), 'Equipment request cancelled. No order was placed.'); }}>Cancel equipment request</Button>}
            {p.canManage && row.RequesterEmail !== p.repo.host.user.email && row.Status === 'Awaiting approval' && !read.data.Decisions.some(d => d.RequestId === row.Id) && <form className={styles.reply} onSubmit={e => {
              e.preventDefault(); void run(async () => {
                if (decisionNote.trim().length < 10) throw new Error('Add a decision note of at least ten characters.');
                await p.repo.create('Decisions', { Title: `Decision on EH-${row.Id}`, RequestId: row.Id, Outcome: decision, Note: decisionNote.trim(), Decided: new Date().toISOString() }, `decision-${row.Id}-${row.etag.replace(/"/g, '')}`);
                setDecisionNote('');
              }, 'The decision was saved in the protected decisions list. This does not place an order.');
            }}><h3>Owner decision</h3><Field label="Outcome"><Select value={decision} onChange={(_, d) => setDecision(d.value)}><option>Approved</option><option>Changes requested</option></Select></Field><Field label="Decision note" required><Textarea value={decisionNote} onChange={(_, d) => setDecisionNote(d.value)} required maxLength={2000} /></Field><Button disabled={busy} type="submit" appearance="primary">Save decision</Button></form>}
          </>}
        </>}
        <div className={styles.provenance}><a href={p.repo.listLink(list)} target="_blank" rel="noreferrer">Open editable source list ↗</a><span>Read {read.at?.toLocaleTimeString()}</span></div>
      </div>
    </>}
  </Modal>;
}
