import { SPHttpClient } from '@microsoft/sp-http';
import type { Transport } from '../data/model';

export function spfxTransport(client: SPHttpClient): Transport {
  return {
    request: (url, init = {}) => client.fetch(url, SPHttpClient.configurations.v1, {
      method: init.method || 'GET',
      headers: init.headers ? Object.fromEntries(new Headers(init.headers).entries()) : {},
      body: typeof init.body === 'string' ? init.body : undefined,
      cache: 'no-store',
      signal: init.signal
    })
  };
}
