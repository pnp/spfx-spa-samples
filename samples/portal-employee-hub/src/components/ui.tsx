import * as React from 'react';
import { createPortal } from 'react-dom';
import { Button, MessageBar, MessageBarBody, Spinner } from '@fluentui/react-components';
import { Dismiss24Regular, ArrowRight24Regular } from '@fluentui/react-icons';
import styles from './MsEmployeeHub.module.scss';

export function Wordmark(): React.ReactElement {
  return <span className={styles.wordmark}><span aria-hidden="true"><i /><i /><i /><i /></span><b>Microsoft</b></span>;
}
export function Kicker({ children }: { children: React.ReactNode }): React.ReactElement { return <p className={styles.kicker}>{children}</p>; }
export function Section({ kicker, title, action }: { kicker: string; title: string; action?: React.ReactNode }): React.ReactElement {
  return <div className={styles.sectionTitle}><div><Kicker>{kicker}</Kicker><h2>{title}</h2></div>{action}</div>;
}
export function LinkButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }): React.ReactElement {
  return <Button appearance="transparent" onClick={onClick} icon={<ArrowRight24Regular />} iconPosition="after">{children}</Button>;
}
export function ErrorState({ error, retry }: { error: string; retry?: () => void }): React.ReactElement {
  return <MessageBar intent="error"><MessageBarBody><strong>We couldn&apos;t complete that.</strong> {error} {retry && <Button size="small" onClick={retry}>Try again</Button>}</MessageBarBody></MessageBar>;
}
export function Empty({ title = 'A little room for what comes next.', children }: { title?: string; children?: React.ReactNode }): React.ReactElement {
  return <div className={styles.empty}><h3>{title}</h3><p>{children || 'No records match this view. Try another filter, or add content through the source list.'}</p></div>;
}
export function Busy({ label = 'Reading live SharePoint data…' }: { label?: string }): React.ReactElement { return <div className={styles.loading} aria-busy="true"><Spinner label={label} /></div>; }
export function Modal({ title, children, actions, onClose, mountNode }: { title: string; children: React.ReactNode; actions?: React.ReactNode; onClose: () => void; mountNode: HTMLElement }): React.ReactElement {
  const origin = React.useRef(mountNode.ownerDocument.activeElement);
  const dialog = React.useRef<HTMLDialogElement>(null), id = React.useId();
  React.useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => {
      element?.close();
      const target = origin.current;
      if (target && 'focus' in target && typeof target.focus === 'function' && target.isConnected) target.focus();
    };
  }, []);
  return createPortal(<dialog ref={dialog} className={styles.dialog} aria-labelledby={id} onCancel={event => { event.preventDefault(); onClose(); }} onKeyDown={event => {
    if (event.key !== 'Tab') return;
    const elements = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex]')).filter(element => element.tabIndex >= 0 && !element.hasAttribute('disabled') && element.getClientRects().length > 0);
    const first = elements[0], last = elements[elements.length - 1], active = mountNode.ownerDocument.activeElement;
    if (first && last && (event.shiftKey ? active === first : active === last)) {
      event.preventDefault(); (event.shiftKey ? last : first).focus();
    }
  }} onClick={event => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
  }}>
    <div className={styles.dialogHeader}><h2 id={id}>{title}</h2><Button appearance="subtle" aria-label="Close dialog" icon={<Dismiss24Regular />} onClick={onClose} /></div>
    <div className={styles.dialogContent}>{children}</div>{actions && <div className={styles.dialogActions}>{actions}</div>}
  </dialog>, mountNode);
}
export function Pill({ value }: { value: string }): React.ReactElement {
  return <span className={styles.pill} data-tone={['Resolved', 'Approved', 'Operational', 'Ready to work'].includes(value) ? 'good' : ['Awaiting you', 'Awaiting approval', 'Investigating', 'Changes requested', 'Update available'].includes(value) ? 'warm' : 'neutral'}>{value}</span>;
}
export function download(doc: Document, content: string, type: string, filename: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = doc.createElement('a'); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
