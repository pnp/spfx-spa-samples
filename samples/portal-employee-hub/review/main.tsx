import * as React from 'react';
import { createRoot } from 'react-dom/client';
import App from '../src/components/MsEmployeeHub';
import { FixtureTransport } from './transport';
import type { Host } from '../src/data/model';
import { Repository } from '../src/data/repository';
import { provision } from '../src/data/provision';
import { bindEmptySharePointGutter } from '../src/infrastructure/sharePointGutter';
import { bindDocumentTitle } from '../src/infrastructure/documentTitle';

const transport = new FixtureTransport(!location.search.includes('setup'));
if(location.search.includes('stall')) transport.stallInspection=true;
if(location.search.includes('lostconfig')) transport.unavailable='Setup';
if(location.search.includes('lostmarket')) transport.unavailable='Market';
if(location.search.includes('deniedmarket')) transport.deny='Market';
if(location.search.includes('readonly')) {transport.manage=false;transport.write=false;}
const host: Host = { site: { url: 'https://fixture.invalid/sites/employee-hub', title: 'Employee Experience Studio', id: 'fixture', timeZone: 'Etc/UTC' }, user: transport.user, document, transport, photo: async () => undefined, layout: 'container' };
const root = document.getElementById('root');
if (!root) throw new Error('Review root missing');
let disposeGutter: (() => void) | undefined;
if(location.search.includes('hostgutter')) {
  const shell=document.createElement('div'),gutter=document.createElement('div'),chrome=document.createElement('div');
  shell.style.display='flex';
  gutter.id='sp-appBar';gutter.style.cssText='background-color:rgb(243, 242, 241);min-width:47px';
  chrome.id='spPageChromeAppDiv';chrome.style.cssText='flex:1;min-width:0';
  root.before(shell);chrome.appendChild(root);shell.append(gutter,chrome);
  const binding=bindEmptySharePointGutter(root);
  host.layout=location.search.includes('container')?'container':'viewport';
  host.setShellBackground=binding?.setBackground;
  disposeGutter=binding?.dispose;
}
const titleBinding=bindDocumentTitle(document);
host.setPageTitle=titleBinding.setTitle;
const firstRoot = createRoot(root);
firstRoot.render(<App host={host} />);
if(location.search.includes('two')) {
  const second=document.createElement('div');second.id='second-root';document.body.appendChild(second);
  const secondTransport=new FixtureTransport(true);
  createRoot(second).render(<App host={{...host,transport:secondTransport,user:{...host.user,name:'Jordan Reader'}}}/>);
}
Object.assign(window, { fixture: transport, runSetup: () => provision(new Repository(host), () => undefined, true), unmountFirst:()=>{firstRoot.unmount();disposeGutter?.();titleBinding.dispose();} });
