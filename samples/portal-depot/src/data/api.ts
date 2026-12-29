import { HttpResponse, RequestOptions, SharePointTransport, WebIdentity } from '../core/contracts';

export type JsonObject = Record<string, unknown>;
function isObject(value: unknown): value is JsonObject {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
export function object(value: unknown, context = 'SharePoint response'): JsonObject {
  if (!isObject(value)) throw new Error(`${context} must be an object.`);
  return value;
}
export function string(value: unknown, context: string): string {
  if (typeof value !== 'string') throw new Error(`${context} must be text.`);
  return value;
}
export function number(value: unknown, context: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${context} must be a finite number.`);
  return value;
}
export function abort(signal?: AbortSignal): void {
  if (signal?.aborted) {
    const error = new Error('The SharePoint operation was cancelled.');
    error.name = 'AbortError';
    throw error;
  }
}
export class SharePointError extends Error {
  public constructor(public readonly status: number, message: string, public readonly correlation?: string, public readonly retryAfter?: number) {
    super(`${message}${correlation ? ` [Correlation: ${correlation}]` : ''}`);
    Object.setPrototypeOf(this, SharePointError.prototype);
    this.name = 'SharePointError';
  }
}
export const quote = (value: string): string => `'${value.replace(/'/g, "''")}'`;
export const query = (value: string): string => encodeURIComponent(value);
export const listPath = (key: string): string => `/_api/web/GetList(@list)?@list=${query(quote(key))}`;
export function endpoint(web: WebIdentity, listUrl: string, suffix = ''): string {
  const path = `${decodeURIComponent(new URL(web.url).pathname).replace(/\/$/, '')}/${listUrl}`;
  return `/_api/web/GetList(@list)${suffix}${suffix.indexOf('?') >= 0 ? '&' : '?'}@list=${query(quote(path))}`;
}
export function unwrap(value: unknown): JsonObject {
  const result = object(value);
  return result.d === undefined ? result : object(result.d);
}
export function rows(value: unknown): readonly unknown[] {
  const result = unwrap(value);
  const values = result.value === undefined ? result.results : result.value;
  if (!Array.isArray(values)) throw new Error('SharePoint collection response is missing its value/results array.');
  return values;
}
export function delay(milliseconds: number, signal?: AbortSignal): Promise<void> {
  abort(signal);
  return new Promise((resolve, reject) => {
    const pending: { timer?: ReturnType<typeof setTimeout> } = {};
    const cancelled = (): void => {
      if (pending.timer !== undefined) clearTimeout(pending.timer);
      signal?.removeEventListener('abort', cancelled);
      const error = new Error('The SharePoint operation was cancelled.');
      error.name = 'AbortError';
      reject(error);
    };
    pending.timer = setTimeout(() => { signal?.removeEventListener('abort', cancelled); resolve(); }, milliseconds);
    signal?.addEventListener('abort', cancelled, { once: true });
  });
}
function retryDelay(response: HttpResponse): number | undefined {
  const value = response.headers.get('Retry-After');
  if (!value) return undefined;
  const seconds = Number(value);
  return Number.isFinite(seconds) ? Math.max(0, seconds * 1000) : Math.max(0, Date.parse(value) - Date.now()) || undefined;
}
export class Api {
  private clockOffset = 0;
  public constructor(private readonly transport: SharePointTransport, private readonly web: WebIdentity) {}
  public now(): number { return Date.now() + this.clockOffset; }
  public local(url: string): string {
    const base = new URL(this.web.url);
    if (url.indexOf('/_api/') === 0) return url;
    const resolved = new URL(url, `${base.href.replace(/\/$/, '')}/`);
    const prefix = `${base.pathname.replace(/\/$/, '')}/_api/`.toLowerCase();
    if (resolved.origin !== base.origin || resolved.pathname.toLowerCase().indexOf(prefix) !== 0) throw new Error('SharePoint returned a paging URL outside the current web.');
    return resolved.pathname.slice(base.pathname.replace(/\/$/, '').length) + resolved.search;
  }
  public async request(url: string, options: RequestOptions = {}, retryRead = true): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      abort(options.signal);
      const response = await this.transport.request(this.local(url), {
        ...options,
        headers: { Accept: 'application/json;odata=minimalmetadata', 'Cache-Control': 'no-cache, no-store', Pragma: 'no-cache', ...options.headers }
      });
      const serverDate = response.headers.get('Date');
      if (serverDate && Number.isFinite(Date.parse(serverDate))) this.clockOffset = Date.parse(serverDate) - Date.now();
      abort(options.signal);
      const body = await response.text();
      if (response.ok) {
        if (!body.trim()) return {};
        try { const parsed: unknown = JSON.parse(body); return parsed; }
        catch { throw new Error(`SharePoint returned invalid JSON (HTTP ${response.status}).`); }
      }
      let detail = body.slice(0, 1000);
      try {
        const parsed = object(JSON.parse(body));
        const error = object(parsed.error === undefined ? parsed['odata.error'] : parsed.error);
        const message = error.message;
        detail = typeof message === 'string' ? message : string(object(message).value, 'SharePoint error');
      } catch { /* Preserve the checked HTTP response when a server returns HTML. */ }
      const wait = retryDelay(response);
      if (retryRead && (!options.method || options.method === 'GET') && [429, 503, 504].indexOf(response.status) >= 0 && attempt < 3) {
        await delay(wait === undefined ? 500 * Math.pow(2, attempt) : wait, options.signal);
        continue;
      }
      throw new SharePointError(response.status, `SharePoint HTTP ${response.status}: ${detail || 'Request failed.'}`, response.headers.get('SPRequestGuid') || response.headers.get('request-id') || undefined, wait);
    }
  }
  public async collection(url: string, signal?: AbortSignal): Promise<readonly JsonObject[]> {
    const result: JsonObject[] = [];
    const visited = new Set<string>();
    let next: string | undefined = url;
    while (next) {
      abort(signal);
      const local = this.local(next);
      if (visited.has(local)) throw new Error('SharePoint returned a repeated pagination link.');
      visited.add(local);
      const response = unwrap(await this.request(local, { signal }));
      result.push(...rows(response).map(value => object(value)));
      const link = response['@odata.nextLink'] ?? response['odata.nextLink'] ?? response.__next;
      next = link === undefined ? undefined : string(link, 'SharePoint next page');
    }
    return result;
  }
  public post(url: string, body: unknown, signal?: AbortSignal, headers?: Readonly<Record<string, string>>): Promise<unknown> {
    return this.request(url, { method: 'POST', headers: { 'Content-Type': 'application/json;odata=nometadata', ...headers }, body: JSON.stringify(body), signal }, false);
  }
}

/** Optional batch clients must check every embedded status, not only the envelope. */
export function assertBatchParts(body: string): void {
  const statuses = Array.from(body.matchAll(/HTTP\/1\.[01] (\d{3})[^\r\n]*/g));
  if (!statuses.length) throw new Error('SharePoint batch response did not contain HTTP operation results.');
  for (const match of statuses) {
    const status = Number(match[1]);
    if (status < 200 || status >= 300) throw new SharePointError(status, `SharePoint batch operation failed: ${match[0]}`);
  }
}
