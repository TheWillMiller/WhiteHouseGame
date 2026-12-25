globalThis.DOMRect ??= class DOMRect {};
// Run after world.test.cjs has transpiled the game modules into .qa.
import assert from 'node:assert/strict';
import * as T from 'three';
import {CameraObstacles,RenderBudget} from '../.qa/render-budget.mjs';
import {FollowCamera} from '../.qa/follow-camera.mjs';
const obstacles=new CameraObstacles([{x:0,z:0,w:20,d:.22},{x:100,z:100,w:20,d:20}],false);
assert.equal(obstacles.nearby(0,3).length,1,'distant obstacles are excluded');
const camera=new FollowCamera();const target=new T.Vector3(0,2.15,3),desired=new T.Vector3(0,4,-4);
const result=camera.solve(target,desired,obstacles.nearby(0,3),.016);
assert(result.position.z>.11,'camera retracts in front of the wall');
const budget=new RenderBudget(1.5);
for(let i=0;i<600;i++)budget.sample(1/25);
assert(budget.ratio<1.5&&budget.ratio>=.65,'sustained slow frames lower resolution');
const low=budget.ratio;for(let i=0;i<3000;i++)budget.sample(1/60);
assert(budget.ratio>low&&budget.ratio<=1.5,'sustained fast frames recover quality');
const stable=new RenderBudget(1);stable.sample(2);for(let i=0;i<150;i++)stable.sample(1/60);
assert.equal(stable.ratio,1,'isolated load stall does not lower resolution');
obstacles.dispose();console.log('PASS: nearby-only camera proxies, wall clearance, adaptive resolution and loading-stall hysteresis.');

// Compare the broad phase to a full scan at cell edges, corners, negative
// coordinates and interior seats. Preserve ordering for equal-distance hits.
const boxes=Array.from({length:360},(_,i)=>({
 x:(i*29)%237-118,z:(i*53)%421-140,w:i%3===0?.3:1+i%37,d:i%3===0?.2:1+i%43,
 seatId:i%6===0?'occupied':undefined,
}));
const extra=[{x:0,z:0,w:61,d:.3},{x:16,z:0,w:12,d:12},{x:-10,z:-12,w:10,d:12}];
const all=[...boxes,...extra], index=new CameraObstacles(boxes,true,extra);
const sample=[-144,-48,-32,-16.00001,-16,-15.99999,-1,0,1,15.99999,16,16.00001,32,48,128,256];
for(const x of sample)for(const z of sample)for(const oval of [false,true])for(const ignore of [undefined,'occupied']){
 const expected=[];
 all.forEach((b,i)=>{
  if(ignore&&b.seatId===ignore)return;
  if(oval&&(b.w>.4||b.d>.4))return;
  if(Math.abs(x-b.x)<b.w/2+10&&Math.abs(z-b.z)<b.d/2+10)expected.push(index.meshes[i]);
 });
 const actual=index.nearby(x,z,oval,ignore);
 assert.equal(actual.length,expected.length);
 actual.forEach((mesh,i)=>assert.equal(mesh,expected[i]));
}
assert.equal(index.nearby(NaN,0).length,0);
index.dispose();
const stalled=new RenderBudget(1.4);
for(let i=0;i<74;i++)stalled.sample(.04);
stalled.sample(NaN);
stalled.sample(.04);
assert(stalled.ratio<1.4,'non-finite clock readings do not discard valid performance samples');
console.log('PASS: 1,024 camera obstacle comparisons against full search and invalid frame recovery.');
