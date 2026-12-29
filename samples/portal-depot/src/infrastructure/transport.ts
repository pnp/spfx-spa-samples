import { SPHttpClient } from '@microsoft/sp-http';
import type { SharePointTransport } from '../core/contracts';

export function currentWebEndpoint(webUrl: string, endpoint: string): string {
  const web = new URL(`${webUrl.replace(/\/$/, '')}/`);
  const target = /^https?:/i.test(endpoint)
    ? new URL(endpoint)
    : endpoint.startsWith('/_api/')
      ? new URL(endpoint.slice(1), web)
      : new URL(endpoint, web);
  const apiPath = `${web.pathname.replace(/\/$/, '')}/_api/`.toLowerCase();
  if (target.origin !== web.origin || !target.pathname.toLowerCase().startsWith(apiPath) || target.hash) {
    throw new Error('The request does not belong to this application hosting web.');
  }
  return target.href;
}

export function createTransport(client: SPHttpClient, webUrl: string): SharePointTransport {
  return {
    request: (endpoint, options = {}) => client.fetch(
      currentWebEndpoint(webUrl, endpoint),
      SPHttpClient.configurations.v1,
      {
        method: options.method || 'GET',
        headers: {
          Accept: 'application/json;odata=nometadata',
          'Content-Type': 'application/json;odata=nometadata',
          'odata-version': '',
          'Cache-Control': 'no-cache, no-store',
          Pragma: 'no-cache',
          ...options.headers
        },
        body: options.body,
        signal: options.signal,
        cache: 'no-store',
        credentials: 'same-origin'
      }
    )
  };
}
