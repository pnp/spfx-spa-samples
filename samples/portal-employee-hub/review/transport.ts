import { type Transport, type TransportResponse, type Item, type ListName, type Value, schema, ownership, emptyRecords } from '../src/data/model';
import { createSeeds } from '../src/data/seed';

export class FixtureTransport implements Transport {
  public user = { id: 1, name: 'Alex Morgan', email: 'alex@example.invalid' };
  public data = emptyRecords();
  public writes = 0;
  public failReads = false;
  public slowDetail = false;
  public stallInspection = false;
  public failAfterCreates?: number;
  public failList?: ListName;
  public unavailable?: ListName;
  public deny?: ListName;
  public replacedMarket = false;
  public manage = true;
  public write = true;
  public calls: string[] = [];
  private versions = new Map<string, number>();
  private fields = new Map<string, string[]>();
  private lists = new Set<ListName>();
  public constructor(ready: boolean) {
    if (!ready) return;
    for (const def of schema) { this.lists.add(def.name); this.fields.set(def.name, def.fields.map(f=>f.name)); }
    const parents = new Map<string, number>();
    for(const seed of createSeeds(new Date(),this.user)) {
      const refs: Record<string, Value> = {};
      for (const [field,key] of Object.entries(seed.references || {})) refs[field] = parents.get(key) || 0;
      const row = { ...seed.values, ...refs, Id: this.data[seed.list].length+1, Title: String(seed.values.Title), SeedKey: seed.key, etag:'"1"', AuthorId:1, Created:new Date().toISOString() };
      this.data[seed.list].push(row); parents.set(seed.key,row.Id);
    }
    this.data.Setup.push({Id:1,Title:'Setup',SeedKey:'installation',etag:'"1"',Status:'Ready',SchemaVersion:1,SeedVersion:1,RunId:'',LeaseExpires:null,AuthorId:1,Created:new Date().toISOString()});
  }
  public async request(url: string, init: RequestInit = {}): Promise<TransportResponse> {
    this.calls.push(`${init.method || 'GET'} ${url}`);
    const path = decodeURIComponent(new URL(url).pathname).split('/_api/')[1], params = new URL(url).searchParams;
    const method = new Headers(init.headers).get('X-HTTP-Method') || init.method || 'GET';
    const reply = (data: unknown, status=200): TransportResponse => ({status,ok:status<300,headers:new Headers(),text:async()=>status===204?'':JSON.stringify(data)});
    if (method === 'GET' && this.stallInspection && path === 'web/effectivebasepermissions') await new Promise<void>((_resolve, reject) => {
      const abort = (): void => reject(new DOMException('Aborted', 'AbortError'));
      if (init.signal?.aborted) abort(); else init.signal?.addEventListener('abort', abort, { once: true });
    });
    if (init.body && Object.prototype.hasOwnProperty.call(JSON.parse(String(init.body)), '__metadata')) return reply({error:{message:"The property '__metadata' does not exist on this JSON-light type."}},400);
    if(method==='GET' && this.failList && path.includes(`getbytitle('EH_${this.failList}')`)) return reply({error:{message:'Injected detail read failure'}},500);
    if(method==='GET' && this.failReads && !path.includes('effectivebasepermissions')) return reply({error:{message:'Injected network failure'}},503);
    if(path.toLowerCase().endsWith('/effectivebasepermissions')) return reply({Low:String(1+(this.manage?33554432+2048:0)+(this.write?2+4+8:0)),High:'0'});
    if(path==='web/currentuser') return reply({Id:this.user.id,IsSiteAdmin:this.manage});
    if(path==='web') return reply({Id:'fixture'});
    if(path==='web/roledefinitions') return reply({value:[{Id:1073741826,RoleTypeKind:2}]});
    if(path==='web/lists' && method==='GET') {
      const filter=params.get('$filter') || '';
      return reply({value:[...this.lists].filter(name=>name!==this.unavailable && name!==this.deny && filter.includes(`Title eq 'EH_${name}'`)).map(name=>({Id:`list-${name}${name==='Market' && this.replacedMarket?'-new':''}`,Title:`EH_${name}`,Description:ownership,LastItemUserModifiedDate:String(this.versions.get(name) || 1),ItemCount:this.data[name].length,HasUniqueRoleAssignments:name==='Setup'||name==='Decisions',BaseTemplate:100}))});
    }
    if(path==='web/lists' && method==='POST') {
      const body=JSON.parse(String(init.body)),name=body.Title.replace('EH_','') as ListName;
      if(name==='Market' && this.unavailable===name){this.unavailable=undefined;this.replacedMarket=true;this.data.Market=[];this.fields.delete(name);}
      else if(this.lists.has(name))return reply({error:{message:'Existing list'}},409);
      this.lists.add(name); this.writes++; return reply({Id:`list-${name}${this.replacedMarket?'-new':''}`});
    }
    const match=path.match(/getbytitle\('EH_(\w+)'\)(.*)/); if(!match) return reply({error:{message:`Unsupported fixture route ${path}`}},400);
    const name=match[1] as ListName,suffix=match[2];
    if(name===this.deny) return reply({error:{message:'Access denied'}},403);
    if(name===this.unavailable) return reply({error:{message:'List not found'}},404);
    if(suffix.includes('/roleassignments')) return reply({value:[]});
    if(suffix.includes('/breakroleinheritance')) {this.writes++;return reply({});}
    if(suffix==='/DefaultView/ViewFields') return reply({Items:this.fields.get(name)||[]});
    if(suffix.startsWith('/fields')) {
      const def=schema.find(d=>d.name===name)!;
      if(method==='GET') {const names=Array.from((params.get('$filter')||'').matchAll(/InternalName eq '(\w+)'/g),match=>match[1]);return reply({value:def.fields.filter(field=>(!names.length||names.includes(field.name))&&(this.fields.get(name)||[]).includes(field.name)).map(field=>({InternalName:field.name,TypeAsString:field.type,Indexed:!!field.index,EnforceUniqueValues:!!field.unique,Required:!!field.required,SchemaXml:`<Field Decimals="${field.precision}"${field.lookup?` List="{list-${field.lookup}}"`:''}>${field.choices?`<CHOICES>${field.choices.map(choice=>`<CHOICE>${choice.replace(/&/g,'&amp;')}</CHOICE>`).join('')}</CHOICES>`:''}</Field>`}))});}
      const body=JSON.parse(String(init.body || '{}'));const field=body.parameters?.SchemaXml.match(/ Name="(\w+)"/)?.[1];if(field)this.fields.set(name,[...(this.fields.get(name)||[]),field]);this.writes++;return reply({});
    }
    if(suffix.startsWith('/items')) {
      if(this.slowDetail && method==='GET') await new Promise(resolve=>setTimeout(resolve,300));
      const idMatch=suffix.match(/\((\d+)\)/);
      if(method==='GET') {
        let rows=this.data[name];const filter=decodeURIComponent(params.get('$filter')||'');
        for(const cond of filter.split(' and ').filter(Boolean)) {const m=cond.match(/(\w+) eq (?:'((?:[^']|'')*)'|(\d+))/);if(m)rows=rows.filter(r=>String(r[m[1]])===(m[2]!==undefined?m[2].replace(/''/g,"'"):m[3]));}
        const metadata = new Headers(init.headers).get('Accept')?.includes('odata=minimalmetadata');
        return reply({value:rows.map(({etag,...row})=>metadata?({...row,'odata.etag':etag}):row)});
      }
      if(method==='POST' && name!=='Setup' && this.failAfterCreates!==undefined && Object.entries(this.data).filter(([key])=>key!=='Setup').reduce((n,[,rows])=>n+rows.length,0)>=this.failAfterCreates) return reply({error:{message:'Injected seed interruption'}},500);
      this.writes++;this.versions.set(name,(this.versions.get(name)||1)+1);
      if(method==='POST') {const body=JSON.parse(String(init.body));if(this.data[name].some(r=>r.SeedKey===body.SeedKey))return reply({error:{message:'Duplicate key'}},409);const row:Item={...body,Id:Math.max(0,...this.data[name].map(r=>r.Id))+1,AuthorId:1,etag:'"1"',Created:new Date().toISOString()};this.data[name].push(row);return reply(row,201);}
      const row=this.data[name].find(r=>r.Id===Number(idMatch?.[1]));
      if(!row)return reply({error:{message:'Missing item'}},404);
      if(new Headers(init.headers).get('IF-MATCH')!==row.etag)return reply({error:{message:'Conflict'}},412);
      if(method==='DELETE')this.data[name]=this.data[name].filter(r=>r!==row);
      else {Object.assign(row,JSON.parse(String(init.body)));row.etag=`"${Number(row.etag.replace(/"/g,''))+1}"`;}
      return reply({},204);
    }
    return reply({});
  }
}
