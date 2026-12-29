import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { BaseSinglePageApplication } from '@microsoft/sp-single-page-application-base';

import DepotPortal from './components/DepotPortal';
import type { ApplicationServices } from './core/contracts';
import { createHostServices } from './infrastructure/services';

export default class DepotPortalSinglePageApplication extends BaseSinglePageApplication {
  private _root: Root | undefined;
  private _services: ApplicationServices | undefined;

  protected override async onInit(): Promise<void> {
    await super.onInit();
    this._services = await createHostServices(this.context.serviceScope);
  }

  public override render(): void {
    if (!this._services) throw new Error('Depot Dispatch host services have not initialized.');
    this._root ??= createRoot(this.context.domElement);
    this._root.render(React.createElement(DepotPortal, {
      services: this._services,
      ownerDocument: this.context.domElement.ownerDocument,
      layout: 'viewport',
      synchronizeHash: true
    }));
  }

  protected override onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
    this._services = undefined;
  }
}
