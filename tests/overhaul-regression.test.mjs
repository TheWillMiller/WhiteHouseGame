// Run from the game root after: node tests/world.test.cjs
// This also runs outside tests/; WHITE_HOUSE_GAME_ROOT optionally overrides cwd.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const root=resolve(process.env.WHITE_HOUSE_GAME_ROOT||process.cwd());
const moduleAt=path=>import(pathToFileURL(path.startsWith('.qa/')&&process.env.WHITE_HOUSE_QA_ROOT?resolve(process.env.WHITE_HOUSE_QA_ROOT,path.slice(4)):resolve(root,path)).href);
const T=await moduleAt('node_modules/three/build/three.module.js');
globalThis.DOMRect??=class{};
const ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>({getContext:()=>ctx})});
globalThis.window=Object.assign(new EventTarget(),{devicePixelRatio:1,location:{pathname:'/'},matchMedia:()=>({matches:false})});
globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn();}disconnect(){}};
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v))};
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.__testRenderer=()=>({domElement:Object.assign(new EventTarget(),{setAttribute(){},focus(){},remove(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:1280,height:800};}}),shadowMap:{},setPixelRatio(){},setSize(){},dispose(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);}});
const {Game}=await moduleAt('.qa/game.mjs');
const {CartRace}=await moduleAt('.qa/cart-race.mjs');
const {DEFAULT_OPTIONS,cleanOptions,readOptions,betterRecord,frameSteps,TOURS}=await moduleAt('.qa/experience.mjs');
const {destinations}=await moduleAt('.qa/world-data.mjs');
const close=(actual,expected,message,tolerance=1e-7)=>assert(Math.abs(actual-expected)<tolerance,`${message}: ${actual} vs ${expected}`);

// Imported options are bounded, including non-finite numeric values and bad JSON.
assert.deepEqual(cleanOptions({quality:'ultra',sensitivity:Infinity,distance:-8,invertY:'yes',difficulty:'impossible',daylight:'night',autoRun:false}),{...DEFAULT_OPTIONS,distance:.7,autoRun:false});
assert.equal(cleanOptions({sensitivity:99,distance:99}).sensitivity,2);
assert.equal(cleanOptions({sensitivity:-1,distance:99}).distance,1.3);
for(const bad of ['{broken','null']){storage.set('wh-options-v1',bad);assert.deepEqual(readOptions(),DEFAULT_OPTIONS);}
storage.set('wh-options-v1',JSON.stringify({...DEFAULT_OPTIONS,autoRun:false,difficulty:'expert'}));
assert.equal(readOptions().autoRun,false);assert.equal(readOptions().difficulty,'expert');
assert(betterRecord({score:0,seconds:120,rank:1},{score:0,seconds:90,rank:2},true),'rank outranks time');
assert(betterRecord({score:0,seconds:89,rank:2},{score:0,seconds:90,rank:2},true),'faster equal placement wins');
assert(!betterRecord({score:0,seconds:10,rank:3},{score:0,seconds:90,rank:2},true));
assert(betterRecord({score:201,seconds:60},{score:200,seconds:60},false));
assert(!betterRecord({score:200,seconds:50},{score:200,seconds:60},false),'equal score does not replace the record');
for(const tour of TOURS)for(const id of tour.stops)assert(destinations.some(d=>d.id===id),`tour stop ${id} exists`);
for(const elapsed of [0,1/120,1/60,1/15,.25,1]){const s=frameSteps(elapsed);assert(s.count>=1&&s.count<=15);assert(s.duration/s.count<=1/60+1e-12);close(s.duration,Math.min(.25,elapsed),'simulation cap');}

