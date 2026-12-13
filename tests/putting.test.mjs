// Run after tests/world.test.cjs, which compiles the real Game and its modules.
import assert from 'node:assert/strict';
import * as T from 'three';
import { Putting, PuttingClock, GREEN, PUTTS, puttVelocity, cupCapture, puttRating } from '../.qa/putting.mjs';
import { Game } from '../.qa/game.mjs';
import { PuttingView } from '../.qa/putting-view.mjs';

const close = (a,b,message) => assert(Math.abs(a-b)<1e-7,message+`: ${a} vs ${b}`);
const simulate = fps => {
  const p=new Putting();p.enter();p.aim(.6);p.setPower(.54);p.shoot();
  for(let n=0;n<fps*7;n++)p.advance(1/fps);
  return p;
};
const base=simulate(60);
for(const fps of [15,30,120,144]){
  const p=simulate(fps);close(p.position.x,base.position.x,`${fps} FPS x`);close(p.position.z,base.position.z,`${fps} FPS z`);
  assert.equal(p.phase,'ready');assert.deepEqual(p.velocity,{x:0,z:0});assert.equal(p.strokes,1);
}
const clock=new PuttingClock();let steps=0;clock.advance(30,()=>steps++);assert.equal(steps,30,'long frame capped at 250ms');
clock.advance(NaN,()=>steps++);assert.equal(steps,30);clock.reset();assert.equal(clock.accumulator,0);
assert.equal(puttVelocity({x:0,z:0},1),null);assert.equal(puttVelocity({x:1,z:0},NaN),null);
assert.deepEqual(puttVelocity({x:100,z:0},5),{x:4.5,z:0});
assert(cupCapture({x:-.2,z:0},{x:.2,z:0},.7),'slow swept crossing captured');
assert(!cupCapture({x:-.2,z:0},{x:.2,z:0},2),'fast pass escapes cup');
assert(!cupCapture({x:-.2,z:.2},{x:.2,z:.2},.7),'off-axis miss');
assert.equal(puttRating(1,2),'Hole in one!');assert.equal(puttRating(2,2),'Par!');
for(const [index,start] of PUTTS.entries()){
 const p=new Putting();p.enter(index);
 // Constant friction gives v=sqrt(2ad); add a little travel so the swept cup catches it.
 const speed=Math.sqrt(2*1.15*(Math.hypot(start.x,start.z)+.04));p.setPower((speed-.25)/4.25);
 assert(p.shoot());assert(!p.shoot(),'cannot fire twice while moving');p.aim(1);p.setPower(1);
 for(let n=0;n<600;n++)p.advance(1/120);
 assert.equal(p.phase,'holed',start.name+' can be completed');assert.equal(p.strokes,1);assert(!p.shoot(),'cannot shoot holed ball');
 p.reset();assert.equal(p.phase,'ready');assert.equal(p.strokes,0);assert.equal(p.start,index);
 p.shoot();p.advance(.1);p.togglePause();const at={...p.position};p.advance(10);assert.deepEqual(p.position,at);assert(!p.shoot());p.togglePause();p.advance(.1);assert.notDeepEqual(p.position,at);
 p.suspend(true);const hidden={...p.position};p.advance(10);assert.deepEqual(p.position,hidden);p.suspend(false);p.advance(1/120);assert(Math.hypot(p.position.x-hidden.x,p.position.z-hidden.z)<.05,'no resumed catch-up');
 p.exit();p.advance(1);assert(!p.shoot());p.enter(index);assert.equal(p.strokes,0);assert.deepEqual(p.position,{x:start.x,z:start.z});
}
const fringe=new Putting();fringe.enter(2);fringe.aim(Math.PI/2);fringe.setPower(1);fringe.shoot();for(let n=0;n<300;n++)fringe.advance(1/60);
assert.equal(fringe.phase,'ready');assert(fringe.message.includes('fringe'));assert(Math.hypot(fringe.position.x/GREEN.rx,fringe.position.z/GREEN.rz)<1);
const view=new PuttingView();
for(const [width,height] of [[1024,768],[1440,900],[390,844],[844,390],[640,360]]){
 const camera=new T.PerspectiveCamera(60,width/height,.1,420);view.camera(camera,width,height);camera.updateMatrixWorld();
 for(const point of [...PUTTS,{x:0,z:0}]){
  const projected=new T.Vector3(GREEN.x+point.x,GREEN.y,GREEN.z+point.z).project(camera);
  const x=(projected.x+1)*width/2,y=(1-projected.y)*height/2;
  assert(x>0&&x<width&&y>70&&y<height,`${width}x${height}: ball/cup visible`);
  if(width<=700&&height>550)assert(y<height-330,'portrait ball clears bottom controls');
  else assert(x>(height<=550?327:382),'ball clears side controls');
 }
}

