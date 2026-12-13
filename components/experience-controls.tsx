'use client';
import {useEffect,useRef,useState} from 'react';
import {Camera,Check,Compass,Settings2,Trophy,X} from 'lucide-react';
import {DEFAULT_OPTIONS,TOURS,betterRecord,cleanJournal,cleanRecords,type GameOptions,type PersonalRecord} from '@/lib/experience';
import {destinations,npcs} from '@/lib/world-data';
import type {GameState} from '@/lib/game';

export function ExperienceOptions({value,onChange,onPhoto,onRecenter,challenge}:{value:GameOptions;challenge:boolean;onChange:(v:GameOptions)=>void;onPhoto:()=>void;onRecenter:()=>void}){
 const set=<K extends keyof GameOptions>(k:K,v:GameOptions[K])=>onChange({...value,[k]:v});
 return <div className="experience-options"><section><h3><Settings2 size={18}/> Make it feel right</h3>
 <label>Graphics<select value={value.quality} onChange={e=>set('quality',e.target.value as GameOptions['quality'])}><option value="auto">Auto · adapts to your device</option><option value="performance">Performance · fewer shadows</option><option value="balanced">Balanced</option><option value="high">High detail</option></select></label>
 <label>Look sensitivity <output>{value.sensitivity.toFixed(1)}×</output><input type="range" min="0.4" max="2" step="0.1" value={value.sensitivity} onChange={e=>set('sensitivity',+e.target.value)}/></label>
 <label>Camera distance <output>{value.distance.toFixed(1)}×</output><input type="range" min="0.7" max="1.3" step="0.05" value={value.distance} onChange={e=>set('distance',+e.target.value)}/></label>
 <label className="option-check"><input type="checkbox" checked={value.invertY} onChange={e=>set('invertY',e.target.checked)}/> Invert vertical look</label>
 <label className="option-check"><input type="checkbox" checked={value.autoRun} onChange={e=>set('autoRun',e.target.checked)}/> Run at the edge of the thumbstick</label>
 <button onClick={onRecenter}>Center camera behind Trump <kbd>L</kbd></button></section>
 <section><h3><Trophy size={18}/> Set the challenge</h3><div className="difficulty-options">{(['relaxed','classic','expert'] as const).map(d=><button key={d} disabled={challenge} aria-pressed={value.difficulty===d} onClick={()=>set('difficulty',d)}>{d}</button>)}</div><p>{value.difficulty==='relaxed'?'Slower rivals and flight, longer target windows. A good place to learn.':value.difficulty==='expert'?'Faster rivals and flight, shorter target windows. Earn a separate record.':'The standard race pace, flight speed, and target windows.'}</p><small>Difficulty is locked during challenges. Records are separate for each level.</small></section>
 <section><h3><Camera size={18}/> Take in the view</h3><label>Outdoor light<select value={value.daylight} onChange={e=>set('daylight',e.target.value as GameOptions['daylight'])}><option value="overcast">Overcast</option><option value="day">Clear afternoon</option><option value="golden">Golden hour</option></select></label><button onClick={onPhoto}>Open photo mode</button><p>Hide the interface, drag to frame the view, and save a picture.</p></section><button className="reset-options" onClick={()=>onChange({...DEFAULT_OPTIONS})}>Restore defaults</button></div>;
}

