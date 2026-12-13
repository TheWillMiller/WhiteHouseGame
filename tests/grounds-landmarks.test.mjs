import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
const ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
globalThis.window={location:{pathname:'/trumpgame/'}};
const {buildGroundsLandmarks}=await import('../.qa/grounds-landmarks.mjs');
const {HELIPAD,SOUTH_FLAG,PRESS_TENTS,PRESS_TENT_YAW}=await import('../.qa/grounds-layout.mjs');
const g=new T.Group(),solids=[],landmarks=buildGroundsLandmarks(g,solids);
const pad=g.getObjectByName('South Lawn granite helipad'),pole=g.getObjectByName('South Lawn 88-foot flagpole');
assert(pad&&pole);assert.equal(HELIPAD.radius*2,30.48);assert.equal(SOUTH_FLAG.height,26.8224);
const flag=pole.children.find(o=>o.userData.dynamic),positions=flag.geometry.attributes.position,before=Float32Array.from(positions.array);
landmarks.update(.1,new T.Vector3(0,0,25));
assert(positions.array.some((v,i)=>Math.abs(v-before[i])>.01),'flag actually deforms');
for(let i=0;i<positions.count;i++)if(Math.abs(before[i*3]+3.81)<.001)assert(Math.abs(positions.getZ(i))<.001,'hoist remains on the pole');
g.traverse(o=>{if(o.isMesh){assert(o.geometry.attributes.uv,'static batching has consistent attributes');for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v));}});
const inlay=pad.getObjectByName('Stone eagle and stars');
assert(Math.abs(inlay.position.y)<.002,'inlay flush with player and wheel contacts');
assert.equal(inlay.material.bumpMap.minFilter,T.LinearMipmapLinearFilter);
for(let frame=0;frame<120;frame++){
 landmarks.update(.1,new T.Vector3(0,0,55));
 for(let row=0;row<=16;row++){
  const i=row*29;
  assert(Math.abs(positions.getX(i)+3.81)<.001&&positions.getZ(i)===0);
  assert(positions.getY(i+28)<positions.getY(i)-3,'cloth falls in a light breeze');
 }
}
assert(SOUTH_FLAG.x>8&&SOUTH_FLAG.x<15&&SOUTH_FLAG.z>9,'pole is right of the central path and clear of the drive');
const blocked=(x,z)=>solids.some(o=>Math.abs(x-o.x)<o.w/2+.3&&Math.abs(z-o.z)<o.d/2+.3);
assert(blocked(SOUTH_FLAG.x,SOUTH_FLAG.z),'pole blocks walking');
for(const [i,[x,z]]of PRESS_TENTS.entries()){
 const tent=g.getObjectByName('Press live-shot canopy '+(i+1));assert.equal(tent.rotation.y,PRESS_TENT_YAW);
 assert(!blocked(x+2.2,z),'east-facing tent front is open');assert(!blocked(x+.9,z),'rotated tent interior has a walking aisle');
 assert(blocked(x+.3,z+.9),'rotated camera tripod has collision');assert(blocked(x-2.1,z),'rear curtain collision follows rotation');
 assert.equal(x,PRESS_TENTS[0][0],'tents form a north-south row');assert(x<-110&&x>-122,'press row sits inside the west fence');
}
assert(HELIPAD.z-HELIPAD.radius>30,'landing circle sits well beyond the South Drive');
assert(SOUTH_FLAG.z<HELIPAD.z-HELIPAD.radius,'flag stands beside the approach, before the pad');
assert(Math.hypot(SOUTH_FLAG.x-HELIPAD.x,SOUTH_FLAG.z-HELIPAD.z)>HELIPAD.radius+10,'pole has clearance from landing circle');
assert(!blocked(HELIPAD.x,HELIPAD.z),'pad is walkable');
const svg=readFileSync('public/textures/helipad-seal-v1.svg','utf8');assert(svg.includes('width="1024" height="1024"'));assert(!svg.includes('<script'));assert(!svg.includes('<text'),'legend uses portable vector outlines');
console.log('PASS: helipad and pole dimensions, waving flag with anchored hoist, finite batchable geometry, accessible tents and equipment collisions, bounded local seal texture.');
