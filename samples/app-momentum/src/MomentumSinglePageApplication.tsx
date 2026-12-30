import * as React from 'react';
import { createRoot, type Root as ReactRoot } from 'react-dom/client';
import { BaseSinglePageApplication } from '@microsoft/sp-single-page-application-base';
import { PageContext } from '@microsoft/sp-page-context';
import { SPHttpClient, MSGraphClientFactory } from '@microsoft/sp-http';
import type { Host } from './data/model';
import MomentumComponent from './components/Momentum';

export default class MomentumSinglePageApplication extends BaseSinglePageApplication {
  private _root: ReactRoot | undefined;
  private _host: Host | undefined;

  public override render(): void {
    this._root ??= createRoot(this.context.domElement);
    if (!this._host) {
      const scope = this.context.serviceScope;
      const { web, user } = scope.consume(PageContext.serviceKey);
      const http = scope.consume(SPHttpClient.serviceKey);
      const factory = scope.consume(MSGraphClientFactory.serviceKey);
      this._host = {
        element:this.context.domElement, layout:'viewport', url:web.absoluteUrl,webId:web.id.toString(),site:web.title,
        user:{key:'current',name:user.displayName,login:user.loginName,email:user.email},
        request:(url,init)=>http.fetch(url, SPHttpClient.configurations.v1,{
          method:init.method,headers:Object.fromEntries(new Headers(init.headers).entries()),
          body:typeof init.body==='string' ? init.body : undefined,signal:init.signal,cache:'no-store'
        }),
        graph:async resource=>(await factory.getClient('3')).api(resource).version('v1.0').get(),
        photo:async id=>{
          const photo: unknown = await (await factory.getClient('3')).api(id==='me' ? '/me/photo/$value' :
            `/users/${encodeURIComponent(id)}/photos/48x48/$value`).get();
          if (!(photo instanceof Blob)) throw new Error('No profile picture available.');
          return photo;
        }
      };
    }
    this._root.render(<MomentumComponent host={this._host}/>);
  }

  protected override onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
    this._host = undefined;
  }
}
