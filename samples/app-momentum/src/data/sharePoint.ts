import { dateInZone, dateOnlyToUtc, regionalTimeZone } from './dates';
import { type Host, type Person } from './model';
import { type Field, type List, fieldXml, fields, title, wire } from './schema';

export type Json = Record<string, unknown>;
export interface Row extends Json { Id: number; Title: string; Key: string; etag: string }
export class MissingLists extends Error {
  public constructor(public readonly names:List[]) {
    super(`Cannot find ${names.map(title).join(', ')} on this site.`);
    Object.setPrototypeOf(this,MissingLists.prototype);
  }
}
const titleFilter=(name:List):string=>`Title eq '${title(name)}'`;
export const escapeQuote = (value: string): string => value.replace(/'/g, "''");
export function object(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Unexpected response from Microsoft 365.');
  return value as Json;
}
export class RequestError extends Error {
  public constructor(public status: number, detail: string, correlation?: string) {
    super(`${detail} (HTTP ${status}${correlation ? `, ${correlation}` : ''})`);
    Object.setPrototypeOf(this, RequestError.prototype);
  }
}
function uncertain(error: unknown): boolean {
  return !(error instanceof RequestError) || error.status >= 500 || [408,409,429].includes(error.status)
    || (error.status === 400 && /duplicate|unique|already exists/i.test(error.message));
}
const marker = (host: Host, list: List): string => `Momentum:7e7c0f93-0b9f-41d1-a827-4a526b5fa0f6:${host.webId}:${list}:v1`;
export class SharePoint {
  public zone = '';
  // One instance belongs to one mounted web and signed-in user. Never cache writes or filtered item reads.
  private readonly snapshots = new Map<List,{version:string; rows:Row[]}>();
  private readonly permissions = new Map<List,Promise<number>>();
  private revision = 0;
  private newsRevision = 0;
  public resetSnapshots():void {
    this.revision++;
    this.newsRevision++;
    this.snapshots.clear();
    this.permissions.clear();
    this.forgetNews();
  }
  private newsRead?: {version:string; result:Promise<Row[]>};
  private offset?: number;
  private readonly ids: Partial<Record<List,string>> = {};
  public constructor(public host: Host, public readonly signal: AbortSignal) {}
  public now(): number {
    if (this.offset === undefined) throw new Error('Cannot verify the SharePoint server clock. Refresh before continuing.');
    return Date.now() + this.offset;
  }
  public async api(path: string, body?: Json, etag?: string): Promise<Json> {
    const root = `${this.host.url.replace(/\/$/,'')}/_api/`;
    const url = new URL(path, root);
    if (!url.href.startsWith(root)) throw new Error('The requested resource is outside the project web.');
    const headers: Record<string,string> = { Accept: 'application/json;odata=minimalmetadata' };
    if (body) headers['Content-Type'] = 'application/json;odata=nometadata';
    if (etag) {
      headers['IF-MATCH'] = etag;
      headers['X-HTTP-Method'] = 'MERGE';
    }
    for (let attempt = 0; ; attempt++) {
      this.signal.throwIfAborted();
      const response = await this.host.request(url.href, {
        method: body ? 'POST' : 'GET', headers, cache:'no-store',
        signal: AbortSignal.any([this.signal, AbortSignal.timeout(60000)]),
        body: body ? JSON.stringify(body) : undefined
      });
      const clock = Date.parse(response.headers.get('Date') || '');
      if (Number.isFinite(clock)) this.offset = clock - Date.now();
      const text = await response.text();
      this.signal.throwIfAborted();
      if (response.ok) {
        const data=text.trim() ? object(JSON.parse(text)) : {};
        const version=response.headers.get('ETag');
        if(version && !data['odata.etag'] && !data['@odata.etag'])data['odata.etag']=version;
        return data;
      }
      if (!body && [429,503].includes(response.status) && attempt < 3) {
        const after = response.headers.get('Retry-After');
        const wait = !after ? 1000 * 2 ** attempt : /^\d+$/.test(after) ? Number(after)*1000 : Date.parse(after)-this.now();
        if (Number.isFinite(wait) && wait <= 60000) {
          await new Promise(resolve => setTimeout(resolve, Math.max(0,wait)));
          continue;
        }
      }
      const reason = response.status === 412 ? 'Someone else changed this record. Reopen it to review their changes.' :
        response.status === 403 ? 'SharePoint denied access. Check your site permissions.' :
        text.startsWith('{') ? text.slice(0,300) : 'SharePoint could not complete this action.';
      throw new RequestError(response.status, reason, response.headers.get('SPRequestGuid') || undefined);
    }
  }
  public async collection(path: string): Promise<Json[]> {
    const rows: Json[] = [];
    const seen = new Set<string>();
    while (path) {
      if (seen.has(path)) throw new Error('Repeated SharePoint paging link.');
      seen.add(path);
      const page = await this.api(path);
      if (!Array.isArray(page.value)) throw new Error('SharePoint did not return a collection.');
      rows.push(...page.value.map(object));
      path = String(page['@odata.nextLink'] || page['odata.nextLink'] || '');
    }
    return rows;
  }
  public async initialize(): Promise<void> {
    const [region, user] = await Promise.all([this.api('web/regionalsettings/timezone?$select=Id'),this.api('web/currentuser?$select=Id,LoginName')]);
    if (!Number(user.Id) || !user.LoginName) throw new Error('Cannot verify the signed-in SharePoint user.');
    this.host = {...this.host,userId:Number(user.Id),user:{...this.host.user,key:`site:${user.Id}`,login:String(user.LoginName)}};
    this.zone = regionalTimeZone(Number(region.Id));
  }
  public async owner(): Promise<boolean> {
    const viewAddEditItems = 1 | 2 | 4;
    const manageLists = 2048;
    const required = manageLists | viewAddEditItems;
    try {
      const [access,user] = await Promise.all([this.api('web/effectivebasepermissions'),this.api('web/currentuser?$select=Id')]);
      if ((Number(access.Low) & required) !== required || !user.Id || user.Id !== this.host.userId) return false;
      const group = await this.api('web/associatedownergroup?$select=Id');
      const groups = await this.collection('web/currentuser/groups?$select=Id');
      return !!group.Id && groups.some(g => g.Id === group.Id);
    } catch (error) {
      if (error instanceof RequestError && error.status === 403) return false;
      throw error;
    }
  }
  public async resolve(person: Person): Promise<number> {
    const result = await this.api('web/ensureuser',{logonName:person.login});
    const login = String(result.LoginName || '').split('|').pop()?.toLowerCase();
    if (!login || login !== person.login.split('|').pop()?.toLowerCase() || result.PrincipalType !== 1 || !Number(result.Id))
      throw new Error(`Could not verify ${person.name} as a user on this site.`);
    return Number(result.Id);
  }
  public path(name: List): string {
    const id = this.ids[name];
    return id ? `web/lists(guid'${id}')` : `web/lists/getbytitle('${title(name)}')`;
  }
  private readonly views = new Map<List,string>();
  public listUrl(name: List): string | undefined { return this.views.get(name); }
  public rights(name: List): Promise<number> {
    const existing=this.permissions.get(name);
    if(existing) return existing;
    const request=this.api(`${this.path(name)}/effectivebasepermissions`).then(value=>Number(value.Low))
      .catch((error:unknown)=>{this.permissions.delete(name);throw error;});
    this.permissions.set(name,request);
    return request;
  }
  public news(version:string):Promise<Row[]> {
    if(this.newsRead?.version===version) return this.newsRead.result;
    const result=this.rows('News').catch((error:unknown)=>{
      if(this.newsRead?.result===result) this.newsRead=undefined;
      throw error;
    });
    this.newsRead={version,result};
    return result;
  }
  public forgetNews():void {
    this.newsRead=undefined;
    this.permissions.delete('News');
  }
  public async info(name: List): Promise<Json | undefined> {
    const rows = await this.collection(`web/lists?$filter=${encodeURIComponent(titleFilter(name))}&$select=Title,Id,Description,BaseTemplate,HasUniqueRoleAssignments,LastItemUserModifiedDate,DefaultViewUrl,ItemCount`);
    return this.verifyList(name,rows);
  }
  private verifyList(name:List,rows:Json[]): Json | undefined {
    if (!rows.length) return undefined;
    const row = rows[0];
    if (rows.length !== 1 || row.Description !== marker(this.host,name) || row.BaseTemplate !== 100 ||
      row.HasUniqueRoleAssignments !== false || !/^[a-f0-9-]{36}$/i.test(String(row.Id)) ||
      (this.ids[name] && this.ids[name] !== row.Id)) throw new Error(`Incompatible list or permissions: ${title(name)}. Ask a site owner to review it.`);
    this.ids[name] = String(row.Id);
    if (typeof row.DefaultViewUrl === 'string' && row.DefaultViewUrl.startsWith('/')) {
      const view = new URL(row.DefaultViewUrl,this.host.url);
      if (view.origin===new URL(this.host.url).origin) this.views.set(name,view.href);
    }
    return row;
  }
  private async versions(names:List[]):Promise<Map<List,string>> {
    const filter=names.map(titleFilter).join(' or ');
    const meta=await this.collection(`web/lists?$filter=${encodeURIComponent(filter)}&$select=Title,Id,Description,BaseTemplate,HasUniqueRoleAssignments,LastItemUserModifiedDate,ItemCount,DefaultViewUrl`);
    const versions=new Map<List,string>();
    const missing:List[]=[];
    for(const name of names) {
      const rows=meta.filter(r=>r.Title===title(name));
      if(name==='News' && !rows.length) continue;
      if(!rows.length){missing.push(name);continue;}
      const list=this.verifyList(name,rows);
      if(!list?.LastItemUserModifiedDate) throw new Error(`Cannot verify ${title(name)}. Check site access and refresh.`);
      versions.set(name,`${list.Id}:${list.LastItemUserModifiedDate}:${list.ItemCount}`);
    }
    if(missing.length)throw new MissingLists(missing);
    return versions;
  }
  public async snapshot(names:List[], includeNewsMetadata=false):Promise<{
    rows:(name:List)=>Row[]; newsVersion?:string
  }> {
    const check:List[]=includeNewsMetadata ? [...names,'News'] : names;
    for(let attempt=0;attempt<3;attempt++){
      const generation=this.revision;
      const before=await this.versions(check);
      const pending=new Map<List,Row[]>();
      const changed=names.filter(n=>this.snapshots.get(n)?.version!==before.get(n));
      for(const name of names) {
        const cached=this.snapshots.get(name);
        if(cached) pending.set(name,cached.rows);
      }
      await Promise.all(changed.map(async name=>{
        const rows=await this.rows(name);
        // A setup draft can include directory identifiers and never belongs in the board cache.
        pending.set(name,name==='Setup'?rows.map(({Id,Key,Title,etag,State,Step,IncludeNews})=>({Id,Key,Title,etag,State,Step,IncludeNews})):rows);
      }));
      const after=changed.length ? await this.versions(check) : before;
      this.signal.throwIfAborted();
      if(generation!==this.revision || check.some(n=>before.get(n)!==after.get(n))) continue;
      for(const n of changed) this.snapshots.set(n,{version:after.get(n)!,rows:pending.get(n)!});
      return {
        rows:(name:List):Row[]=>{
          const rows=pending.get(name);
          if(!rows) throw new Error(`Missing ${title(name)} snapshot.`);
          return rows.slice();
        },
        newsVersion:after.has('News') ? `${after.get('News')}:${this.newsRevision}` : undefined
      };
    }
    throw new Error('Project data changed during refresh. Try again.');
  }
  private invalidate(name:List):void {
    this.revision++;
    this.snapshots.delete(name);
    if(name==='News'){this.newsRevision++;this.newsRead=undefined;}
  }
  public async ensureList(name: List): Promise<void> {
    if (await this.info(name)) return;
    try { await this.api('web/lists',{Title:title(name),Description:marker(this.host,name),BaseTemplate:100,EnableVersioning:true}); }
    catch (error) { if (!uncertain(error) || !await this.info(name)) throw error; }
    if (!await this.info(name)) throw new Error(`Cannot verify ${title(name)}.`);
  }
  public async metadata(name: List): Promise<Json[]> {
    const filter = fields(name).map(f => `InternalName eq '${f.name}'`).join(' or ');
    return this.collection(`${this.path(name)}/fields?$filter=${encodeURIComponent(filter)}&$select=InternalName,TypeAsString,Required,Indexed,EnforceUniqueValues,SchemaXml`);
  }
  private check(name: List, f: Field, actual?: Json): void {
    const xml = new DOMParser().parseFromString(String(actual?.SchemaXml),'text/xml').documentElement;
    const attr = (key: string): string | null => xml.getAttribute(key);
    if (!actual || actual.TypeAsString !== f.type || actual.Required !== f.required ||
      (f.indexed && !actual.Indexed) || (f.unique && !actual.EnforceUniqueValues) ||
      (f.day && attr('Format') !== 'DateOnly') || (f.type === 'Number' && attr('Decimals') !== '0') ||
      (f.type === 'User' && attr('UserSelectionMode') !== 'PeopleOnly') ||
      (f.target && (attr('List')?.replace(/[{}]/g,'').toLowerCase() !== this.ids[f.target]?.toLowerCase() ||
        attr('RelationshipDeleteBehavior') !== 'Restrict')) ||
      (f.choices && Array.from(xml.getElementsByTagName('CHOICE')).map(el=>el.textContent).join('|') !== f.choices.join('|')))
      throw new Error(`Review the field ${title(name)} / ${f.name}. Its definition is missing or incompatible.`);
  }
  public async schema(name: List, ensure?: (label: string) => Promise<void>): Promise<void> {
    let rows = await this.metadata(name);
    for (const f of fields(name)) {
      const current = (): Json | undefined => rows.find(r => r.InternalName === f.name);
      if (ensure && !current()) {
        for (let attempt = 0; ; attempt++) {
          try {
            await this.api(`${this.path(name)}/fields/createfieldasxml`,{
              parameters:{SchemaXml:fieldXml(f,this.ids),Options:f.hiddenInView ? 8 : 24}
            });
            rows = await this.metadata(name);
            break;
          } catch (error) {
            if (error instanceof RequestError && error.status === 403) throw error;
            rows = await this.metadata(name);
            if (current()) break;
            if (!(error instanceof Error) || !error.message.includes('0x8007047E') || attempt === 2) throw error;
            await new Promise(resolve => setTimeout(resolve,500*(attempt+1)));
          }
        }
      }
      this.check(name,f,current());
      await ensure?.(`${name} / ${f.name}`);
    }
    const viewPath = `${this.path(name)}/DefaultView/ViewFields`;
    let view = await this.api(viewPath);
    for (const column of ['Title',...fields(name).filter(f=>!f.hiddenInView).map(f=>f.name)]) {
      if (ensure && Array.isArray(view.Items) && !view.Items.includes(column)) {
        await this.api(`${viewPath}/addviewfield('${column}')`,{});
        view = await this.api(viewPath);
      }
      if (!Array.isArray(view.Items) || !view.Items.includes(column)) throw new Error(`${title(name)} view is missing ${column}.`);
    }
    await ensure?.(`${name} view`);
  }
  public async rows(name: List, filter?: string): Promise<Row[]> {
    const columns = fields(name);
    const select = ['Id','Title',...columns.map(wire)].join(',');
    const author = name === 'News' ? ',Author/Title,Created,Modified&$expand=Author' : '';
    const data = await this.collection(`${this.path(name)}/items?$select=${select}${author}&$top=1000${filter ? `&$filter=${encodeURIComponent(filter)}` : ''}`);
    const keys = new Set<string>();
    return data.map(row => {
      const etag = String(row['odata.etag'] || row['@odata.etag'] || '');
      if (!etag || etag === '*' || !row.Id || !row.Title || !row.Key || keys.has(String(row.Key)))
        throw new Error(`Missing identity, duplicate key or missing version in ${title(name)}.`);
      keys.add(String(row.Key));
      for (const f of columns) {
        if (f.day && row[f.name]) row[f.name] = dateInZone(String(row[f.name]),this.zone);
      }
      return {...row,Id:Number(row.Id),Title:String(row.Title),Key:String(row.Key),etag};
    });
  }
  public async save(name: List, values: Json, previous?: Row): Promise<Row> {
    const payload = {...values};
    for (const f of fields(name)) {
      if (f.day && values[f.name]) payload[f.name] = dateOnlyToUtc(String(values[f.name]),this.zone);
    }
    if (previous && (!previous.etag || previous.etag === '*')) throw new Error('Reopen the record to get the latest version.');
    const stable = previous?.Key || String(values.Key);
    const read = (): Promise<Row[]> => this.rows(name,`Key eq '${escapeQuote(stable)}'`);
    let result: Row[] | undefined;
    this.invalidate(name);
    try {
      await this.api(`${this.path(name)}/items${previous ? `(${previous.Id})` : ''}`,payload,previous?.etag);
    } catch (error) {
      if (previous || !uncertain(error)) throw error;
      result = await read();
      if (!result.length) throw error;
    } finally { this.invalidate(name); }
    const [saved] = result || await read();
    const normalize = (v: unknown): unknown => v === '' || v === undefined ? null : v;
    if (!saved || (previous && saved.Id !== previous.Id) ||
      Object.entries(values).some(([k,v]) => normalize(saved[k]) !== normalize(v) &&
        !(['LeaseUntil','PublishedAt'].includes(k) && v && Math.abs(Date.parse(String(saved[k])) - Date.parse(String(v))) < 1000)))
      throw new Error(`Could not verify the saved ${name} record. Refresh before trying again.`);
    return saved;
  }
}
