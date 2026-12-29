import { type ServiceScope } from '@microsoft/sp-core-library';
import { SPHttpClient } from '@microsoft/sp-http';
import { PageContext } from '@microsoft/sp-page-context';
import { type IApplicationProps, type IHttpResult, type ISharePointTransport, SharePointError } from '../application/contracts';

class SPFxTransport implements ISharePointTransport {
  public constructor(private readonly client: SPHttpClient, private readonly webUrl: string) {}

  public async request<T>(path: string, options: RequestInit = {}): Promise<IHttpResult<T>> {
    const web = new URL(`${this.webUrl.replace(/\/$/, '')}/`);
    const url = /^https?:/i.test(path) ? new URL(path) : new URL(`${this.webUrl.replace(/\/$/, '')}${path}`);
    if (url.origin !== web.origin || !url.pathname.toLowerCase().startsWith(`${web.pathname}_api/`.toLowerCase())) {
      throw new Error('Refused a SharePoint request outside the current application web.');
    }
    const headers = new Headers(options.headers);
    headers.set('Accept', 'application/json;odata=minimalmetadata');
    headers.set('Content-Type', 'application/json;odata=nometadata');
    headers.set('OData-Version', '3.0');
    headers.set('Cache-Control', 'no-cache, no-store');
    for (let attempt = 0; ; attempt++) {
      const response = await this.client.fetch(url.href, SPHttpClient.configurations.v1, { ...options, headers, cache: 'no-store' });
      if (!response.ok) {
        if ((response.status === 429 || response.status === 503) && (options.method || 'GET') === 'GET' && attempt < 2) {
          const retry = response.headers.get('Retry-After');
          const seconds = retry ? Number(retry) : NaN;
          const delay = Number.isFinite(seconds) ? seconds * 1000 : retry ? Date.parse(retry) - Date.now() : 1000 * (attempt + 1);
          await new Promise<void>(resolve => setTimeout(resolve, Math.max(100, Math.min(30000, delay))));
          if (options.signal?.aborted) throw new Error('SharePoint read was cancelled.');
          continue;
        }
        const detail = (await response.text()).substring(0, 500);
        const correlation = response.headers.get('SPRequestGuid') || undefined;
        throw new SharePointError(`SharePoint ${response.status}: ${detail}${correlation ? ` (Request ${correlation})` : ''}`,
          response.status, correlation);
      }
      return { value: response.status === 204 ? undefined as T : await response.json() as T,
        etag: response.headers.get('ETag') || undefined, serverDate: response.headers.get('Date') || undefined };
    }
  }
}

export function createApplicationProps(
  scope: ServiceScope,
  element: HTMLElement,
  layout: IApplicationProps['layout'] = 'container'
): IApplicationProps {
  const page = scope.consume(PageContext.serviceKey);
  const client = scope.consume(SPHttpClient.serviceKey);
  const viewWindow = element.ownerDocument.defaultView;
  return {
    layout,
    userKey: page.user.loginName,
    site: { id: page.web.id.toString(), url: page.web.absoluteUrl, title: page.web.title },
    transport: new SPFxTransport(client, page.web.absoluteUrl),
    navigation: layout === 'viewport' && viewWindow ? {
      read: () => viewWindow.location.hash === '#decision' ? 'decision' : 'overview',
      write: view => { viewWindow.location.hash = view; },
      subscribe: listener => {
        viewWindow.addEventListener('hashchange', listener);
        return () => viewWindow.removeEventListener('hashchange', listener);
      }
    } : undefined
  };
}
