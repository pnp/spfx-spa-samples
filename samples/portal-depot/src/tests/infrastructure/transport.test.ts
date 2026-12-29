jest.mock('@microsoft/sp-http', () => ({ SPHttpClient: { configurations: { v1: {} } } }));

import { currentWebEndpoint } from '../../infrastructure/transport';
import { regionalTimeZone } from '../../infrastructure/timeZones';

describe('hosting-web boundary', () => {
  const web = 'https://example.sharepoint.com/sites/field/subweb';

  it('keeps API-relative requests and paginated absolute URLs in the exact subweb', () => {
    expect(currentWebEndpoint(web, '_api/web/lists')).toBe(`${web}/_api/web/lists`);
    expect(currentWebEndpoint(web, '/_api/web/currentuser')).toBe(`${web}/_api/web/currentuser`);
    expect(currentWebEndpoint(web, `${web}/_api/web/lists?$skiptoken=Paged%3dTRUE`))
      .toBe(`${web}/_api/web/lists?$skiptoken=Paged%3dTRUE`);
  });

  it('rejects another origin, root web, sibling web and normalized path traversal', () => {
    for (const endpoint of [
      'https://other.sharepoint.com/sites/field/subweb/_api/web',
      'https://example.sharepoint.com/_api/web',
      'https://example.sharepoint.com/sites/field/another/_api/web',
      '../_api/web',
      '_api/../../_api/web'
    ]) expect(() => currentWebEndpoint(web, endpoint)).toThrow('hosting web');
  });

  it('does not silently substitute the browser zone for unsupported regional settings', () => {
    expect(() => regionalTimeZone(-1)).toThrow('browser zone will not be substituted');
  });
});
