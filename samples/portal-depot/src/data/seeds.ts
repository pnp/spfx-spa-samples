import { FieldValue, ListKey } from '../core/contracts';
import { COUNTS, SCHEMA } from './schema';
import { localTimeToUtc } from './validation';

export interface SeedReference { readonly list: ListKey; readonly key: string }
export interface SeedRecord {
  readonly list: ListKey;
  readonly key: string;
  readonly title: string;
  readonly values: Readonly<Record<string, FieldValue | SeedReference>>;
}
export const SAMPLE_DISCLOSURE = 'Fictional illustrative reference records — December 2026 edition. Not actual dispatch, HR, payroll or market-feed data.';
const ref = (list: ListKey, key: string): SeedReference => ({ list, key });

/** Provisioning input and explicitly isolated preview input only; never a runtime read fallback. */
export function createSeeds(timeZone: string): readonly SeedRecord[] {
  const result: SeedRecord[] = [];
  const add = (list: ListKey, key: string, title: string, values: SeedRecord['values']): void => { result.push({ list, key, title, values }); };
  const instant = (date: string, time: string): string => localTimeToUtc(`${date}T${time}`, timeZone);
  add('Settings', 'edition', 'ZavaCore / Fictional December 2026 edition', {
    EditionDate: '2026-12-02', PlanningStart: '2026-12-02', PlanningEnd: '2026-12-31', CompanyTimeZone: timeZone, CurrencyCode: 'USD',
    HrIntro: 'Illustrative employee services: find shift allowances, relief cover and the people desk for your next time correction.',
    CoverGuidance: 'Check the selected depot’s rota and agree relief cover with the duty coordinator before requesting leave. Saved plans are not approval requests and do not deduct entitlement.',
    PayIntro: 'Rostered time, approved relief cover and travel supplements close on the same payroll run. All employee and payroll examples here are fictional.',
    PayCopy: 'Take a missing allowance reference to reception before noon on Friday 11 December. Quote the depot and shift date. The December payroll is dated Monday 21 December.',
    BenefitsCopy: 'People Operations holds a weekly drop-in for travel between depots and replacement workwear. Bring the assignment reference so the desk can distinguish a relief shift from a permanent move.',
    PayrollDate: '2026-12-21', PayrollCutoff: instant('2026-12-11', '12:00'),
    ToolIntro: 'Your working set for a shift. Change what is on the counter; the full shelf stays available.',
    HelpIntro: 'Field support for the people working the yard, stores and receiving counters. Preparation notes do not submit a service request.'
  });
  add('Depots', 'north', 'North Depot', { Code: 'ND', Desk: 'Parts window · ground floor', TimeZoneId: timeZone, DrawingKind: 'NorthYard', IsDefault: true });
  add('Depots', 'quay', 'Quay Depot', { Code: 'QD', Desk: 'Intake hall · first counter', TimeZoneId: timeZone, DrawingKind: 'QuayPlan', IsDefault: false });
  add('EmployeeSamples', 'mauricio-sample', 'Mauricio — fictional sample employee', { AvailableLeaveDays: 9, IsIllustrative: true });
  add('ServiceDesks', 'shift-time', 'Shift and time desk', { OwnerName: 'People Operations', LocationHours: 'Depot reception / weekdays 08:00–16:00', Description: 'Roster discrepancies, time corrections or a missing allowance reference.', Instructions: 'Note the depot, date and scheduled shift. Bring the roster reference to reception. Do not include bank details, medical information or actual payroll amounts.' });
  add('ServiceDesks', 'shared-station', 'Shared station support', { OwnerName: 'Field IT', LocationHours: 'Shared services counter / 07:00–17:00', Description: 'Badge-reader access to workstations, printing and desk equipment.', Instructions: 'Find the workstation inventory label and note the edition you tried to print. Do not include an access code or password.' });

  const features: readonly {
    key: string; date: string; title: string; topic: string; author: string; deck: string; image: string; alt: string; caption: string; route: string; label: string; sections: readonly (readonly [string, string])[];
  }[] = [
    { key: 'early-crew', date: '2026-12-02', title: 'What the early crew needs at 05:55.', topic: 'Network dispatch', author: 'Imani Cole · Service Operations', deck: 'North and Quay compared their opening routines. Both asked for the same thing: the last shift’s unfinished cases in plain sight.', image: 'depot-news-1.webp', alt: 'Two uniformed colleagues standing beside a service vehicle', caption: 'Field services / Before a vehicle leaves the bay', route: 'handover', label: 'Read the handover standard', sections: [
      ['One place for the exceptions', 'At North, a case with no receiving signature went into the same tray as completed returns. At Quay, a handwritten note could be separated from its case. Both crews tried a small change: keep outstanding references together and name the next desk beside each one.'],
      ['Read it at changeover', 'The outgoing coordinator reads the exceptions with the incoming crew before the desk moves on to new bookings. A missing receipt is an open item, not an invitation to guess a number. The service manual remains the reference for closing the record.']
    ] },
    { key: 'locker-list', date: '2026-12-01', title: 'A locker list that follows the shift.', topic: 'Crew rooms', author: 'Mae Ortiz · People Operations', deck: 'The people desk has set aside shared lockers for relief colleagues who work at both sites.', image: 'depot-news-4.webp', alt: 'Two colleagues getting ready beside a row of lockers', caption: 'Crew room / Shift preparation', route: 'rota', label: 'Check the next assignment', sections: [
      ['Where to leave a change of kit', 'Relief staff told the people desk that an assignment to another site often meant carrying a second bag all day. Reception now keeps a small block of day lockers apart from permanent allocations.'],
      ['At the end of the shift', 'Check the locker number out at reception and return the key there before leaving. Report a missing key to the duty coordinator, not on the public notice board. A locker at North does not carry over to a Quay assignment.']
    ] },
    { key: 'case-tags', date: '2026-11-30', title: 'Retiring the handwritten bag tag.', topic: 'Service stores', author: 'Jon Bell · Receiving Services', deck: 'When kit returns in a soft bag, the fixed case label still owns the booking.', image: 'depot-news-5.webp', alt: 'Tagged field equipment bag with a red panel', caption: 'Service stores / Equipment in transit', route: 'equipment', label: 'Open the equipment desk', sections: [
      ['Why a second tag caused work', 'A bag and the fitted case inside it sometimes arrived with different numbers. In the trial, coordinators stopped using the bag tag as evidence of which loan had come back. They read the fixed case label before matching the booking.'],
      ['What changes at your desk', 'Keep the bag with the case while the receiver checks it. If the marks disagree, use the equipment desk to prepare a record for the coordinator. Do not remove the fixed label or close the job on the strength of the bag tag.']
    ] }
  ];
  for (const [index, feature] of features.entries()) {
    add('Articles', feature.key, feature.title, { Kind: 'Feature', PublishedOn: feature.date, Topic: feature.topic, AuthorName: feature.author, Deck: feature.deck, ImageAsset: feature.image, ImageAlt: feature.alt, ImageCaption: feature.caption, RelatedRoute: feature.route, RelatedLabel: feature.label, SortOrder: index });
    feature.sections.forEach(([title, body], order) => add('ArticleSections', `${feature.key}-${order + 1}`, title, { Article: ref('Articles', feature.key), SortOrder: order, SectionKind: 'Section', Body: body }));
  }
  const bulletins: readonly (readonly [string, string, string, string, string, string, string, string, string])[] = [
    ['opening-tally', '2026-12-02', 'Dispatch', 'Two numbers on the opening tally', 'Service Operations', 'The returns counter now shows the received total beside the matched total.', 'A case can have reached the yard without a usable receipt. The opening report freezes both figures at 06:00. Use the exception list to prepare the next handover; a local match note does not alter the published opening tally.', 'return-control', 'Read the return queue'],
    ['access-note', '2026-12-01', 'Duty desk', 'Relief staff: check the arrival notice', 'Network reception', 'A short arrival bulletin now follows the depot you select.', 'North and Quay do not share an entrance plan. Read the selected depot’s note before leaving for relief cover and check again at the staffed desk on arrival. Marking one note read never acknowledges the other.', 'yard-bulletin', 'Open my depot notice'],
    ['print-margin', '2026-11-30', 'Field IT', 'Bench copies keep their edition in the margin', 'Field IT', 'The print layout now puts the depot reference beside the current return point.', 'A corner torn off a bench slip used to remove its edition number. The new copy repeats the location in the body. Prepare it from the selected desk; changing depot will not silently reissue an older prepared slip.', 'returns', 'Prepare a current slip'],
    ['relief-claim', '2026-11-27', 'People', 'Relief allowances follow the assignment', 'People Operations', 'A visit to another depot and a relief shift do not use the same payroll reference.', 'Check the dated assignment with your coordinator before contacting the people desk. If an allowance is missing, use the completed statement and shift date to describe the difference; do not write pay amounts on a crew board.', 'my-pay', 'View a completed period'],
    ['shift-pocket', '2026-11-25', 'Receiving', 'One pocket for the next shift’s exceptions', 'Jon Bell', 'Quay trialled a separate slot for receipts that arrive after close.', 'The slot is not a second returns register. Its contents are read at handover and matched to the case and booking together. If an identifier is missing, the coordinator leaves the job open for the incoming desk.', 'handover', 'Read the handover standard'],
    ['rota-codes', '2026-11-23', 'People', 'Three duty codes, one rota', 'Roster desk', 'Service yard, counter cover and bench work now display beside the shift time.', 'The time alone cannot tell a relief colleague where to report. Use the local rota at the start of the week and check the assigned desk before travelling. Take any conflicting paper assignment to the duty coordinator.', 'rota', 'Check my rota'],
    ['label-drawer', '2026-11-20', 'Stores', 'Label stock moves to the staffed counter', 'Receiving Services', 'Use the same roll until it is finished; both label editions remain valid.', 'The wider writing space is for the fixed case number and not for a customer name. If a case cannot be identified, keep the bag and case together and prepare an equipment note instead of guessing its number.', 'equipment', 'Open equipment records'],
    ['mentor-desk', '2026-11-17', 'People', 'Meet the people who open the yards', 'Crew editor', 'Two short directory profiles explain who owns the first decision at each site.', 'The receiving coordinator settles label questions; the duty coordinator owns the local return notice. Check the desk hours before taking a booking across the yard. A name from yesterday’s shift may not own today’s decision.', 'people', 'Find the duty contacts'],
    ['invitation-copy', '2026-11-13', 'Shift desk', 'Keep the briefing when the location changes', 'Imani Cole', 'A saved invitation keeps its original time and meeting point.', 'Colleagues covering both sites can save a North briefing, switch to Quay and see both the local agenda and their earlier invitation. Read each invitation’s depot before downloading it to a personal calendar.', 'events', 'Open the crew calendar']
  ];
  bulletins.forEach(([key, date, topic, title, author, deck, body, route, label], index) => {
    add('Articles', key, title, { Kind: 'Bulletin', PublishedOn: date, Topic: topic, AuthorName: author, Deck: deck, RelatedRoute: route, RelatedLabel: label, SortOrder: index + 3 });
    add('ArticleSections', `${key}-1`, 'From the desk', { Article: ref('Articles', key), SortOrder: 0, SectionKind: 'Section', Body: body });
  });
  add('Articles', 'ceo-letter', 'Leave a shift someone else can start.', { Kind: 'Leadership', PublishedOn: '2026-12-02', Topic: 'Office of the CEO', AuthorName: 'Samuel Reed', Deck: 'A fictional reference letter to ZavaCore colleagues from Samuel Reed, Chief Executive Officer.', Quote: 'The best handover is the one a colleague can understand before you have finished your first cup of tea.', Edition: 'December 2026', RelatedRoute: 'counter-roundtable', RelatedLabel: 'Open the network roundtable', SortOrder: 12 });
  [
    'I started a recent visit at the last desk on the route, not at reception. A coordinator there had a neatly packed case, a job number and no way of knowing whether the previous shift had seen the same mismatch. She spent the first twenty minutes reconstructing a conversation.',
    'That is work we can remove. North and Quay will keep their own return points; a shared network does not mean pretending that our buildings are identical. What we will share is a handover that names the case, the receiving desk and the item that is still open.',
    'At Friday’s network roundtable, bring one case where the paper and the counter told different stories. We will choose the first change with the people who open the yard, and report back at the next crew briefing.'
  ].forEach((body, index) => add('ArticleSections', `ceo-letter-${index + 1}`, `Letter paragraph ${index + 1}`, { Article: ref('Articles', 'ceo-letter'), SortOrder: index, SectionKind: 'Paragraph', Body: body }));
  add('Articles', 'handover', 'A receipt travels with the case.', { Kind: 'Manual', PublishedOn: '2026-12-02', Topic: 'FS-12 / Network reference', AuthorName: 'Service Operations', Deck: 'A booking identifies a job; a receipt identifies the case that actually came back.', Edition: '03', RelatedRoute: 'people', RelatedLabel: 'Find the duty coordinator', SortOrder: 13 });
  add('ArticleSections', 'handover-1', 'Capture three identifiers', { Article: ref('Articles', 'handover'), SortOrder: 0, SectionKind: 'OrderedList', Body: 'Read the case number from its fixed label, not a removable sleeve.\nMatch the loan reference and the receiving depot to the work order.\nKeep the receipt with the job record for the next shift.' });
  add('ArticleSections', 'handover-2', 'If the record differs', { Article: ref('Articles', 'handover'), SortOrder: 1, SectionKind: 'Section', Body: 'Ask the duty coordinator to reconcile the booking. Do not copy a number from the neighbouring case to close the record.' });

  const event = (key: string, title: string, date: string, from: string, to: string, location: string, owner: string, lead: string, agenda: string, bring: string | null, depot?: string): void =>
    add('Events', key, title, { Depot: depot ? ref('Depots', depot) : null, StartsAt: instant(date, from), EndsAt: instant(date, to), TimeZoneId: timeZone, Location: location, OwnerName: owner, Lead: lead, Agenda: agenda, AgendaFormat: depot ? 'OrderedList' : 'Paragraph', Bring: bring });
  event('north-brief', 'North Depot crew briefing', '2026-12-02', '13:30', '13:45', 'North Depot · shift room', 'Imani Cole · Duty coordinator', 'The receiving desk and outgoing crew meet at the bench before the last returns run.', 'Check that edition 04 names Service Stores.\nReview outstanding case receipts.\nConfirm Monday’s opening note for Gate B.', 'Leave the signed desk sheet for the incoming coordinator.', 'north');
  event('quay-brief', 'Quay Depot crew briefing', '2026-12-02', '15:15', '15:30', 'Quay Depot · intake hall', 'Jon Bell · Intake coordinator', 'A short closing check for the afternoon intake team.', 'Confirm the working slip names the Intake Desk.\nCount the remaining case-label rolls before Thursday’s delivery.\nHand over unpaired receipts to the incoming desk.', null, 'quay');
  event('counter-roundtable', 'Two-depot counter roundtable', '2026-12-04', '11:00', '11:35', 'Crew-room video link', 'Samuel Reed & Service Operations', 'North and Quay compare one difficult return from each desk.', 'Each site reads its handover without the other site adding context. The crews mark the point where a new coordinator would need to ask a second question, then agree a change to try.', 'One case reference with personal and customer details removed.');
  event('relief-induction', 'Relief crew desk induction', '2026-12-07', '09:30', '10:00', 'Network training desk', 'People Operations', 'An introduction for colleagues covering a receiving counter away from their regular depot.', 'Compare the two return points, find the current manual edition and practise checking the source of a prepared bench slip.', 'The depot and date of your next relief assignment.');
  const diary: readonly (readonly [string, string, string, string, string, string, string, string, string])[] = [
    ['count-in', '08', '07:30', '08:00', 'Opening tally reconciliation', 'Network receiving line', 'Receiving Services', 'Compare the case count to the matched count at the two sites. Trace one outstanding reference without closing the source booking.', 'The opening sheet from your depot.'],
    ['printer-hour', '09', '10:00', '10:40', 'Bench printer clinic', 'Field IT counter', 'Field IT', 'Bring a misaligned slip and compare the depot, edition and margin against the screen edition.', 'A redacted printout and station label.'],
    ['allowance-desk', '10', '13:00', '13:30', 'Relief allowance drop-in', 'People Operations room', 'Mae Ortiz', 'Review an assignment privately before the monthly cut-off. The desk will distinguish mileage queries from relief supplements.', 'A shift date and assignment reference.'],
    ['handover-lab', '11', '11:00', '11:30', 'The five-minute handover', 'Crew-room screens', 'Imani Cole', 'Practise giving the incoming coordinator only the unresolved cases and the desk responsible for each.', 'One open case label.'],
    ['vendor-window', '15', '09:00', '09:30', 'Holiday collections window', 'Network dispatch line', 'Network logistics', 'Agree which late collections stay booked to each depot during the winter break.', 'The service order and the collecting depot.'],
    ['case-library', '17', '14:00', '14:45', 'Loan case label workshop', 'Training counter', 'Jon Bell', 'Compare three similar cases and match their fixed labels to the loan record. Unclear receipts remain open.', 'One training case or its fixed label number.'],
    ['close-board', '21', '13:15', '13:45', 'Winter crew board handover', 'Crew-room screens', 'Duty coordinators', 'Read the holiday cover rota and confirm the desks that own unfinished returns.', 'Your next duty assignment.']
  ];
  diary.forEach(([key, day, from, to, title, location, owner, agenda, bring]) => event(key, title, `2026-12-${day}`, from, to, location, owner, `${owner} hosts this session at ${location}.`, agenda, bring));
  add('Contacts', 'imani-cole', 'Imani Cole', { Depot: ref('Depots', 'north'), Role: 'Duty coordinator', Team: 'Service Operations', DeskHours: 'Weekdays, 06:00–14:00', Skills: 'Loan kits and shift handover', Biography: 'Fictional duty contact. Imani owns the North Depot return notice and resolves unmatched receipts before the next crew takes the desk.', Bring: 'Bring the case label, loan reference and the edition printed on the bench copy.', RelatedEvent: ref('Events', 'north-brief') });
  add('Contacts', 'jon-bell', 'Jon Bell', { Depot: ref('Depots', 'quay'), Role: 'Intake coordinator', Team: 'Receiving Services', DeskHours: 'Weekdays, 08:00–16:00', Skills: 'Receiving records and labels', Biography: 'Fictional duty contact. Jon maintains the intake register at Quay and coordinates stock changes with the receiving counter.', Bring: 'Bring the intake reference and note whether the case is already at the counter.', RelatedEvent: ref('Events', 'quay-brief') });
  const depots = [
    { key: 'north', owner: 'imani-cole', edition: '04', previous: 'Bay 2', point: 'Service Stores', tip: 'Bring the numbered loan case to the staffed Service Stores window. Keep the receipt with the work order; an empty rack does not count as a handover.', news: 'Gate B reopens Monday', story: 'Gate B is back in use from Monday 7 December. Delivery bookings already assigned to Gate A keep their slot. The receiving desk will update new bookings from the opening date.', access: 'Wednesday goods-door access', memo: 'The goods door is reserved for deliveries this morning. Colleagues arriving for desk cover should use staffed reception and ask the duty coordinator for today’s site instructions.', received: 41, matched: 38, starts: ['06:00', '06:00', '07:00'], ends: ['14:00', '14:00', '15:00'], duties: ['service yard', 'stores cover', 'bench desk'] },
    { key: 'quay', owner: 'jon-bell', edition: '07', previous: 'West counter', point: 'Intake Desk', tip: 'Take the closed case and its loan record to the staffed Intake Desk. The receiver records the case number before returning the handover receipt.', news: 'New case labels arrive Thursday', story: 'The new labels pair the case number with a wider writing field. Use the existing stock until each roll is finished. Stores will hold both editions at the intake counter this week.', access: 'Intake reception moves for Thursday', memo: 'Thursday’s visitor and relief-crew sign-in moves to the staffed reception desk while the intake counter is relabelled. Ask reception for the current site instructions on arrival.', received: 29, matched: 27, starts: ['08:00', '08:00', '09:00'], ends: ['16:00', '16:00', '17:00'], duties: ['intake hall', 'case register', 'dispatch desk'] }
  ];
  depots.forEach(depot => {
    add('ReturnOrders', depot.key, `${depot.key === 'north' ? 'North' : 'Quay'} loan kit returns`, { Depot: ref('Depots', depot.key), Edition: depot.edition, PreviousPoint: depot.previous, ReturnPoint: depot.point, EffectiveDate: '2026-12-02', OwnerContact: ref('Contacts', depot.owner), CounterInstructions: depot.tip });
    add('Notices', `${depot.key}-news`, depot.news, { Depot: ref('Depots', depot.key), Kind: 'DepotNews', PublishedOn: '2026-12-02', Edition: depot.edition, Lead: 'Filed by the receiving desk on Wednesday 2 December. Fictional reference edition.', Body: depot.story, OwnerContact: ref('Contacts', depot.owner), RelatedEvent: ref('Events', `${depot.key}-brief`) });
    add('Notices', `${depot.key}-access`, depot.access, { Depot: ref('Depots', depot.key), Kind: 'Access', PublishedOn: '2026-12-02', Edition: '01', Lead: depot.memo, Body: 'Tell relief colleagues where to sign in and use the staffed desk if the posted route differs. This notice is for arrival planning, not a substitute for on-site instructions. Marking read is not a formal safety acknowledgement.', OwnerContact: ref('Contacts', depot.owner), RelatedEvent: ref('Events', `${depot.key}-brief`) });
    add('ReturnSnapshots', depot.key, `${depot.key === 'north' ? 'North' : 'Quay'} opening snapshot / fictional`, { Depot: ref('Depots', depot.key), CapturedAt: instant('2026-12-02', '06:00'), ReceivedCount: depot.received, MatchedCount: depot.matched });
    depot.starts.forEach((start, index) => {
      const date = `2026-12-0${index + 2}`;
      add('Rota', `${depot.key}-${date}`, `Fictional Mauricio / ${depot.duties[index]}`, { EmployeeSample: ref('EmployeeSamples', 'mauricio-sample'), Depot: ref('Depots', depot.key), StartsAt: instant(date, start), EndsAt: instant(date, depot.ends[index]), Duty: depot.duties[index] });
    });
  });
  const exceptions: readonly (readonly [string, string, string, string, string, string])[] = [
    ['north', 'LC-184', 'LN-728', 'R-412', 'Service Stores', 'Returned with an unsigned copy of the booking.'],
    ['north', 'LC-219', 'LN-733', 'R-418', 'Service Stores', 'The receipt was filed in yesterday’s pocket.'],
    ['north', 'LC-205', 'LN-731', 'R-415', 'Service Stores', 'The intake sheet lists the bag number rather than the case.'],
    ['quay', 'QC-071', 'QL-508', 'Q-201', 'Intake Desk', 'Two bookings shared the same collection time.'],
    ['quay', 'QC-084', 'QL-512', 'Q-207', 'Intake Desk', 'A loose receipt arrived after the afternoon tally.']
  ];
  exceptions.forEach(([depot, label, loan, receipt, counter, reason]) => {
    const key = label.toLowerCase();
    add('ReturnExceptions', key, `${label} · ${loan}`, { Snapshot: ref('ReturnSnapshots', depot), CaseLabel: label, LoanReference: loan, ReceivingCounter: counter, Reason: reason });
    add('ReceiptCandidates', `${key}-exact`, receipt, { Exception: ref('ReturnExceptions', key), ReceiptReference: receipt, CaseLabel: label, LoanReference: loan });
    add('ReceiptCandidates', `${key}-loan`, `${receipt}B`, { Exception: ref('ReturnExceptions', key), ReceiptReference: `${receipt}B`, CaseLabel: label, LoanReference: `${loan}B` });
    add('ReceiptCandidates', `${key}-case`, `${receipt}C`, { Exception: ref('ReturnExceptions', key), ReceiptReference: `${receipt}C`, CaseLabel: `${label}C`, LoanReference: loan });
  });
  const tools: readonly (readonly [string, string, string, string])[] = [
    ['rota', 'My rota', 'Next three assignments', 'clock'], ['manual', 'Field manual', 'Site-issued procedures', 'book'], ['equipment', 'Equipment desk', 'Prepare an asset record', 'tag'], ['people', 'Duty contacts', 'Find the desk owner', 'people'], ['returns', 'Returns order', 'Check the current point', 'file'], ['leave', 'Leave planner', 'Plan relief cover', 'grid'], ['return-control', 'Return control', 'Unmatched slips & handover', 'grid']
  ];
  tools.forEach(([key, title, description, icon], index) => add('Tools', key, title, { Route: key, Description: description, Icon: icon, DefaultPinned: index < 4, SortOrder: index }));
  const dining = [
    { key: 'north', title: 'Bay Three Canteen', open: 645, close: 810, plate: 5.75, soup: 2.50, owner: 'North catering crew', service: 'Enter from the crew corridor beside the shift room. The hot counter opens before the morning crew breaks; the cold shelf stays open until 14:15. Ask the catering crew for the current ingredient sheet; this edition does not supply allergen data.', menu: [['Chicken pot pie', 'Spinach and potato pie'], ['Sausage and white beans', 'Roast roots with butter beans'], ['Steak and onion casserole', 'Lentil hotpot with thyme'], ['Chicken rice bake', 'Cheddar and broccoli bake'], ['Cod and potato wedges', 'Sweetcorn cakes and slaw']] },
    { key: 'quay', title: 'The Intake Counter', open: 720, close: 870, plate: 6, soup: 2.75, owner: 'Quay hospitality desk', service: 'The counter is upstairs above the intake hall; step-free access is beside reception. Packed cold plates are available for the late break until 15:00. Ask for the current ingredient sheet; this edition does not supply allergen data.', menu: [['Smoked fish pie', 'Mushroom and potato pie'], ['Chicken and sweetcorn chowder', 'Leek and corn chowder'], ['Lemon haddock with crushed peas', 'Tomato and chickpea stew'], ['Pork loin with apple mash', 'Butternut and sage gratin'], ['Turkey chilli and rice', 'Black bean chilli and rice']] }
  ];
  dining.forEach(service => {
    add('Dining', service.key, service.title, { Depot: ref('Depots', service.key), OpensMinute: service.open, ClosesMinute: service.close, PlatePrice: service.plate, SoupPrice: service.soup, CurrencyCode: 'USD', OwnerName: service.owner, ServiceInstructions: service.service });
    service.menu.forEach(([main, vegetarian], index) => {
      const date = index === 0 ? '2026-11-30' : `2026-12-0${index}`;
      add('Menus', `${service.key}-${date}`, `${service.title} / ${date}`, { DiningService: ref('Dining', service.key), MenuDate: date, MainDish: main, VegetarianDish: vegetarian });
    });
  });
  [['09', '30', 219, 642.10], ['10', '31', 256.25, 649.80], ['11', '30', 284.50, 657.60]].forEach(([month, day, allowance, tax]) =>
    add('PayStatements', `2026-${month}`, `Fictional Mauricio / 2026-${month}`, { EmployeeSample: ref('EmployeeSamples', 'mauricio-sample'), PeriodStart: `2026-${month}-01`, PeriodEnd: `2026-${month}-${day}`, Regular: 3320, Allowances: allowance, Tax: tax, Benefits: 154, CurrencyCode: 'USD' }));
  const closes: readonly (readonly [string, number])[] = [['2026-11-24', 67.35], ['2026-11-25', 66.94], ['2026-11-27', 67.18], ['2026-11-30', 68.12], ['2026-12-01', 67.83]];
  closes.forEach(([date, price]) => add('ShareCloses', `zcor-${date}`, `ZCOR illustrative close / ${date}`, { Symbol: 'ZCOR', CloseDate: date, ClosePrice: price, CurrencyCode: 'USD' }));
  if (result.length !== COUNTS.businessSeeds) throw new Error('The approved business seed count does not reconcile.');
  for (const definition of SCHEMA.filter(value => value.key !== 'Setup')) if (result.filter(value => value.list === definition.key).length !== definition.seedCount) throw new Error(`${definition.key}: seed count does not reconcile.`);
  return result;
}
