jest.mock('d3-scale', () => ({ scaleLinear: jest.fn() }));
jest.mock('d3-shape', () => ({ line: jest.fn(), curveMonotoneX: {} }));

import * as React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import DepotPortal from '../components/DepotPortal';
import type { ApplicationServices, SetupProgress } from '../core/contracts';

describe('DepotPortal', () => {
  beforeAll(() => {
    Object.defineProperty(globalThis, 'IS_REACT_ACT_ENVIRONMENT', { configurable: true, value: true });
    if (!window.matchMedia) {
      Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        value: jest.fn().mockImplementation((query: string) => ({
          matches: false, media: query, onchange: null,
          addListener: jest.fn(), removeListener: jest.fn(),
          addEventListener: jest.fn(), removeEventListener: jest.fn(), dispatchEvent: jest.fn()
        }))
      });
    }
  });
  it('aborts a stalled read-only readiness check and offers an explicit retry', async () => {
    jest.useFakeTimers();
    let inspectedSignal: AbortSignal | undefined;
    const start = jest.fn(), save = jest.fn();
    const services: ApplicationServices = {
      web: { id: 'preview-web', url: 'https://example.sharepoint.com/sites/depot', title: 'Review site', userId: 7, userName: 'Review user', canManageLists: true, canAddItems: true, timeZone: 'Europe/London' },
      provisioning: {
        inspect: signal => { inspectedSignal = signal; return new Promise<SetupProgress>(() => undefined); },
        start
      },
      repository: {
        read: async () => { throw new Error('Unexpected business read before readiness.'); },
        readMany: async () => { throw new Error('Unexpected business read before readiness.'); },
        save, remove: jest.fn(), listUrl: () => '#data'
      }
    };
    const container = document.createElement('div'), root = createRoot(container);
    try {
      await act(async () => root.render(<DepotPortal services={services} ownerDocument={document} />));
      await act(async () => { await jest.advanceTimersByTimeAsync(30001); });
      expect(container.textContent).toContain('read-only readiness check exceeded 30 seconds');
      expect(inspectedSignal?.aborted).toBe(true);
      expect(container.textContent).toContain('Inspect again');
      expect(start).not.toHaveBeenCalled();
      expect(save).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.unmount());
      jest.useRealTimers();
    }
  });
  it('inspects without writes and renders destination text without executing markup', async () => {
    const start = jest.fn();
    const save = jest.fn();
    const services: ApplicationServices = {
      web: {
        id: 'preview-web', url: 'https://example.sharepoint.com/sites/depot',
        title: '<script>not executable</script>', userId: 7, userName: 'Review user',
        canManageLists: true, canAddItems: true, timeZone: 'Europe/London'
      },
      provisioning: {
        inspect: async () => ({ state: 'consent', stage: 'Review setup', completed: 0, total: 1 }),
        start
      },
      repository: {
        read: async () => { throw new Error('Business reads must not run before setup.'); },
        readMany: async () => { throw new Error('Business reads must not run before setup.'); },
        save, remove: jest.fn(), listUrl: () => '#data'
      }
    };
    const container: HTMLDivElement = document.createElement('div');
    const root: Root = createRoot(container);
    try {
      await act(async () => root.render(React.createElement(DepotPortal, { services, ownerDocument: document })));
      expect(container.textContent).toContain('<script>not executable</script>');
      expect(container.querySelector('script')).toBeNull();
      expect(start).not.toHaveBeenCalled();
      expect(save).not.toHaveBeenCalled();
    } finally {
      await act(async () => root.unmount());
    }
  });
});
