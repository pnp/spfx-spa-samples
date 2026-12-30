import { expect, test } from '@playwright/test';
import { type Work, type WorkSnapshot, totals } from '../src/data/model';
import { progressData } from '../src/data/progress';

const base:WorkSnapshot = {
  today:'2026-12-29',readAt:new Date('2026-12-29T10:00:00Z'),
  stages:[{id:9,title:'Incoming'},{id:7,title:'Doing'},{id:3,title:'Delivered'}],
  team:[{id:2,key:'a',name:'Alex',active:true,principal:22},{id:4,key:'b',name:'Bea',active:true,principal:44}],
  tasks:[]
};
function work(id:number,due:string,stage=7):Work {
  return {id,key:String(id),etag:'"1"',title:`Task ${id}`,details:'',label:'',priority:'Normal',
    due,owner:due?2:undefined,stage,blocked:id===2,reason:''};
}
test('owner and date totals include unscheduled work and respect site day boundaries across years',()=>{
  const tasks=[work(1,'2026-12-28'),work(2,base.today),work(3,'2027-01-04'),work(4,'2027-01-05'),work(5,'',9),work(6,base.today,3)];
  const snapshot={...base,tasks};
  const stats=progressData(snapshot);
  expect(stats.dates.map(g=>g.tasks.map(t=>t.id))).toEqual([[1],[2,3],[4],[5]]);
  expect(stats.owners.map(g=>g.tasks.length)).toEqual([4,0,1]);
  expect(stats.stages.map(g=>g.tasks.length)).toEqual([1,4,1]);
  expect(stats.blocked.map(t=>t.id)).toEqual([2]);
  expect(totals(snapshot)).toEqual({complete:stats.complete.length,soon:stats.dates[1].tasks.length,blocked:stats.blocked.length});
});
test('an empty project has no rate; reopening a completed task moves it into both open breakdowns',()=>{
  expect(progressData(base).rate).toBeUndefined();
  const task=work(1,base.today,3);
  const complete=progressData({...base,tasks:[task]});
  expect(complete.rate).toBe(1);
  expect(complete.open).toHaveLength(0);
  const reopened=progressData({...base,tasks:[{...task,stage:9,owner:4}]});
  expect(reopened.rate).toBe(0);
  expect(reopened.owners[0].member?.id).toBe(4);
  expect(reopened.dates[1].tasks).toHaveLength(1);
});
