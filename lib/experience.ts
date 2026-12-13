export type Difficulty='relaxed'|'classic'|'expert';
export type GameOptions={quality:'auto'|'performance'|'balanced'|'high';sensitivity:number;distance:number;invertY:boolean;difficulty:Difficulty;daylight:'day'|'golden'|'overcast';autoRun:boolean};
export const DEFAULT_OPTIONS:GameOptions={quality:'auto',sensitivity:1,distance:1,invertY:false,difficulty:'classic',daylight:'overcast',autoRun:true};
export function cleanOptions(value:Partial<GameOptions>={}):GameOptions{
 const clamp=(n:unknown,a:number,b:number,f:number)=>typeof n==='number'&&Number.isFinite(n)?Math.max(a,Math.min(b,n)):f;
 return {quality:['auto','performance','balanced','high'].includes(value.quality??'')?value.quality!: 'auto',sensitivity:clamp(value.sensitivity,.4,2,1),distance:clamp(value.distance,.7,1.3,1),invertY:value.invertY===true,difficulty:['relaxed','classic','expert'].includes(value.difficulty??'')?value.difficulty!:'classic',daylight:value.daylight==='golden'||value.daylight==='day'?value.daylight:'overcast',autoRun:value.autoRun!==false};
}
export function readOptions():GameOptions{try{return cleanOptions(JSON.parse(localStorage.getItem('wh-options-v1')||'{}'));}catch{return {...DEFAULT_OPTIONS};}}
export const DIFFICULTY={relaxed:{race:.82,flight:.8,targetLife:1.4},classic:{race:1,flight:1,targetLife:1},expert:{race:1.08,flight:1.2,targetLife:.78}};
export const TOURS=[
 {id:'estate',name:'Around the estate',detail:'Gardens, portraits, press and the South Lawn.',stops:['rose','colonnade','press-tents','north','helipad','pool']},
 {id:'ceremonial',name:'The state rooms',detail:'A visit through the ceremonial heart of the Residence.',stops:['entrance','cross-hall','east-room','green','blue','red','dining']},
 {id:'executive',name:'A day in the West Wing',detail:'From the briefing room to the President’s desk.',stops:['press','cabinet','roosevelt','oval','situation']}
] as const;
export type PersonalRecord={score:number;seconds:number;rank?:number;cleared?:number};
/** Local saves can be old, incomplete, or edited; never render unchecked values. */
export function cleanRecords(value:unknown):Record<string,PersonalRecord>{
 const result:Record<string,PersonalRecord>={};if(!value||typeof value!=='object'||Array.isArray(value))return result;
 for(const [key,item]of Object.entries(value)){if(!/^(race|flight|blaster)-(relaxed|classic|expert)$/.test(key)||!item||typeof item!=='object')continue;const r=item as PersonalRecord;
  if(!Number.isFinite(r.score)||r.score<0||!Number.isFinite(r.seconds)||r.seconds<0)continue;
  if(key.startsWith('race-')&&(!Number.isInteger(r.rank)||r.rank!<1||r.rank!>4))continue;
  result[key]={score:r.score,seconds:r.seconds,...(r.rank!==undefined?{rank:r.rank}:{}),...(Number.isInteger(r.cleared)&&r.cleared!>=0?{cleared:r.cleared}:{})};
 }return result;
}
export function cleanJournal(value:unknown,places:readonly string[],people:readonly string[]){
 const data=value&&typeof value==='object'?value as {visited?:unknown;met?:unknown}:{};
 const ids=(items:unknown,allowed:readonly string[])=>Array.isArray(items)?[...new Set(items.filter((id):id is string=>typeof id==='string'&&allowed.includes(id)))]:[];
 return {visited:ids(data.visited,places),met:ids(data.met,people)};
}
export function betterRecord(next:PersonalRecord,prior:PersonalRecord|undefined,race:boolean){return !prior||(race?(next.rank??4)<(prior.rank??4)||next.rank===prior.rank&&next.seconds<prior.seconds:next.score>prior.score);}
/** Bounded 60 Hz movement steps; challenge clocks separately receive wall time. */
export function frameSteps(elapsed:number){const duration=Math.min(.25,Math.max(0,elapsed));return {count:Math.max(1,Math.ceil(duration*60)),duration};}
