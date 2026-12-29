import { Item, ItemValues } from '../../core/contracts';
import { calendarFile, closingSummary, isCurrentSlip, payTotals, receiptMatch, returnSummary, validateLeave, weekdays } from '../../ui/domain';

function item(id: number, values: ItemValues, key = `record-${id}`): Item {
  return { id, key, title: `Record ${id}`, values, authorId: 7, modified: '2026-12-02T06:00:00Z', etag: '"1"' };
}
describe('depot planning and money calculations', () => {
  it('counts calendar weekdays inclusively without a browser-timezone shift', () => {
    expect(weekdays('2026-12-04', '2026-12-07')).toBe(2);
    expect(weekdays('2026-12-05', '2026-12-06')).toBe(0);
    expect(() => weekdays('2026-02-30', '2026-03-02')).toThrow('valid calendar date');
    expect(() => weekdays('2026-12-07', '2026-12-04')).toThrow('precede');
  });
  it('rejects overlapping, out-of-period and over-balance plans without deducting entitlement', () => {
    const settings = item(1, { PlanningStart: '2026-12-01', PlanningEnd: '2026-12-31' });
    const employee = item(2, { AvailableLeaveDays: 3 });
    const plans = [item(3, { StartDate: '2026-12-03', EndDate: '2026-12-04' })];
    expect(() => validateLeave('2026-12-04', '2026-12-07', settings, employee, plans)).toThrow('overlaps');
    expect(() => validateLeave('2026-11-30', '2026-12-01', settings, employee, [])).toThrow('planning period');
    expect(() => validateLeave('2026-12-07', '2026-12-08', settings, employee, plans)).toThrow('balance');
    expect(validateLeave('2026-12-07', '2026-12-07', settings, employee, plans)).toBe(1);
    expect(employee.values.AvailableLeaveDays).toBe(3);
  });
  it('reconciles fractional allowances and deductions using integer cents', () => {
    expect(payTotals(item(1, { Regular: 3320, Allowances: 284.50, Tax: 657.60, Benefits: 154 }))).toEqual({ gross: 3604.50, net: 2792.90 });
    expect(payTotals(item(2, { Regular: .1, Allowances: .2, Tax: .1, Benefits: .01 }))).toEqual({ gross: .3, net: .19 });
  });
});
describe('receipt evidence', () => {
  const exception = item(1, { Snapshot: 10, CaseLabel: 'LC-184', LoanReference: 'LN-728' });
  const exact = item(2, { Exception: 1, ReceiptReference: 'R-412', CaseLabel: 'LC-184', LoanReference: 'LN-728' });
  const wrongLoan = item(3, { Exception: 1, ReceiptReference: 'R-412B', CaseLabel: 'LC-184', LoanReference: 'LN-728B' });
  it('requires both identifiers and one unambiguous exact candidate belonging to the exception', () => {
    expect(receiptMatch(exception, exact, [exact, wrongLoan])).toBe(true);
    expect(receiptMatch(exception, wrongLoan, [exact, wrongLoan])).toBe(false);
    expect(receiptMatch(exception, exact, [exact, item(4, exact.values)])).toBe(false);
    expect(receiptMatch(exception, item(5, { ...exact.values, Exception: 99 }), [exact])).toBe(false);
  });
  describe('prepared document snapshots', () => {
    it('requires every printed fact, original depot and source version to remain current', () => {
      const depot = item(1, {});
      const owner = { ...item(2, {}), title: 'Duty owner' };
      const order = item(3, { Depot: 1, Edition: '04', PreviousPoint: 'Bay 2', ReturnPoint: 'Service Stores', EffectiveDate: '2026-12-02' });
      const slip = item(4, { Depot: 1, ReturnOrder: 3, SourceVersion: `${order.etag}|${order.modified}`, PreparedEdition: '04', PreparedPreviousPoint: 'Bay 2', PreparedReturnPoint: 'Service Stores', PreparedEffectiveDate: '2026-12-02', PreparedOwnerName: 'Duty owner' });
      expect(isCurrentSlip(slip, order, owner, depot)).toBe(true);
      expect(isCurrentSlip(slip, { ...order, etag: '"2"' }, owner, depot)).toBe(false);
      expect(isCurrentSlip(slip, order, { ...owner, title: 'New duty owner' }, depot)).toBe(false);
      expect(isCurrentSlip(item(4, { ...slip.values, PreparedPreviousPoint: 'Incorrect point' }), order, owner, depot)).toBe(false);
      expect(isCurrentSlip(slip, order, owner, item(99, {}))).toBe(false);
    });
  });
  it('reduces only the own handover remainder and detects a subsequently invalid saved note', () => {
    const snapshot = item(10, { ReceivedCount: 41, MatchedCount: 40 });
    const match = item(20, { Exception: 1, Candidate: 2 });
    expect(returnSummary(snapshot, [exception], [exact, wrongLoan], [match]).remaining).toHaveLength(0);
    expect(snapshot.values.MatchedCount).toBe(40);
    const changed = item(2, { ...exact.values, LoanReference: 'LN-NEW' });
    const result = returnSummary(snapshot, [exception], [changed, wrongLoan], [match]);
    expect(result.remaining).toHaveLength(1);
    expect(result.invalid).toBe(1);
    expect(() => returnSummary(item(10, { ReceivedCount: 41, MatchedCount: 38 }), [exception], [exact], [])).toThrow('reconcile');
  });
});
describe('closing bulletin and invitations', () => {
  const closes = [item(1, { CloseDate: '2026-11-30', ClosePrice: 68.12, Symbol: 'ZCOR', CurrencyCode: 'USD' }), item(2, { CloseDate: '2026-12-01', ClosePrice: 67.83, Symbol: 'ZCOR', CurrencyCode: 'USD' })];
  it('sorts dated facts and updates both difference and percentage after a list edit', () => {
    const original = closingSummary(closes.slice().reverse());
    expect(original.change).toBe(-.29);
    expect(original.percent).toBeCloseTo(-.4257193);
    const edited = closingSummary([closes[0], item(2, { ...closes[1].values, ClosePrice: 70.12 })]);
    expect(edited.change).toBe(2);
    expect(edited.percent).toBeCloseTo(2.936);
    expect(() => closingSummary([closes[0], item(2, { ...closes[1].values, CurrencyCode: 'EUR' })])).toThrow('one symbol/currency');
  });
  it('downloads UTC instants, escapes calendar text and folds Unicode lines by UTF-8 bytes', () => {
    const event = { ...item(1, { StartsAt: '2026-12-02T13:30:00Z', EndsAt: '2026-12-02T13:45:00Z', Location: 'Room A; North, desk', Lead: 'Bring the case.\nRead the edition.' }, 'north-brief'), title: 'Créw '.repeat(30) };
    const content = calendarFile(event, new Date('2026-12-01T10:00:00Z'));
    expect(content).toContain('DTSTART:20261202T133000Z\r\nDTEND:20261202T134500Z');
    expect(content).toContain('LOCATION:Room A\\; North\\, desk');
    expect(content).toContain('DESCRIPTION:Bring the case.\\nRead the edition.');
    expect(content).toContain('\r\n ');
    content.split('\r\n').forEach(line => expect((encodeURIComponent(line).match(/%[a-fA-F0-9]{2}|[^%]/g) || []).length).toBeLessThanOrEqual(75));
  });
});
