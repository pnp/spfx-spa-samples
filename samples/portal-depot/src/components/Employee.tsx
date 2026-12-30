import * as React from 'react';
import { Button, Input, Select } from '@fluentui/react-components';
import { flag, Item, numeric, text } from '../core/contracts';
import { displayDate, localTime, money, one, own, payTotals, rows, validateLeave, weekdays } from '../ui/domain';
import { useFresh } from '../ui/useFresh';
import { newKey } from './Operations';
import { Cta, Empty, Eyebrow, Facts, Failure, Head, Loading, Row, SourceLinks, useDesk } from './shared';
import styles from './DepotPortal.module.scss';

export function Employee(): React.ReactElement {
  const { data, settings, route, services, ownerDocument, run, busy } = useDesk();
  const employee = one(rows(data, 'EmployeeSamples'), 'fictional sample employee');
  if (!flag(employee, 'IsIllustrative')) throw new Error('Employee content must be explicitly illustrative.');
  const plans = own(rows(data, 'LeavePlans'), services.web.userId).filter(item => item.values.EmployeeSample === employee.id);
  const [start, setStart] = React.useState('');
  const [end, setEnd] = React.useState('');
  if (route === 'my-pay') return <Pay employee={employee} />;
  const total = plans.reduce((sum, item) => sum + weekdays(text(item, 'StartDate'), text(item, 'EndDate')), 0);
  return <><Head kicker={`People services / Fictional sample: ${employee.title}`} title={route === 'leave' ? 'Plan time away' : route === 'pay-benefits' ? 'Pay & benefits' : 'HR self-service'} lead="Illustrative HR content only. This is not your employment record, and saved plans are not leave requests or approvals." />
    <div className={styles.reading}><section className={styles.prose}>{route === 'leave' ? <>
      <div className={styles.hrNumbers}><div><strong>{numeric(employee, 'AvailableLeaveDays')}</strong><span>illustrative balance</span></div><div><strong>{total}</strong><span>weekdays in own plans</span></div></div><p>{text(settings, 'CoverGuidance')}</p>
      <form className={styles.form} onSubmit={event => {
        event.preventDefault();
        void run(async () => {
          const fresh = await services.repository.readMany(['Settings', 'EmployeeSamples', 'LeavePlans']);
          const currentEmployee = one(rows(fresh, 'EmployeeSamples').filter(item => item.id === employee.id), 'sample employee');
          const currentSettings = one(rows(fresh, 'Settings'), 'edition settings');
          const ownPlans = own(rows(fresh, 'LeavePlans'), services.web.userId).filter(item => item.values.EmployeeSample === employee.id);
          const days = validateLeave(start, end, currentSettings, currentEmployee, ownPlans);
          await services.repository.save('LeavePlans', newKey(ownerDocument, 'leave'), `${days} weekday planning note`, { EmployeeSample: employee.id, StartDate: start, EndDate: end });
          await services.repository.read('LeavePlans');
        }, 'Planning note saved and verified. No request submitted and no balance deducted.');
      }}><label>First day<Input type="date" required min={text(settings, 'PlanningStart').slice(0, 10)} max={text(settings, 'PlanningEnd').slice(0, 10)} value={start} onChange={(_, value) => setStart(value.value)} /></label><label>Last day<Input type="date" required min={text(settings, 'PlanningStart').slice(0, 10)} max={text(settings, 'PlanningEnd').slice(0, 10)} value={end} onChange={(_, value) => setEnd(value.value)} /></label><Button appearance="primary" type="submit" disabled={busy}>Save leave plan</Button></form><p>Monday–Friday inclusive. Local holidays and irregular duty patterns still need coordinator confirmation.</p><h2>My planning notes</h2>{plans.map(item => <div className={styles.savedNote} key={item.key}><strong>{displayDate(text(item, 'StartDate'))} – {displayDate(text(item, 'EndDate'))}</strong><p>{weekdays(text(item, 'StartDate'), text(item, 'EndDate'))} weekdays · not submitted</p><Button disabled={busy} onClick={() => void run(async () => { await services.repository.remove('LeavePlans', item); await services.repository.read('LeavePlans'); }, 'Planning note removed and verified.')}>Remove plan</Button></div>)}{!plans.length && <Empty>No planning notes saved.</Empty>}
    </> : route === 'pay-benefits' ? <><h2>The next payroll run</h2><p>{text(settings, 'PayIntro')}</p><p>{text(settings, 'PayCopy')}</p><h2>Benefits & relief cover</h2><p>{text(settings, 'BenefitsCopy')}</p><Cta to="my-pay">Completed sample statements</Cta><Row to="help" title="Contact the people desk" description="Prepare a note without disclosing pay on a crew board." /></> : <><p>{text(settings, 'HrIntro')}</p><div className={styles.hrNumbers}><div><strong>{numeric(employee, 'AvailableLeaveDays')}</strong><span>illustrative leave days</span></div><div><strong>{new Date(text(settings, 'PayrollDate')).getUTCDate()}</strong><span>payroll day in edition</span></div></div><Row to="leave" index="01" title="Leave planner" description="Plan weekdays and agree relief cover." /><Row to="pay-benefits" index="02" title="Pay & benefits" description="Cutoff, relief allowances and people support." /><Row to="my-pay" index="03" title="My pay - fictional sample" description="Amounts load only when you choose View statement." /><Row to="rota" index="04" title="Local sample rota" /></>}</section>
      <aside className={styles.marginNote}><Eyebrow>Edition guidance / not a live HR integration</Eyebrow><Facts pairs={[['Sample employee', employee.title], ['Planning period', `${displayDate(text(settings, 'PlanningStart'))} – ${displayDate(text(settings, 'PlanningEnd'))}`], ['Payroll date', displayDate(text(settings, 'PayrollDate'))], ['Cutoff', `${displayDate(text(settings, 'PayrollCutoff'))} · ${localTime(text(settings, 'PayrollCutoff'), text(settings, 'CompanyTimeZone'))}`], ['Company time zone', text(settings, 'CompanyTimeZone')]]} /><p>Saving a plan does not deduct entitlement. Site administrators and users with list-management rights may access own-record lists. Do not enter confidential HR information.</p><SourceLinks lists={['EmployeeSamples', 'LeavePlans', 'Settings']} /></aside></div></>;
}
function Pay({ employee }: { employee: Item }): React.ReactElement {
  const { services, settings, ownerDocument } = useDesk();
  const edition = new Date(text(settings, 'EditionDate').slice(0, 10) + 'T12:00:00Z');
  const periods = [1, 2, 3].map(offset => new Date(Date.UTC(edition.getUTCFullYear(), edition.getUTCMonth() - offset, 1)).toISOString().slice(0, 7));
  const [period, setPeriod] = React.useState(periods[0]);
  const [visible, setVisible] = React.useState(false);
  const viewRef = React.useRef<HTMLButtonElement>(null), statementRef = React.useRef<HTMLElement>(null);
  const state = useFresh(services.repository, ['PayStatements'], ownerDocument, period, visible);
  React.useEffect(() => { if (visible && state.data) statementRef.current?.focus(); }, [visible, state.data]);
  const statement = visible && state.data ? one(rows(state.data, 'PayStatements').filter(item => numeric(item, 'EmployeeSample') === employee.id && text(item, 'PeriodStart').startsWith(period)), 'completed statement for this period') : undefined;
  const totals = statement ? payTotals(statement) : undefined;
  const hide = (): void => { setVisible(false); viewRef.current?.focus(); };
  return <><Head kicker={`Pay desk / Fictional sample: ${employee.title}`} title="My pay statements" lead="Shared illustrative statements, not your actual pay. Amounts are fetched only after View statement and hidden when the period changes or you leave this page." /><div className={styles.reading}><section>
    <form className={styles.payControls} onSubmit={event => { event.preventDefault(); setVisible(true); }}><label>Completed sample period<Select value={period} onChange={(_, value) => { setVisible(false); setPeriod(value.value); }}>{periods.map(value => <option key={value} value={value}>{displayDate(`${value}-01`, { day: undefined, month: 'long' })}</option>)}</Select></label><Button ref={viewRef} appearance="primary" type="submit" disabled={visible}>View statement</Button>{visible && <Button onClick={hide}>Hide amounts</Button>}</form>
    {visible && state.loading && <Loading label="Reading the sample statement amounts…" />}{visible && state.error && <Failure error={state.error} retry={state.refresh} />}
    {statement && totals && <article className={styles.payStatement} ref={statementRef} tabIndex={-1}><Eyebrow>Fictional employee / {employee.title}</Eyebrow><h2>{displayDate(text(statement, 'PeriodStart'), { day: undefined, month: 'long' })}</h2><Facts pairs={[['Regular pay', money(numeric(statement, 'Regular'), text(statement, 'CurrencyCode'))], ['Relief & shift allowances', money(numeric(statement, 'Allowances'), text(statement, 'CurrencyCode'))], ['Gross pay', money(totals.gross, text(statement, 'CurrencyCode'))], ['Tax', money(numeric(statement, 'Tax'), text(statement, 'CurrencyCode'))], ['Benefits', money(numeric(statement, 'Benefits'), text(statement, 'CurrencyCode'))], ['Net pay', money(totals.net, text(statement, 'CurrencyCode'))]]} /><p>Period {displayDate(text(statement, 'PeriodStart'))}–{displayDate(text(statement, 'PeriodEnd'))}. Read {state.readAt ? new Date(state.readAt).toLocaleTimeString('en-GB') : 'not verified'}.</p><Button onClick={hide}>Hide statement</Button></article>}
  </section><aside className={styles.marginNote}><h2>Keep it off the crew board.</h2><p>Regular pay + allowances = gross. Gross − tax − benefits = net. Calculation uses integer cents.</p><p>For a real discrepancy, contact People Operations privately with the assignment reference. This page cannot submit a payroll correction.</p><Cta to="pay-benefits">Payroll guidance</Cta></aside></div></>;
}