globalThis.DOMRect??=class{};
const ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
globalThis.document=Object.assign(new EventTarget(),{hidden:false,createElement:()=>({getContext:()=>ctx})});
globalThis.window=Object.assign(new EventTarget(),{devicePixelRatio:1,location:{pathname:'/'},matchMedia:()=>({matches:false})});
globalThis.ResizeObserver=class{constructor(fn){this.fn=fn;}observe(){this.fn();}disconnect(){}};
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
T.TextureLoader.prototype.load=()=>new T.Texture();
globalThis.__testRenderer=()=>({domElement:Object.assign(new EventTarget(),{setAttribute(){},focus(){},remove(){},setPointerCapture(){},getBoundingClientRect(){return {left:0,top:0,width:1280,height:800};}}),shadowMap:{},setPixelRatio(){},setSize(){},dispose(){},render(scene,camera){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);}});
let state;const game=new Game({appendChild(){},clientWidth:1280,clientHeight:800},s=>state=s,()=>{},()=>{});
let now=1000;const frame=(ms=1000/60)=>game.loop(now+=ms);
const pointer=(type,values)=>{const e=new Event(type);Object.assign(e,values);game.renderer.domElement.dispatchEvent(e);};
try{
 assert(!game.startPutting(),'cannot start away from green');game.visitPuttingGreen();frame();assert.equal(game.nearby.id,'putting-green');
 game.firstPerson=true;game.yaw=.7;game.pitch=.1;game.zoom=1.2;
 const before={position:game.player.position.clone(),yaw:game.yaw,pitch:game.pitch,zoom:game.zoom,fov:game.camera.fov};
 game.interact();assert(game.putting.active,'nearby E interaction enters');assert(state.putting);assert.equal(game.nearby,null);
 game.moveStick(1,1);game.jump();game.key('KeyW',true);frame();game.key('KeyW',false);assert(game.player.position.equals(before.position),'putting freezes walking and jumping');
 frame();assert(!game.player.visible);assert(game.puttingView.group.visible);assert(game.puttingView.ball.visible);
 game.puttAction('shoot');assert.equal(game.putting.strokes,1);game.puttAction('shoot');assert.equal(game.putting.strokes,1);
 game.pause(true);const paused={...game.putting.position};for(let i=0;i<20;i++)frame(100);assert.deepEqual(game.putting.position,paused);game.pause(false);
 frame();assert.notDeepEqual(game.putting.position,paused);document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));const hidden={...game.putting.position};frame(10000);assert.deepEqual(game.putting.position,hidden);document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));frame();assert.deepEqual(game.putting.position,hidden,'first resumed frame has no elapsed time');
 window.dispatchEvent(new Event('blur'));assert(game.putting.suspended);window.dispatchEvent(new Event('focus'));assert(!game.putting.suspended);
 game.puttAction('reset',2);frame();assert.equal(game.putting.strokes,0);assert.equal(game.putting.start,2);
 const target={pointerId:7,button:0,clientX:500,clientY:300,pointerType:'touch'};pointer('pointerdown',target);pointer('pointermove',{...target,clientX:650});pointer('pointercancel',target);pointer('pointerup',target);assert.equal(game.putting.strokes,0,'cancelled touch never launches');
 pointer('pointerdown',{...target,pointerId:8});pointer('pointerup',{...target,pointerId:8});assert.equal(game.putting.strokes,0,'tap only aims');
 pointer('pointerdown',{...target,pointerId:9});game.pause(true);game.pause(false);pointer('pointerdown',{...target,pointerId:10,clientX:950});const newAim=game.putting.angle;pointer('pointermove',{...target,pointerId:10,clientX:300});assert.notEqual(game.putting.angle,newAim,'pause clears stale touch capture');pointer('pointercancel',{...target,pointerId:10});
 pointer('pointerdown',{...target,pointerId:11});game.puttAction('pause');game.puttAction('pause');pointer('pointerdown',{...target,pointerId:12,clientX:950});const resumedAim=game.putting.angle;pointer('pointermove',{...target,pointerId:12,clientX:300});assert.notEqual(game.putting.angle,resumedAim,'putting Pause clears stale touch capture');pointer('pointercancel',{...target,pointerId:12});
 game.puttAction('exit');assert(!state.putting);assert(!game.puttingView.group.visible);assert(game.player.position.equals(before.position));assert.equal(game.firstPerson,true);close(game.yaw,before.yaw,'restore yaw');close(game.pitch,before.pitch,'restore pitch');close(game.zoom,before.zoom,'restore zoom');close(game.camera.fov,before.fov,'restore FOV');
 assert(game.startPutting());assert.equal(game.putting.strokes,0);game.travel('rose');assert(!game.putting.active,'travel exits putting');assert.equal(game.zone,'grounds');
 game.visitPuttingGreen();game.startPutting();game.startArcade('flight');assert(!game.putting.active);assert.equal(game.arcade.mode,'flight','flight still starts');game.startArcade('off');
 game.visitPuttingGreen();game.startPutting();game.setPhotoMode(true);assert(!game.putting.active,'photo releases putting camera');game.setPhotoMode(false);
 game.key('KeyW',true);for(let i=0;i<8;i++)frame();game.key('KeyW',false);assert(game.player.position.distanceTo(before.position)>.02,'walking works after exit');
}finally{game.dispose();}
console.log('PASS: putting at 15/30/60/120/144 FPS, three holeable starts, slow/fast cup crossings, fringe, shot guards, reset/replay, pause/visibility/blur, touch cancellation, nearby entry, camera/walking restoration, travel and flight compatibility. Renderer stubbed; separate browser QA required.');
