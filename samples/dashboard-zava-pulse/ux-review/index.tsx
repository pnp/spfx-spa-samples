import * as React from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from '../src/components/Dashboard';
import { MemorySharePointTransport } from '../src/tests/MemorySharePointTransport';
import { SharePointError } from '../src/application/contracts';
import { listTitle } from '../src/application/schema';

const query = new URLSearchParams(location.search);
const transport = new MemorySharePointTransport(!query.has('setup'));
transport.latency = query.has('setup') ? 30 : 0;
if (query.has('denied')) transport.manageLists = false;
if (query.has('error')) transport.failure = new SharePointError('Simulated review-only REST failure', 503);
const missing = query.get('missing');
if (missing === 'Setup' || missing === 'Valuations') transport.lists.delete(listTitle(missing));
const host = document.getElementById('root')!;
Object.defineProperty(window, 'closingBellReview', { value: {
  editRecords: (): void => {
    const valuations = transport.lists.get(listTitle('Valuations'))!;
    valuations.items[12].PortfolioIndex = 102.4; valuations.revision++;
    const allocations = transport.lists.get(listTitle('Allocations'))!;
    allocations.items[0].WeightPct = 12; allocations.items[1].WeightPct = 12; allocations.items[5].WeightPct = 5; allocations.revision++;
    const sleeves = transport.lists.get(listTitle('Sleeves'))!;
    sleeves.items[0].ContributionBp = 200; sleeves.items[1].ContributionBp = 25; sleeves.revision++;
    const portfolios = transport.lists.get(listTitle('Portfolios'))!;
    portfolios.items[0].OpeningNAV = 250000000; portfolios.items[0].StressShockPct = 10; portfolios.revision++;
    const regions = transport.lists.get(listTitle('Regions'))!;
    regions.items[0].Longitude = -90; regions.revision++;
    const movements = transport.lists.get(listTitle('CapitalMovements'))!;
    movements.items[0].SignedAmount = 4120000; movements.revision++;
  },
  counts: (): { reads: number; writes: number } => ({ reads: transport.reads, writes: transport.writes }),
  failRead: (status?: number): void => { transport.failure = status ? new SharePointError('Simulated lifecycle validation failure', status) : undefined; },
  removeValuations: (): void => { transport.lists.delete(listTitle('Valuations')); }
} });
createRoot(host).render(<Dashboard site={{ id: 'local-review', title: 'Local visual review', url: 'https://review.invalid/sites/closing-bell' }} transport={transport} />);
