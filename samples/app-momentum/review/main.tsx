import * as React from 'react';
import { createRoot } from 'react-dom/client';
import Momentum from '../src/components/Momentum';
import type { Host } from '../src/data/model';
import { service } from './service';

const element=document.getElementById('app')!;
const host:Host={
  element,url:'https://example.invalid/sites/pilot',site:'Mesh pilot',webId:'fixture',layout:'viewport',
  user:{key:'site:42',name:'Alex Quinn',email:'alex@example.invalid',login:'alex@example.invalid'},
  photo:async()=>{throw new Error('Initials fixture');},
  graph:async url=>({value:decodeURIComponent(url).toLowerCase().includes("'bea") ?
    [{id:'second',displayName:'Bea Pilot',userPrincipalName:'bea@example.invalid',mail:'bea@example.invalid'}]:[]}),
  request:service(new URLSearchParams(location.search))
};
createRoot(element).render(<Momentum host={host}/>);
