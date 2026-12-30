import { type Board, type Work, totals, validateWork } from '../data/model';
import { dateInZone, dateOnlyToUtc } from '../data/dates';
import { fieldXml, fields, inventory } from '../data/schema';
import { type Plan } from '../data/model';

const task:Work={id:1,key:'one',etag:'"2"',title:'Capture an idea',priority:'Normal',details:'',label:'',reason:'',stage:11,blocked:false,due:''};
const board:Board={name:'Pilot',brand:'Relay',start:'2026-01-01',end:'2026-01-31',mission:'Launch',context:'',newsEnabled:false,
  team:[{id:7,name:'A',principal:42,key:'site:42',active:true}],stages:[{id:11,title:'Ideas'},{id:9,title:'Shipped'}],
  dates:[],tasks:[task],today:'2026-01-15',readAt:new Date(),canAdd:true,canEdit:true};
describe('Work transitions',()=>{
  it('allows a title alone in the first stage only and requires team row IDs, not site user IDs',()=>{
    expect(validateWork(task,board)).toBe('');
    const moved={...task,stage:9};
    expect(validateWork(moved,board)).toMatch(/owner/);
    expect(validateWork({...moved,owner:42,due:board.today},board)).toMatch(/teammate/);
    expect(validateWork({...moved,owner:7,due:board.today},board)).toBe('');
  });
  it('counts open days by calendar day, not empty dates or previously finished items',()=>{
    expect(totals({...board,tasks:[task,{...task,due:'2026-01-21'},{...task,due:'2026-01-22'},
      {...task,stage:9,due:board.today},{...task,due:'2026-01-14',blocked:true}]})).toEqual({complete:1,soon:1,blocked:1});
  });
  it('preserves site days across summer time changes and extreme offsets',()=>{
    for(const zone of ['Europe/Helsinki','Pacific/Auckland','America/New_York']) {
      expect(dateInZone(dateOnlyToUtc('2026-03-29',zone),zone)).toBe('2026-03-29');
    }
  });
  it('changes consent counts only for the opt-in list and restricts each indexed relationship',()=>{
    const plan:Plan={...board,people:[],stages:[],dates:[],news:false};
    expect(inventory(plan)).toMatchObject({count:35,indexes:12});
    expect(inventory({...plan,news:true})).toMatchObject({count:38,indexes:14});
    const xml=fieldXml(fields('Work').find(f=>f.target==='Team')!,{Team:'aaaaaaaa-0000-0000-0000-000000000001'});
    expect(xml).toContain('Indexed="TRUE"');
    expect(xml).toContain('RelationshipDeleteBehavior="Restrict"');
    expect(xml).toContain('Required="FALSE"');
  });
});
