import type { Host } from '../src/data/model';

declare global {
  interface Window {
    momentumReads:string[];
    reviewLists:(action:'hide-news'|'hide-team'|'hide-work'|'restore'|'member'|'owner')=>void;
    reviewRequests:(action:'pause'|'resume'|'fail-next')=>void;
  }
}

type Row=Record<string,unknown>;
interface List { id:string; title:string; marker:string; columns:Row[]; view:string[]; rows:Row[]; version:number }
const result=(value:unknown,status=200):Response=>new Response(JSON.stringify(value),{
  status,headers:{Date:new Date().toUTCString(),'Content-Type':'application/json'}
});
const rows=(value:unknown[]):Response=>result({value});
export function service(options:URLSearchParams):Host['request'] {
  const lists:List[]=[];
  window.momentumReads=[];
  let paused:Promise<void>|undefined;
  let release:(()=>void)|undefined;
  let failNext=false;
  window.reviewRequests=action=>{
    if(action==='pause'){
      if(release)throw new Error('Review requests are already paused.');
      paused=new Promise<void>(resolve=>{release=resolve;});
    }else if(action==='resume'){
      if(!release)throw new Error('Review requests are not paused.');
      const resume=release;
      paused=undefined;release=undefined;resume();
    }else failNext=true;
  };
  let role=options.get('role');
  let hidden='';
  window.reviewLists=action=>{
    if(action==='member'||action==='owner'){role=action;return;}
    if(action==='restore'){hidden='';return;}
    const name={'hide-team':'Team','hide-work':'Work','hide-news':'News'}[action];
    const list=lists.find(l=>l.marker.endsWith(`:${name}:v1`));
    if(!list)throw new Error('No matching fixture list.');
    hidden=list.id;
  };
  let interrupt=options.has('interrupt');
  let pauseSamples=options.has('pauseSamples');
  let writes=0;
  return async (input,init)=>{
    if(paused)await paused;
    if(failNext){failNext=false;return result({error:'Injected request failure'},500);}
    const url=new URL(input);
    const path=decodeURIComponent(url.pathname.split('/_api/')[1]);
    const filter=url.searchParams.get('$filter')||'';
    const headers=new Headers(init.headers);
    const body:Record<string,unknown>=JSON.parse(String(init.body||'{}'));
    const post=init.method==='POST';
    if(!post && path==='web/lists' && filter.includes(' or ')) window.momentumReads.push('versions');
    if(post){
      if(headers.get('Content-Type')!=='application/json;odata=nometadata' || body.__metadata) return result({},400);
      document.getElementById('counter')!.textContent=` · ${++writes} write requests`;
    }
    if(path==='web/regionalsettings/timezone')return result({Id:59});
    if(path==='web/currentuser')return result({Id:42,IsSiteAdmin:false,LoginName:'alex@example.invalid'});
    if(path==='web/currentuser/groups')return role==='unverified' ? result({},403) : rows([{Id:role==='member'?8:7}]);
    if(path==='web/associatedownergroup')return result({Id:7});
    if(path.endsWith('/effectivebasepermissions'))return result({Low:role==='no-manage'?'7':role==='no-edit'?'2051':'2055'});
    if(path==='web/ensureuser' && post)return result({LoginName:body.logonName,Id:String(body.logonName).startsWith('bea')?43:42,PrincipalType:1});
    if(path==='web/lists'){
      if(post){
        if(body.BaseTemplate!==100 || lists.some(l=>l.id!==hidden && l.title===body.Title))return result({},409);
        lists.push({id:crypto.randomUUID(),title:String(body.Title),marker:String(body.Description),columns:[],view:['Title'],rows:[],version:1});
        return result({});
      }
      return rows(lists.filter(l=>l.id!==hidden && l.title!==hidden && (!filter || filter.split(' or ').includes(`Title eq '${l.title}'`))).map(l=>({Id:l.id,Title:l.title,ItemCount:l.rows.length,Description:l.marker,BaseTemplate:100,
        HasUniqueRoleAssignments:false,LastItemUserModifiedDate:String(l.version)})));
    }
    const list=lists.find(l=>path.includes(l.id) && l.id!==hidden && l.title!==hidden);
    if(!list)return result({error:path},404);
    if(path.endsWith('/fields'))return rows(list.columns);
    if(path.endsWith('/fields/createfieldasxml') && post){
      const params=body.parameters as Row;
      const xml=String(params.SchemaXml);
      const attr=(k:string):string|null=>new DOMParser().parseFromString(xml,'text/xml').documentElement.getAttribute(k);
      const name=attr('Name')!;
      if(interrupt && name==='Owner'){interrupt=false;return result({error:'Injected setup interruption'},403);}
      if(list.columns.some(f=>f.InternalName===name))return result({},409);
      list.columns.push({InternalName:name,TypeAsString:attr('Type'),Required:attr('Required')==='TRUE',Indexed:attr('Indexed')==='TRUE',
        EnforceUniqueValues:attr('EnforceUniqueValues')==='TRUE',SchemaXml:xml});
      if(params.Options===24)list.view.push(name);
      return result({});
    }
    if(path.endsWith('/DefaultView/ViewFields'))return result({Items:list.view});
    if(path.includes('/items')){
      if(!post && !filter)window.momentumReads.push(list.title);
      if(!post)return rows(list.rows.filter(r=>!filter || filter.split(' or ').includes(`Key eq '${r.Key}'`) || filter===`Id eq ${r.Id}`)
        .map(r=>({...r,'odata.etag':headers.get('Accept')?.includes('minimalmetadata')?r['odata.etag']:undefined})));
      const id=Number(/items\((\d+)\)/.exec(path)?.[1]);
      const row=list.rows.find(r=>r.Id===id);
      if(id && (!row || row['odata.etag']!==headers.get('IF-MATCH')))return result({},412);
      if(!id && list.rows.some(r=>r.Key===body.Key))return result({},409);
      if(pauseSamples && String(body.Key).endsWith(':task:4')){
        pauseSamples=false;
        return result({error:'Sample interruption'},403);
      }
      const saved={...body,'odata.etag':`"${++list.version}"`};
      if(row)Object.assign(row,saved);else list.rows.push({...saved,Id:list.rows.length+1});
      return result({});
    }
    return result({error:path},400);
  };
}