let publications=0;const game=new Game({appendChild(){},clientWidth:1280,clientHeight:800},()=>publications++,()=>{},()=>{});
let now=1000;game.loop(now);
const frames=(count=1,fps=60)=>{for(let i=0;i<count;i++)game.loop(now+=1000/fps);};
try{
 // Turning off thumbstick auto-run must affect actual locomotion, not only labels.
 game.change('grounds',0,80);game.setOptions({...DEFAULT_OPTIONS,autoRun:false});game.moveStick(1,0);frames(40);
 const walking=Math.hypot(game.motor.x,game.motor.z);assert(walking>1,'full stick still walks');
 game.change('grounds',0,80);game.setOptions({...DEFAULT_OPTIONS,autoRun:true});game.moveStick(1,0);frames(40);
 assert(Math.hypot(game.motor.x,game.motor.z)>walking*1.4,'auto-run meaningfully changes speed');
 game.moveStick(0,0);

 // Whole-game 15fps integration: clocks and HUD publication consume full elapsed time.
 game.startArcade('blaster');frames(2);game.arcade.fire(game.camera.position,new T.Vector3(0,1,0));
 const initialSeconds=game.arcade.seconds;publications=0;frames(150,15);
 close(game.arcade.seconds,initialSeconds-10,'15fps challenge clock');
 assert(publications>=100,'blaster HUD continues publishing at low fps');

 // No fake background frames: browser rAF is actually suspended for this interval.
 let seconds=game.arcade.seconds,position=game.player.position.clone();
 window.dispatchEvent(new Event('blur'));now+=60000;window.dispatchEvent(new Event('focus'));game.loop(now);
 close(game.arcade.seconds,seconds,'blur/focus discards suspended wall time');assert(game.player.position.equals(position));
 frames(1);close(game.arcade.seconds,seconds-1/60,'clock resumes on following frame');
 seconds=game.arcade.seconds;document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));now+=60000;document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));game.loop(now);
 close(game.arcade.seconds,seconds,'visibility-only resume discards suspended wall time');

 // Prove Game forwards capped simulation dt and uncapped clockDt independently.
 // Keep cart inactive so the real loop uses ordinary movement and camera paths.
 game.startArcade('off');game.startArcade('blaster');game.arcade.mode='race';
 const updates=[];game.race={update:(dt,p,clockDt)=>updates.push([dt,clockDt]),snapshot:()=>null,ready:()=>true,stop(){}};
 game.cart={driving:false,object:new T.Group(),motor:{speed:0},contains:()=>false};game.loop(now+=1000);
 close(updates.reduce((n,[dt])=>n+dt,0),.25,'race simulation forwarding');
 close(updates.reduce((n,[,dt])=>n+dt,0),1,'race wall-clock forwarding');
 game.cart=null;game.race=null;game.arcade.mode='blaster';
}finally{game.cart=null;game.race=null;game.dispose();}

// Run real CartRace.update with one lightweight rival; no GLB fixture is required.
const makeRace=()=>{
 const object=new T.Group();object.position.set(100,0,100);
 const rival={angle:1.2,lane:0,speed:10,slow:0,cart:{object,motor:{},placeOnCourse(p){object.position.copy(p);}}};
 const race=Object.create(CartRace.prototype);Object.assign(race,{finished:false,countdown:0,seconds:0,recovery:0,difficulty:'classic',passed:0,rivals:[rival]});return race;
};
const normal=makeRace(),stalled=makeRace(),farPlayer=new T.Vector3(10000,10,10000);
normal.update(.25,farPlayer,.25);stalled.update(.25,farPlayer,1);
close(normal.rivals[0].angle,stalled.rivals[0].angle,'rival displacement depends only on simulation time');
close(normal.seconds,.25,'normal race clock');close(stalled.seconds,1,'stalled race clock');
const recovering=makeRace();recovering.recovery=3;
assert(!recovering.ready());recovering.update(.25,farPlayer,2.99);assert(!recovering.ready());recovering.update(.01,farPlayer,.02);assert(recovering.ready());
console.log('PASS: option sanitation, record ordering, tour references, bounded substeps, auto-run behavior, 15fps clock/HUD, suspended-rAF resume, split race clocks and recovery hold.');
