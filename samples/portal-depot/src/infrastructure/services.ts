import { type ServiceScope } from '@microsoft/sp-core-library';
import { PageContext, SPPermission } from '@microsoft/sp-page-context';
import { SPHttpClient } from '@microsoft/sp-http';
import type { ApplicationServices, SharePointTransport, WebIdentity } from '../core/contracts';
import { createRepository } from '../data/repository';
import { createProvisioning } from '../data/provisioning';
import { createTransport } from './transport';
import { regionalTimeZone } from './timeZones';

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('SharePoint returned invalid host metadata.');
  return value as Record<string, unknown>;
}

async function metadata(transport: SharePointTransport, endpoint: string): Promise<Record<string, unknown>> {
  const response = await transport.request(endpoint);
  if (!response.ok) {
    throw new Error(`Unable to resolve hosting-web metadata (HTTP ${response.status}; correlation ${response.headers.get('SPRequestGuid') || 'unavailable'}).`);
  }
  const value = object(JSON.parse(await response.text()) as unknown);
  return value.d ? object(value.d) : value;
}

export async function createHostServices(scope: ServiceScope): Promise<ApplicationServices> {
  const page = scope.consume(PageContext.serviceKey);
  const client = scope.consume(SPHttpClient.serviceKey);
  const transport = createTransport(client, page.web.absoluteUrl);
  const [user, region] = await Promise.all([
    metadata(transport, '_api/web/currentuser?$select=Id,Title'),
    metadata(transport, '_api/web/RegionalSettings/TimeZone?$select=Id')
  ]);
  if (typeof user.Id !== 'number' || typeof user.Title !== 'string' || typeof region.Id !== 'number') {
    throw new Error('The hosting web did not supply a valid user and regional time zone.');
  }
  const web: WebIdentity = {
    id: page.web.id.toString(),
    url: page.web.absoluteUrl.replace(/\/$/, ''),
    title: page.web.title,
    userId: user.Id,
    userName: user.Title,
    canManageLists: page.web.permissions.hasPermission(SPPermission.manageLists),
    canAddItems: page.web.permissions.hasPermission(SPPermission.addListItems),
    timeZone: regionalTimeZone(region.Id)
  };
  const repository = createRepository(transport, web);
  return { web, repository, provisioning: createProvisioning(transport, web, repository) };
}
