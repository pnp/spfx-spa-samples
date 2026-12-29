import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BaseSinglePageApplication } from '@microsoft/sp-single-page-application-base';

import Dashboard from './components/Dashboard';
import { type IApplicationProps } from './application/contracts';
import { createApplicationProps } from './platform/createApplicationProps';

export default class DashboardSinglePageApplication extends BaseSinglePageApplication {
  private _root: Root | undefined;
  private _applicationProps: IApplicationProps | undefined;

  public override render(): void {
    this._root ??= createRoot(this.context.domElement);
    this._applicationProps ??= createApplicationProps(this.context.serviceScope, this.context.domElement, 'viewport');
    this._root.render(React.createElement(Dashboard, this._applicationProps));
  }

  protected override onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
    this._applicationProps = undefined;
  }
}