export function TourChoices({onStart}:{onStart:(id:string)=>void}){return <section className="tour-choices"><h3><Compass size={20}/> Guided visits</h3>{TOURS.map(t=><button key={t.id} onClick={()=>onStart(t.id)}><div><strong>{t.name}</strong><span>{t.detail}</span></div><small>{t.stops.length} stops</small></button>)}</section>;}
export function TourGuide({id,state,onTravel,onClose,hidden=false}:{hidden?:boolean;id:string;state:GameState;onTravel:(id:string)=>void;onClose:()=>void}){
 const tour=TOURS.find(t=>t.id===id)!;
 const [index,setIndex]=useState(0),[arrived,setArrived]=useState(false);
 const stop=destinations.find(d=>d.id===tour.stops[index])!;
 useEffect(()=>{const dx=state.x-stop.x,dz=state.z-stop.z,inside=stop.room?Math.abs(dx)<stop.room.w/2&&Math.abs(dz)<stop.room.d/2:Math.hypot(dx,dz)<8;if(state.zone===stop.zone&&inside)setArrived(true);},[state.x,state.z,state.zone,stop]);
 return <aside className="tour-guide" style={hidden?{display:"none"}:undefined}><div><small>{tour.name} · {index+1}/{tour.stops.length}</small><button onClick={onClose} aria-label="End guided visit"><X size={16}/></button></div><strong>{stop.name}</strong><p>{stop.description}</p>{arrived?<><span className="tour-arrived"><Check size={14}/> You’re here. Look around at your own pace.</span><button onClick={()=>{if(index===tour.stops.length-1)onClose();else{setIndex(i=>i+1);setArrived(false);}}}>{index===tour.stops.length-1?'Finish visit':'Next stop'}</button></>:<button onClick={()=>onTravel(stop.id)}>Take me there</button>}</aside>;
}

export function useVisitJournal(state:GameState){
 const [journal,setJournal]=useState<{visited:string[];met:string[]}>({visited:[],met:[]});
 useEffect(()=>{try{setJournal(cleanJournal(JSON.parse(localStorage.getItem('wh-journal-v1')||'{}'),destinations.map(d=>d.id),npcs.map(n=>n.id)));}catch{}},[]);
 const visited=state.visited.join(','),met=state.met.join(',');
 useEffect(()=>{setJournal(old=>{const next={visited:[...new Set([...old.visited,...visited.split(',').filter(Boolean)])],met:[...new Set([...old.met,...met.split(',').filter(Boolean)])]};try{localStorage.setItem('wh-journal-v1',JSON.stringify(next));}catch{}return next;});},[visited,met]);
 return journal;
}
export function ChallengeRecords({state,difficulty}:{state:GameState;difficulty:GameOptions['difficulty']}){
 const [records,setRecords]=useState<Record<string,PersonalRecord>>({}),saved=useRef('');
 useEffect(()=>{try{setRecords(cleanRecords(JSON.parse(localStorage.getItem('wh-records-v1')||'{}')));}catch{}},[]);
 const mode=state.arcade?.mode??'off',finished=mode==='race'?state.race?.finished:state.arcade?.finished;
 useEffect(()=>{if(!finished){saved.current='';return;}const key=mode+'-'+difficulty;if(saved.current===key)return;saved.current=key;const next:PersonalRecord=mode==='race'?{score:0,seconds:state.race!.seconds,rank:state.race!.rank}:{score:state.arcade!.score,seconds:state.arcade!.seconds,cleared:state.arcade!.cleared};setRecords(old=>{if(!betterRecord(next,old[key],mode==='race'))return old;const updated={...old,[key]:next};try{localStorage.setItem('wh-records-v1',JSON.stringify(updated));}catch{}return updated;});},[finished,mode,difficulty,state.race,state.arcade]);
 if(!finished)return null;const record=records[mode+'-'+difficulty];
 return record?<div className="personal-record"><Trophy size={16}/> {difficulty} best · {mode==='race'?`${record.rank}/4 · ${record.seconds.toFixed(1)}s`:`${record.score.toLocaleString()} pts`}</div>:null;
}

export function QuickGuide(){return <div className="quick-guide">{[['Explore','WASD / arrows move · Shift runs · Space jumps. Use E near a door, chair, person, or cart.'],['Look around','Drag to orbit. F changes view. L centers behind Trump. Adjust sensitivity and distance in Options.'],['On your phone','Left thumb moves. Right thumb drags the view. You can move, turn, run, and jump together.'],['Race','Auto throttle. A/D steer, S/Space brake, Shift boosts, X uses a collected item. Steering assist is optional.'],['Fly','The course moves you forward. Steer with WASD or the stick. Mint is the next gate. Shift boosts; free flight adds Space up and C down.'],['Shoot','Point and hold to fire, or aim with WASD/arrows and fire with X. R reloads. Clear targets before their bars expire.']].map(([title,copy])=><section key={title}><h3>{title}</h3><p>{copy}</p></section>)}</div>;}
