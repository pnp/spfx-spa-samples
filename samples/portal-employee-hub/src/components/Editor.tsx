import * as React from 'react';
import { Button, Checkbox, Field, Input, Select, Textarea } from '@fluentui/react-components';
import { CheckmarkCircle24Regular } from '@fluentui/react-icons';
import { type Item, type ListName, type Value, type Workspace, schema, newKey, errorMessage } from '../data/model';
import { type Repository, quote } from '../data/repository';
import { validatePlan } from '../data/domain';
import { dateInZone } from '../data/dates';
import { ErrorState, Kicker, Modal } from './ui';
import styles from './MsEmployeeHub.module.scss';

interface Props {
  repo: Repository; list: ListName; workspace: Workspace; row?: Item;
  devices: Item[]; catalog: Item[]; plans: Item[]; category?: string; catalogId?: number; deviceId?: number;
  mountNode: HTMLElement; onClose: () => void; onOpen: (row: Item) => void;
}
export default function Editor(p: Props): React.ReactElement {
  const definition = schema.find(s => s.name === p.list);
  if (!definition) throw new Error('Editor schema not found.');
  const request = p.list === 'Requests', plan = p.category === 'Time away' || p.row?.Category === 'Time away';
  const noun = ({ News: 'a story', Events: 'an event', Offices: 'a workplace', Services: 'a service', Devices: 'a device', Catalog: 'a catalog item', Market: 'a closing price', Resources: 'a resource' } as Partial<Record<ListName, string>>)[p.list];
  const defaults: Record<string, Value> = request ? {
    Title: '', Workspace: p.workspace, Category: p.category || 'General guidance', Description: '', Priority: 'Normal',
    DeviceId: p.deviceId || null, CatalogItemId: p.catalogId || null, Starts: null, Ends: null, Location: ''
  } : {
    Title: p.list === 'Market' ? 'MSFT illustration' : '', Workspace: p.workspace, Category: p.category || '', Summary: '', Body: '', ImageKey: p.workspace === 'Home' ? 'company-cover' : p.workspace === 'HRWeb' ? 'hr-cover' : 'tech-cover',
    OwnerEmail: p.repo.host.user.email, CurrencyCode: 'USD', Observed: new Date().toISOString(), Updated: new Date().toISOString(),
    Checked: null, Refresh: null, LeadDays: 0, Kind: p.list === 'Catalog' ? 'Display' : 'Laptop', Status: p.list === 'Services' ? 'Operational' : 'Ready to work',
    Published: new Date().toISOString(), Expires: new Date(Date.now() + 90 * 86400000).toISOString(), Starts: null, Ends: null,
    Due: new Date(Date.now() + 14 * 86400000).toISOString(), ReadMinutes: 4, ContentOwner: p.repo.host.user.name, Featured: false, Capacity: 100, Location: ''
  };
  const names = request ? ['Title', 'Category', 'Priority', 'Description', ...(plan ? ['Starts', 'Ends'] : p.category === 'Equipment' || p.row?.Category === 'Equipment' ? ['CatalogItemId'] : p.devices.length || p.row?.DeviceId ? ['DeviceId'] : []), 'Location'] :
    ['Title', ...definition.fields.filter(f => f.name !== 'SeedKey').map(f => f.name)];
  const [values, set] = React.useState<Record<string, Value>>(() => Object.fromEntries(names.map(name => [name, p.row ? p.row[name] ?? null : defaults[name] === undefined ? '' : defaults[name]])));
  const [savedRow, setSavedRow] = React.useState<Item>();
  const feedback = React.useRef<HTMLDivElement>(null);
  const [stage, setStage] = React.useState<'edit' | 'review' | 'saved'>('edit');
  const [dirty, setDirty] = React.useState(false), [discard, setDiscard] = React.useState(false);
  const [busy, setBusy] = React.useState(false), [error, setError] = React.useState<string>();
  React.useLayoutEffect(() => { if (error || discard) feedback.current?.scrollIntoView({ block: 'nearest' }); }, [error, discard]);
  const key = React.useRef(newKey()), id = React.useId();
  const receipt = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => { if (stage === 'saved') receipt.current?.focus(); }, [stage]);
  const close = (): void => { if (busy) return; if (dirty && stage !== 'saved') setDiscard(true); else p.onClose(); };
  const change = (name: string, value: Value): void => { set(v => ({ ...v, [name]: value })); setDirty(true); setError(undefined); };
  const validate = (): Record<string, Value> => {
    const result = { ...values };
    if (!String(result.Title || '').trim() || (request && String(result.Title).trim().length < 5)) throw new Error(request ? 'Give this a useful title of at least five characters.' : 'Enter a title.');
    result.Title = String(result.Title).trim();
    const body = request ? 'Description' : 'Summary';
    if ((request || names.includes('Body')) && String(result[body] || '').trim().length < 20) throw new Error(`Add at least twenty characters of useful ${request ? 'context' : 'summary'}.`);
    if (names.includes('Body') && String(result.Body || '').trim().length < 30) throw new Error('Add at least thirty characters of article or event detail.');
    if (p.list === 'Resources' && p.category && !p.row && !String(result.Category).trim()) throw new Error('Choose a resource category.');
    for (const [name, value] of Object.entries(result)) {
      const field = definition.fields.find(f => f.name === name);
      if (field?.required && (value === null || !String(value).trim())) throw new Error(`${label(name)} is required.`);
      if (field && ['Currency', 'Number'].includes(field.type) && value !== null) {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || (field.precision === 0 && !Number.isInteger(value))) throw new Error(`Check the value for ${label(name)}.`);
        if (['MapX', 'MapY', 'Battery'].includes(name) && value > 100) throw new Error(`${label(name)} cannot exceed 100.`);
        if (name === 'Close' && value === 0) throw new Error('Closing price must be greater than zero.');
      }
      if (name === 'CurrencyCode' && !/^[A-Z]{3}$/.test(String(value))) throw new Error('Use a three-letter uppercase currency code.');
      if (typeof value === 'string' && value.length > (['Body', 'Description', 'Summary'].includes(name) ? 12000 : 255)) throw new Error(`${name} is too long.`);
      if (['ReadMinutes', 'Capacity'].includes(name) && (typeof value !== 'number' || value < 0 || !Number.isInteger(value))) throw new Error(`${name} must be a nonnegative whole number.`);
    }
    if (plan) {
      result.Days = validatePlan(String(result.Starts).slice(0, 10), String(result.Ends).slice(0, 10), p.plans.filter(row => row.Id !== p.row?.Id), dateInZone(new Date().toISOString(), p.repo.host.site.timeZone));
      result.Starts = `${String(result.Starts).slice(0, 10)}T00:00:00Z`; result.Ends = `${String(result.Ends).slice(0, 10)}T00:00:00Z`;
    } else if (p.list === 'Events') {
      if (!result.Starts || !result.Ends || Date.parse(String(result.Ends)) <= Date.parse(String(result.Starts))) throw new Error('Choose an end date/time after the event starts.');
    }
    if (result.Published && result.Expires && Date.parse(String(result.Expires)) <= Date.parse(String(result.Published))) throw new Error('The expiry must follow publication.');
    return result;
  };
  const saving = React.useRef(false);
  const submit = async (): Promise<void> => {
    if (saving.current) return;
    saving.current = true;
    setError(undefined); setBusy(true);
    try {
      const payload = validate();
      if (p.list === 'Market') {
        const series = await p.repo.items('Market');
        const other = series.find(item => item.Id !== p.row?.Id);
        if (other && other.CurrencyCode !== payload.CurrencyCode) throw new Error(`Use the existing series currency (${other.CurrencyCode}) in the source list.`);
      }
      if (p.row) {
        const current = (await p.repo.items(p.list, `Id eq ${p.row.Id}`))[0];
        if (!current || current.etag !== p.row.etag || current.SeedKey !== p.row.SeedKey) throw new Error('This record changed or was removed. Your draft is still here. Copy your changes, then reopen the latest version.');
      }
      for (const [field, list] of [['DeviceId', 'Devices'], ['CatalogItemId', 'Catalog']] as const) {
        if (!payload[field]) continue;
        const parent = (await p.repo.items(list, `Id eq ${Number(payload[field])}`))[0];
        if (!parent || (list === 'Devices' && parent.OwnerEmail !== p.repo.host.user.email)) throw new Error('The selected equipment is no longer available. Check the selection before saving.');
      }
      if (plan) {
        const fresh = await p.repo.items('Requests', `RequesterEmail eq '${quote(p.repo.host.user.email)}' and Category eq 'Time away'`);
        payload.Days = validatePlan(String(payload.Starts).slice(0, 10), String(payload.Ends).slice(0, 10), fresh.filter(row => row.Id !== p.row?.Id), dateInZone(new Date().toISOString(), p.repo.host.site.timeZone));
      }
      if (request && !p.row) Object.assign(payload, { Workspace: p.workspace, RequesterEmail: p.repo.host.user.email, Requested: new Date().toISOString(), Status: payload.Category === 'Equipment' ? 'Awaiting approval' : 'Open', Resolved: null, Assignee: 'Not assigned' });
      if (request && payload.Category === 'Equipment' && !payload.CatalogItemId) throw new Error('Choose an equipment item.');
      if (request && !p.row && payload.Category === 'Equipment') {
        const fresh = await p.repo.items('Requests');
        if (fresh.some(row => row.RequesterEmail === p.repo.host.user.email && row.CatalogItemId === payload.CatalogItemId && !['Cancelled', 'Resolved'].includes(String(row.Status)))) throw new Error('You already have an active request for this equipment. Open it from My requests.');
      }
      const saved = p.row ? await p.repo.update(p.list, p.row, payload) : await p.repo.create(p.list, payload, key.current);
      setDirty(false); setStage('saved'); setSavedRow(saved);
    } catch (e) { setError(errorMessage(e)); }
    finally { saving.current = false; setBusy(false); }
  };
  return <Modal title={stage === 'saved' ? 'All set. Your change is saved.' : `${p.row ? 'Edit' : 'Create'} ${request ? plan ? 'a time-away plan' : 'a support request' : noun}`} mountNode={p.mountNode} onClose={close}
    actions={stage === 'saved' ? <>{savedRow && <Button onClick={() => p.onOpen(savedRow)}>Open saved item</Button>}<Button appearance="primary" onClick={p.onClose}>Done</Button></> : <><Button disabled={busy} onClick={close}>Cancel</Button>{stage === 'review' && <Button disabled={busy} onClick={() => setStage('edit')}>Back to editing</Button>}<Button appearance="primary" disabled={busy} form={id} type="submit">{busy ? 'Saving to SharePoint…' : stage === 'edit' ? 'Review your details' : p.row ? 'Save changes' : request ? 'Submit request' : 'Publish to the site'}</Button></>}>
    {stage === 'saved' ? <div className={styles.receipt} ref={receipt} tabIndex={-1}><CheckmarkCircle24Regular /><Kicker>VERIFIED IN SHAREPOINT</Kicker><h2>{String(values.Title)}</h2><p>Your record is saved in this site&apos;s {p.list.toLowerCase()} list. No email, order or calendar invitation was sent.</p><a href={p.repo.listLink(p.list)} target="_blank" rel="noreferrer">Open the source list</a></div> :
      <form id={id} onSubmit={event => { event.preventDefault(); if (stage === 'edit') { try { validate(); setError(undefined); setStage('review'); } catch (e) { setError(errorMessage(e)); } } else void submit(); }}>
        <Kicker>{stage === 'edit' ? 'A LITTLE CONTEXT. A USEFUL NEXT STEP.' : 'ONE LAST LOOK BEFORE YOU SAVE'}</Kicker>
        <p className={styles.note}>{request ? 'Demo workspace: use fictional, non-confidential details only. Site members may read these records. Never include passwords, medical, pay or personal information. This is not an emergency support channel.' : 'Your content is saved in this site and can also be maintained in the SharePoint list. Use plain text; formatting and scripts are not executed.'}</p>
        <div ref={feedback}>{error && <ErrorState error={error} />}
        {discard && <div className={styles.discard} role="alert"><strong>Leave your unsaved changes?</strong><Button onClick={() => setDiscard(false)}>Keep editing</Button><Button onClick={p.onClose}>Discard changes</Button></div>}
        </div>
        {stage === 'review' ? <dl className={styles.review}>{names.filter(name => values[name] !== null && values[name] !== '').map(name => <div key={name}><dt>{label(name)}</dt><dd>{String(values[name])}</dd></div>)}</dl> :
          <div className={styles.formGrid}>{names.map(name => {
            const field = definition.fields.find(f => f.name === name), type = name === 'Description' ? 'Note' : field?.type;
            const value = values[name], heading = label(name);
            return <Field key={name} label={heading} required={name === 'Title' || field?.required} className={type === 'Note' ? styles.wideField : undefined}>
              {type === 'Note' ? <Textarea resize="vertical" rows={name === 'Body' ? 8 : 4} value={String(value || '')} onChange={(_, d) => change(name, d.value)} maxLength={12000} required={field?.required} /> :
                type === 'Choice' || name.endsWith('Id') || name === 'ImageKey' ? <Select value={String(value ?? '')} disabled={request && name === 'Category' && (plan || p.category === 'Equipment')} onChange={(_, d) => change(name, name.endsWith('Id') ? Number(d.value) || null : d.value)}>
                  {name.endsWith('Id') ? <><option value="">Not device-specific</option>{(name === 'DeviceId' ? p.devices : p.catalog).map(row => <option key={row.Id} value={row.Id}>{row.Title}</option>)}</> :
                    name === 'ImageKey' ? ['company-cover', 'company-inset', 'company-edition', 'company-perspective', 'hr-cover', 'hr-inset', 'hr-learning', 'tech-cover', 'tech-craft'].map(key => <option key={key}>{key}</option>) : field?.choices?.map(choice => <option key={choice}>{choice}</option>)}
                </Select> : type === 'Boolean' ? <Checkbox checked={value === true} label="Feature this story on the homepage" onChange={(_, d) => change(name, d.checked === true)} /> :
                  <Input value={type === 'DateTime' ? value ? plan ? String(value).slice(0, 10) : localDateTime(String(value)) : '' : String(value ?? '')}
                    type={type === 'DateTime' ? plan ? 'date' : 'datetime-local' : type === 'Number' || type === 'Currency' ? 'number' : 'text'}
                    min={type === 'Number' || type === 'Currency' ? '0' : undefined} step={field?.precision === 2 ? '0.01' : undefined} maxLength={255} readOnly={name === 'OwnerEmail' || (name === 'CurrencyCode' && p.list === 'Market')}
                    onChange={(_, d) => change(name, type === 'Number' || type === 'Currency' ? d.value ? Number(d.value) : null : type === 'DateTime' ? d.value ? plan ? d.value : new Date(d.value).toISOString() : null : d.value)}
                    required={name === 'Title' || name === 'Starts' || name === 'Ends'} />}
            </Field>;
          })}</div>}
      </form>}
  </Modal>;
}
function label(value: string): string {
  const labels: Record<string, string> = {
    DeviceId: 'Related device', CatalogItemId: 'Equipment item', ReadMinutes: 'Reading time (minutes)',
    ImageKey: 'Editorial image', ContentOwner: 'Content owner', Workspace: 'Publish in',
    MapX: 'Map position from left (%)', MapY: 'Map position from top (%)', Battery: 'Battery health (%)',
    AssetTag: 'Asset tag', OperatingSystem: 'Operating system', OwnerEmail: 'Assigned account',
    LeadDays: 'Lead time (business days)', CurrencyCode: 'Currency code', Close: 'Closing price', Observed: 'Observation date and time'
  };
  return labels[value] || value;
}
export function localDate(date: Date): string { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
function localDateTime(value: string): string { const d = new Date(value); return `${localDate(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
