import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BaseSinglePageApplication } from '@microsoft/sp-single-page-application-base';
import { ResponseType } from '@microsoft/microsoft-graph-client';
import MsEmployeeHub from './components/MsEmployeeHub';
import type { Host } from './data/model';
import { Repository } from './data/repository';
import { spfxTransport } from './infrastructure/spfxTransport';
import { regionalTimeZone } from './data/dates';
import { bindEmptySharePointGutter, type GutterTheme } from './infrastructure/sharePointGutter';
import { bindDocumentTitle, type DocumentTitleBinding } from './infrastructure/documentTitle';

export default class MsEmployeeHubSinglePageApplication extends BaseSinglePageApplication {
  private _root: Root | undefined;
  private _host: Host | undefined;
  private _gutterTheme: GutterTheme | undefined;
  private _pageTitle: DocumentTitleBinding | undefined;

  protected override async onInit(): Promise<void> {
    await super.onInit();
    this._pageTitle = bindDocumentTitle(this.context.domElement.ownerDocument);
    this._pageTitle.setTitle('Microsoft Employee Hub');
    const page = this.context.pageContext;
    if (!page.user.email.trim()) throw new Error('Employee Hub needs a signed-in user with an email address to save reader-specific requests and preferences.');
    const transport = spfxTransport(this.context.spHttpClient);
    this._host = {
      site: { url: page.web.absoluteUrl, title: page.web.title, id: page.web.id.toString(), timeZone: '' },
      user: { id: 0, name: page.user.displayName, email: page.user.email.toLowerCase() },
      document: this.context.domElement.ownerDocument,
      transport, layout: 'viewport', setPageTitle: this._pageTitle.setTitle,
      photo: async () => {
        const client = await this.context.msGraphClientFactory.getClient('3');
        try {
          const value: unknown = await client.api('/me/photos/48x48/$value').responseType(ResponseType.BLOB).get();
          if (!(value instanceof Blob)) throw new Error('Microsoft Graph returned an invalid profile photo.');
          return value;
        } catch (error) {
          if (error && typeof error === 'object' && 'statusCode' in error && error.statusCode === 404) return undefined;
          throw error;
        }
      }
    };
    const repo = new Repository(this._host);
    const [user, region] = await Promise.all([repo.api('web/currentuser?$select=Id'), repo.api('web/regionalsettings/timezone?$select=Id')]);
    this._host.site.timeZone = regionalTimeZone(Number(region.Id));
    const userId = Number(user.Id);
    if (!Number.isInteger(userId) || userId <= 0) throw new Error('SharePoint did not return a valid signed-in user ID.');
    this._host.user.id = userId;
  }

  public override render(): void {
    if (!this._host) throw new Error('The Employee Hub host has not initialized.');
    this._gutterTheme ??= bindEmptySharePointGutter(this.context.domElement);
    this._host.setShellBackground = this._gutterTheme?.setBackground;
    this._root ??= createRoot(this.context.domElement);
    this._root.render(React.createElement(MsEmployeeHub, { host: this._host }));
  }

  protected override onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
    this._gutterTheme?.dispose();
    this._gutterTheme = undefined;
    this._pageTitle?.dispose();
    this._pageTitle = undefined;
  }
}
