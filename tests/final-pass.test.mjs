import assert from 'node:assert/strict';
import * as T from 'three';
import {Game} from '../.qa/game.mjs';
import {RenderBudget} from '../.qa/render-budget.mjs';
import {DEFAULT_OPTIONS,cleanRecords,cleanJournal} from '../.qa/experience.mjs';
import {SKY_GATES,SKY_PATH} from '../.qa/arcade.mjs';
import {POOL} from '../.qa/garden-water.mjs';
globalThis.DOMRect??=class{};
const ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>({getContext:()=>ctx})});
globalThis.window=Object.assign(new EventTarget(),{devicePixelRatio:1,location:{pathname:'/'},matchMedia:()=>({matches:false})});
globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn();}disconnect(){}};
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.__testRenderer=()=>({domElement:Object.assign(new EventTarget(),{setAttribute(){},focus(){},remove(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:1280,height:800};},toBlob(fn){fn(null);}}),shadowMap:{},setPixelRatio(){},setSize(){},dispose(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);}});
assert.deepEqual(cleanRecords(null),{});assert.deepEqual(cleanRecords([]),{});
assert.deepEqual(cleanRecords({'flight-classic':{score:200,seconds:30,cleared:2},'race-expert':{score:0,seconds:'bad',rank:1},'blaster-classic':{score:Infinity,seconds:30}}),{'flight-classic':{score:200,seconds:30,cleared:2}});
assert.deepEqual(cleanJournal({visited:['rose','rose',null,'bad'],met:[1,'rubio']},['rose'],['rubio']),{visited:['rose'],met:['rubio']});
const budget=new RenderBudget(.5);for(let i=0;i<120;i++)budget.sample(.1);assert.equal(budget.ratio,.5,'low-DPR ceiling respected');
const game=new Game({appendChild(){},clientWidth:1280,clientHeight:800},()=>{},()=>{},()=>{});
let now=1000;game.loop(now);const frames=(n=1,fps=60)=>{for(let i=0;i<n;i++)game.loop(now+=1000/fps);};
try{
 game.budget.ratio=.7;const learned=game.budget;game.setOptions({...DEFAULT_OPTIONS,sensitivity:1.4});assert.equal(game.budget,learned);assert.equal(game.budget.ratio,.7,'look preferences preserve adaptive budget');
 game.change('grounds',0,80);const position=game.player.position.clone();game.setPhotoMode(true);game.key('KeyW',true);game.moveStick(1,0);game.jump();frames(10);assert(game.player.position.equals(position),'photo freezes gameplay');assert(game.world.rings.every(r=>!r.visible));game.setPhotoMode(false);assert(game.world.rings.some(r=>r.visible),'photo restores markers');
 await assert.rejects(game.savePhoto(),/could not create/);assert(game.world.rings.some(r=>r.visible),'failed capture restores markers');
 game.renderer.domElement.toBlob=()=>{throw Error('encoding failed');};await assert.rejects(game.savePhoto(),/encoding failed/);assert(game.world.rings.some(r=>r.visible));
 game.startArcade('blaster');game.toggleRangePractice();game.arcade.fire(new T.Vector3(),new T.Vector3(0,1,0));assert(game.arcade.practice&&game.arcade.started);game.toggleRangePractice();assert(!game.arcade.practice&&!game.arcade.started&&game.arcade.seconds===60,'practice can become timed after firing');
 const aim=(sensitivity,invertY)=>{game.arcade.aim.set(0,0);game.options={...DEFAULT_OPTIONS,sensitivity,invertY};game.controller.poll=()=>({lookX:.5,lookY:.5,held:[],pressed:[],x:0,y:0,gas:0,reverse:0,navigate:0,adjust:0});game.pollController(.1);return game.arcade.aim.clone();};
 const a=aim(1,false),b=aim(2,true);assert(Math.abs(b.x-a.x*2)<1e-9&&Math.abs(b.y+a.y*2)<1e-9,'pad aim applies sensitivity and inversion');game.controller.poll=()=>({lookX:0,lookY:0,held:[],pressed:[],x:0,y:0,gas:0,reverse:0,navigate:0,adjust:0});
 game.startArcade('flight');game.arcade.guided=false;game.arcade.ringIndex=6;game.arcade.started=true;game.arcade.countdown=0;game.toggleFlightGuide();assert(game.arcade.progress>SKY_GATES[5]&&game.arcade.progress<SKY_GATES[6]);assert(game.player.position.distanceTo(SKY_PATH.getPointAt(game.arcade.progress))<1e-8);
 game.startArcade('off');game.change('grounds',0,80);let solves=0;const solve=game.followCamera.solve.bind(game.followCamera);game.followCamera.solve=(...args)=>{solves++;return solve(...args);};frames(1,15);assert.equal(solves,1,'camera collision solves once per displayed frame');
 assert(game.blocked(POOL.x-POOL.w/2-1.8,POOL.z),'pool lounger is solid');
 game.change('west',0,19);game.world.cameraObstacles??=new (await import('../.qa/render-budget.mjs')).CameraObstacles(game.world.solids,false,game.world.cameraOnly);const nearby=game.world.cameraObstacles.nearby(0,19);assert(nearby.some(m=>m.scale.x>1&&m.scale.z>1&&m.position.y<2),'Oval furniture camera blockers retained');
 // Two pending race launches must share loading and ignore failure after switching modes.
 game.startArcade('off');game.cart={object:new T.Group(),motor:{reset(){},maxForwardSpeed:8},contains:()=>false,driving:false,dispose(){}};
 let reject;const pending=new Promise((_,r)=>reject=r);game.staffModels.create=()=>pending;game.startArcade('race');game.startArcade('race');game.startArcade('flight');reject(Error('offline'));await new Promise(r=>setTimeout(r,0));assert.equal(game.arcade.mode,'flight','stale race failure cannot cancel flight');assert(!game.raceLoading);game.cart=null;
}finally{game.cart=null;game.dispose();}
console.log('PASS: saved data sanitation, low-DPR/adaptive graphics, frozen photo/failed export cleanup, practice exit, controller aim preferences, flight resume, one camera solve per frame, lounger collisions and stale race rejection.');
