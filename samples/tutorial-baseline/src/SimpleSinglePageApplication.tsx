import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BaseSinglePageApplication } from '@microsoft/sp-single-page-application-base';
import * as strings from 'SimpleSinglePageApplicationStrings';
import Simple from './components/Simple';

export default class SimpleSinglePageApplication extends BaseSinglePageApplication {
  private _root: Root | undefined;

  public override render(): void {
    this._root ??= createRoot(this.context.domElement);
    this._root.render(React.createElement(Simple, {
      userDisplayName: this.context.pageContext.user.displayName,
      siteTitle: this.context.pageContext.web.title,
      siteUrl: this.context.pageContext.web.absoluteUrl,
      environmentMessage: this.context.isServedFromLocalhost
        ? strings.AppLocalEnvironmentSharePoint
        : strings.AppSharePointEnvironment
    }));
  }

  protected override onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
  }
}