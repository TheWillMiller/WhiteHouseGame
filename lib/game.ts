import {Putting, GREEN, type PuttingState} from './putting';
import {PuttingView} from './putting-view';
import {clearDecor,roomShadows,tapestry} from './decor';
import {buildSituationRoom,insideSituation,type SituationDisplays} from './situation-room';
import type {SituationState} from './situation-game';
import {furniturePiece,SEATED_HIP,SOFA_HIP} from './furniture-scale';
import {FurnitureModels,modelAssembly} from './furniture-models';
import {estateBench,pottedPalm,ceilingFixture} from './furniture-finishes';
import {roseBed,roseTerrace,clearPlanting} from './garden-planting';
import {GardenWater,lawnWithPoolOpening,loadLawnTextures,POOL} from './garden-water';
import {MarineOne} from './marine-one';
import {assembleWalls,type WallPlan} from './interior-walls';
import {isStateRoom,blueRoomShell,furnishStateRoom,stateRoomVoid} from './state-rooms';
import {ControllerInput,emptyControllerFrame,type ControllerCommand,type ControllerStatus} from './controller';
import {buildGroundsLandmarks,type GroundsLandmarks} from './grounds-landmarks';
import {CartRace,RACERS,racePoint,raceHeading,raceDeviation,type RaceState} from './cart-race';
import {teleportLanding,teleportRayTarget} from './teleport';
import {Arcade,SKY_PATH,type ArcadeMode,type ArcadeState} from './arcade';
import {LocomotionMotor} from './locomotion';
import {GolfCart,loadGolfCart} from './golf-cart';
import {exteriorVestibules,openDoor,hallDetails,textPanel,corridorRoomSigns,exteriorGallery,EXTERIOR_GALLERY_OFFSET,clearInteriorDetails} from './interior-details';
import {buildWorksite,type Worksite} from './worksite';
import {renderEstateMap} from './estate-map';
import {GARDENS,GARDEN_EXIT,GARDEN_ENTRANCE,WEST_PORTICO,ESTATE_BENCHES,SOUTH_FOUNTAIN,HELIPAD,NORTH_FOUNTAIN,insideEstate} from './grounds-layout';
import {floorFinish,circulationFloor,ceiling,clearRoomFinishes} from './room-finishes';
import {insideWest,WEST_FOOTPRINT} from './west-layout';
import * as T from 'three';
import {referenceDetails} from './reference-details';
import {DEFAULT_OPTIONS,cleanOptions,frameSteps,type GameOptions} from './experience';
import { residenceExterior } from './architecture';
import { loadResidenceModel, loadWestWingModel, disposeResidence } from './residence-model';
import { buildOvalOffice, OVAL_SEATS, portrait } from './oval-office';
import { FollowCamera, ThirdPersonOrbit } from './follow-camera';
import {HUMAN_SCALE,residenceHeight,residenceStepBlocked,residenceStepCamera} from './residence-terrain';
import {CameraObstacles,RenderBudget} from './render-budget';
import {estatePlanting,gardenTree,gardenFinishes,gardenApproaches,roseDining,estateDrives,pathClearance} from './landscape';
import {StaffModels,type StaffActor} from './npc-model';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {estateSky,sunlight,contact,clearLight} from './estate-light';
import { loadPlayerModel, playerModelUrl, type PlayerModel, type Emote, type Locomotion } from './player-model';
import { destinations, npcs, floors, type Place, type NPC, type Destination } from './world-data';
import { material as mat, clearVisualResources, detailedFlag, deskDetails, desktopObjects, carpetDetail, roomDetails, groundsDetails, lamp } from './visuals';

type Obstacle={x:number;z:number;w:number;d:number;height?:number;seatId?:string};
type Hotspot={id:string;label:string;kind:'npc'|'door'|'seat'|'lectern'|'equipment'|'vehicle'|'command';pose?:[number,number,number];hipHeight?:number;x:number;y?:number;z:number;target?:string;zone?:Place;spawn?:[number,number]};
export type GameState={putting?:PuttingState;controller?:ControllerStatus;race?:RaceState;raceLoading?:boolean;teleportArmed?:boolean;notice?:string;arcade?:ArcadeState;driving?:boolean;speed?:number;estateMap?:string;activity?:string;firstPerson?:boolean;location:string;zone:Place;x:number;z:number;heading:number;nearby:Hotspot|null;visited:string[];met:string[]};
type World={situationDisplays?:SituationDisplays;wallPlans?:WallPlan[];water?:GardenWater;marine?:MarineOne;landmarks?:GroundsLandmarks;worksite?:Worksite;cameraOnly?:({x:number;z:number;w:number;d:number;height:number;y:number})[];cameraObstacles?:CameraObstacles;group:T.Group;solids:Obstacle[];spots:Hotspot[];actors:{group:T.Group;data:NPC;staff?:StaffActor;loading?:Promise<void>}[];rings:T.Mesh[]};
const C={white:0xf5f0df,trim:0xe0dccb,window:0x355466,grass:0x718e43,path:0xcac8b0,gold:0xd9b458,wood:0x69412d,navy:0x192840};
function box(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:number){const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function cyl(g:T.Group,x:number,y:number,z:number,r:number,h:number,color:number,segments=12,top=r){const m=new T.Mesh(new T.CylinderGeometry(top,r,h,segments),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function ball(g:T.Group,x:number,y:number,z:number,r:number,color:number,detail=0){const m=new T.Mesh(new T.IcosahedronGeometry(r,detail),mat(color));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;}
function label(g:T.Group,text:string,x:number,y:number,z:number,size=3){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#0c1a30ec';ctx.beginPath();ctx.roundRect(3,3,506,88,15);ctx.fill();ctx.strokeStyle='#e2c482b8';ctx.lineWidth=2;ctx.stroke();ctx.font='600 34px Arial';ctx.fillStyle='#f6ecd1';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,47,476);const tx=new T.CanvasTexture(canvas);tx.colorSpace=T.SRGBColorSpace;const s=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:true}));s.position.set(x,y,z);s.scale.set(size,size*96/512,1);g.add(s);return s;}
function mergeStatic(g:T.Group){
 g.updateMatrixWorld(true);const batches=new Map<string,{material:T.Material;geos:T.BufferGeometry[];cameraBlocker:boolean}>(),meshes:T.Mesh[]=[];const inverse=g.matrixWorld.clone().invert();
 g.traverse(child=>{let p:T.Object3D|null=child;while(p&&p!==g){if(p.userData.dynamic||p.userData.modelFurniture)return;p=p.parent;}if(child instanceof T.Mesh)meshes.push(child);});
 for(const child of meshes){const geo=child.geometry.index?child.geometry.toNonIndexed():child.geometry.clone();geo.applyMatrix4(inverse.clone().multiply(child.matrixWorld));const material=child.material as T.Material,cameraBlocker=!!child.userData.cameraBlocker,key=material.uuid+':'+cameraBlocker;const batch=batches.get(key)||{material,geos:[],cameraBlocker};batch.geos.push(geo);batches.set(key,batch);child.parent?.remove(child);child.geometry.dispose();}
 for(const {material,geos,cameraBlocker}of batches.values()){const merged=mergeGeometries(geos,false);geos.forEach(geo=>geo.dispose());if(!merged)throw new Error('Unable to assemble world geometry');const m=new T.Mesh(merged,material);m.castShadow=true;m.receiveShadow=true;m.userData.cameraBlocker=cameraBlocker;g.add(m);}
}
function solid(w:World,x:number,z:number,width:number,depth:number,height?:number){w.solids.push({x,z,w:width,d:depth,height});}
function tree(w:World,x:number,z:number,seed:number){
 if(!insideEstate(x,z)||Math.hypot(x-NORTH_FOUNTAIN.x,z-NORTH_FOUNTAIN.z)<8||pathClearance(x,z)<1.2||Math.hypot(x-HELIPAD.x,z-HELIPAD.z)<HELIPAD.radius+3||Math.hypot(x-SOUTH_FOUNTAIN.x,z-SOUTH_FOUNTAIN.z)<SOUTH_FOUNTAIN.radius+12||Math.abs(x-POOL.x)<POOL.w/2+5&&Math.abs(z-POOL.z)<POOL.d/2+5||x>54&&x<104&&z>-40&&z<65)return;
 gardenTree(w.group,x,z,seed);solid(w,x,z,.9,.9);(w.group.userData.trees??=[]).push({x,z});
}
const bench=estateBench;
function flag(g:T.Group,x:number,y:number,z:number,scale=1,presidential=false){detailedFlag(g,x,y,z,scale,presidential);}
function ring(w:World,spot:Hotspot){w.spots.push(spot);const m=new T.Mesh(new T.TorusGeometry(.92,.025,6,48),new T.MeshBasicMaterial({color:spot.kind==='npc'?0xffd684:0x89e3f8,depthWrite:false,transparent:true,opacity:.85}));m.rotation.x=Math.PI/2;m.position.set(spot.x,(spot.y??0)+.10,spot.z);m.userData.dynamic=true;w.group.add(m);w.rings.push(m);}

export function grounds():World{const w:World={group:new T.Group(),solids:[],spots:[],actors:[],rings:[]},g=w.group;
 lawnWithPoolOpening(g,0,-.35,14,450,.6,450,0x547249);lawnWithPoolOpening(g,0,-.035,46,250,.06,356,0x547249);
 // One continuous lawn surface avoids mismatched repeating texture tiles.

 // Public-plan arrangement: north is -Z, east is +X. Gameplay dimensions are approximate.
 estateDrives(g);
 const fallback=new T.Group();fallback.name='Residence loading fallback';residenceExterior(fallback);fallback.traverse(o=>{o.userData.dynamic=true;});g.add(fallback);
 // Ground-level footprint of the imported residence, measured from its mesh.
 solid(w,0,-27.2,50,25.7);solid(w,0,-11.3,6.4,7.7);
 // Stair treads and sidewalls come from the imported model height field.
 w.cameraOnly=residenceStepCamera();w.cameraOnly.push({x:-89,z:-23.5,w:9,d:7,height:.8,y:4.5});
 // North steps/landing remain walkable; the residence body stays solid.
 for(const side of [-1,1])ring(w,{id:side<0?'south-stairs-west':'south-stairs-east',label:'South Portico: enter the State Floor',kind:'door',x:side*6,y:3.98,z:-12.6,target:'blue'});
 // Imported West Wing uses the same metre scale and origin as the residence.
 // Ground footprints, not roof overhangs: main block, Oval Office and press connector.
 solid(w,-88,-5.1,29,29.7,10.5);solid(w,-70.7,4.7,11.3,10.9,5.6);solid(w,-49.1,-26.15,48,8.3,5.6);
 // A continuous stone landing meets the column plinths and door threshold.
 const p=WEST_PORTICO;box(g,p.x,p.height/2,p.z,p.w,p.height,p.d,0xcac8b0).name='West Wing portico stone landing';
 for(let x=p.x-p.w/2+1.2;x<p.x+p.w/2;x+=1.2)box(g,x,p.height+.001,p.z,.014,.002,p.d-.12,0xb5b3a4);
 for(let z=p.z-p.d/2+1.2;z<p.z+p.d/2;z+=1.2)box(g,p.x,p.height+.001,z,p.w-.12,.002,.014,0xb5b3a4);
 const entryDoor=openDoor(g,-89,-20.3,Math.PI);entryDoor.position.y=p.height;entryDoor.scale.set(.8,.86,1);const galleryDoor=openDoor(g,-57,-22.1);galleryDoor.position.y=.18;galleryDoor.scale.set(.88,.8,.8);exteriorVestibules(g);referenceDetails(w,'grounds');const gallery=new T.Group();exteriorGallery(gallery);gallery.position.set(...EXTERIOR_GALLERY_OFFSET);g.add(gallery);
 // Current black-granite surface along the south-facing West Colonnade.
 box(g,-47.05,.179,-20.7,34.4,.016,2.05,0x333938);
 // Full source colonnade posts also collide at human and vehicle height.
 for(let x=-60;x<-26;x+=2.72)solid(w,x,-19.75,.32,.32,4.5);
 for(let z=-17;z<10;z+=2.72)solid(w,-62.5,z,.32,.32,4.5);

 flag(g,0,18.53,-23,1.2);
 // Gardens and trees.
 for(const garden of GARDENS){const {x,z,w:width,d:depth,lawnW,lawnD}=garden;
   box(g,x,.03,z,width,.08,depth,0xc8c8b6);if(garden.id!=='rose')box(g,x,.09,z,lawnW,.1,lawnD,0x698644);
   if(garden.id==='rose'){
     // The 2025 renovation replaced the central lawn with a paved terrace.
     roseTerrace(g,x,z,lawnW,lawnD);roseDining(g,w.solids);
     for(const side of [-1,1]){
       roseBed(g,x+side*(lawnW/2+.55),z,.9,lawnD);
       roseBed(g,x,z+side*(lawnD/2+.55),lawnW+.2,.9);

     }
   }else{
     roseBed(g,x,z-7,23,1.4);roseBed(g,x,z+7,23,1.4);roseBed(g,x-11,z,1.5,11);roseBed(g,x+11,z,1.5,11);
     box(g,x,.15,z,3,.08,14,C.path);
   }
 }
 gardenApproaches(g);
 for(let i=0;i<28;i++){const z=-80+i*7.2;tree(w,z>-66&&z<-37?-122.5:-122+(i%3)*2,z,i);tree(w,119-(i%3)*2,z,i+30);}for(let i=0;i<16;i++){const x=-77+i*10;tree(w,x+(i%3-1)*2.6,-118+(i%4)*3.8,i+70);}for(const [x,z,s]of [[-21,-6,122],[17,-6,126],[36.5,25,207],[-24,-9,208],[-39,-39,209],[-51,-36,210],[-70,-50,211],[-76,18,128],[-97,57,135],[-69,42,132],[-60,58,133],[39,91,136],[-62,78,34],[65,80,37],[-38,97,23],[38,95,18],[-54,43,16],[103,87,17],[-43,-63,2],[46,-67,5]])tree(w,x,z,s);
 // The former placeholder South Lawn fountain occupied the landing area.
 w.water=new GardenWater(g,w.solids);w.marine=new MarineOne(g);
 // Pool, putting green, benches and garden path details.
 const putting=cyl(g,-43,.07,44,6,.08,0x628349,48);putting.scale.z=.70;cyl(g,GREEN.x,.12,GREEN.z,GREEN.cupRadius,.03,0x263924);cyl(g,-43,.92,44,.015,1.8,0xe5e1d3,6);box(g,-42.84,1.66,44,.32,.22,.012,0xf2d05b);
 ring(w,{id:'putting-green',label:'Play putting practice',kind:'equipment',x:GREEN.x+4.6,z:GREEN.z+1.5});w.rings[w.rings.length-1].name='putting-entry-ring';
 for(const p of ESTATE_BENCHES){bench(g,p.x,p.z,p.yaw);solid(w,p.x,p.z,.85,2.2,1.3);}g.userData.benches=ESTATE_BENCHES;
 // Woodland shoulders follow the public aerial; the central lawn remains open.
 for(const [x,z,seed]of [[-101,17,181],[-106,31,182],[-103,55,183],[-80,56,184],[-77,68,185],[-87,80,186],[-46,91,187],[-37,96,188],[-24,90,189],[31,91,190],[40,83,191],[41,111,192],[-43,119,193],[-86,122,194],[91,130,195],[-84,145,196],[77,151,197]])tree(w,x,z,seed);
 // The southern estate boundary curves around the lower lawn, not a rectangle.
 const boundary=[new T.Vector3(-125,0,-132),new T.Vector3(125,0,-132),new T.Vector3(125,0,107),...Array.from({length:65},(_,i)=>{const a=i*Math.PI/64;return new T.Vector3(Math.cos(a)*125,0,107+Math.sin(a)*117);}),new T.Vector3(-125,0,-132)];
 for(let j=1;j<boundary.length;j++){
  const a=boundary[j-1],b=boundary[j],length=a.distanceTo(b);if(length<.001)continue;const count=Math.ceil(length/1.75);
  for(let i=0;i<count;i++){const u=a.clone().lerp(b,i/count),v=a.clone().lerp(b,(i+1)/count),mid=u.clone().lerp(v,.5);
   // Leave the paved entrance mouths open instead of running rails across them.
   if(pathClearance(mid.x,mid.z)<.8)continue;
   box(g,u.x,1.05,u.z,.055,2.1,.055,0x2e4140);
   for(const y of [.68,1.65]){const rail=box(g,mid.x,y,mid.z,.055,.065,u.distanceTo(v),0x2e4140);rail.rotation.y=Math.atan2(v.x-u.x,v.z-u.z);}
  }
 }
 for(const [x,z,seed]of [[-96,150,201],[-91,174,202],[-68,196,203],[-36,202,204],[35,197,205],[66,184,206],[87,163,207],[89,126,208],[-58,123,209],[53,122,210],[-51,-105,211],[47,-113,212],[-84,-112,213],[89,-111,214]])tree(w,x,z,seed);
 // NCPC March 2026 illustrative plan: long north-south hall and east connector.
 // Outer works 42 x 94 m; the 36 x 57 m central event area is about 22,000 sq ft.
 // This is an illustrative construction stage, not a claim of live site progress.
 box(g,78,.015,11,46,.06,98,0xb5a48d);box(g,78,.12,11,42,.22,94,0xc8c7bf);
 const steel=0x747e80;for(const x of [57,67.5,78,88.5,99])for(const z of [-36,-20,-4,12,28,44,58]){
   // Centre columns stop at the event-floor level; the hall above is column-free.
   const height=x===57||x===99||z<=-4?18:4.6;
   box(g,x,height/2+.2,z,.24,height,.48,steel);for(const side of [-1,1])box(g,x+side*.15,height/2+.2,z,.09,height,.65,steel);solid(w,x,z,.55,.7,height);
   box(g,x,.37,z,1,.45,1,0xadaea6);
 }
 for(const z of [-36,-20,-4,12,28,44,58]){box(g,78,4.65,z,42,.55,.3,steel);box(g,78,18.3,z,42,.65,.35,steel);}
 for(const x of [57,67.5,78,88.5,99])box(g,x,4.65,11,.3,.55,94,steel);
 for(const x of [57,99])box(g,x,18.3,11,.35,.65,94,steel);
 // Partial upper deck and facade panels make the construction sequence readable.
 box(g,78,4.7,-20,41.5,.18,31,0xc4c5bf);w.cameraOnly!.push({x:78,z:-20,w:41.5,d:31,height:.18,y:4.61});
 for(const z of [-28,-12,4,20]){box(g,99.1,2.5,z,.28,4.4,12,0xe3e0d2);solid(w,99.1,z,.3,12,4.7);}
 // Enclosed ceremonial connection starts at the residence State Floor.
 box(g,41,4.7,-27.2,32,.3,14.5,0xc4c5bf);
 for(const x of [26,34,42,50,56])for(const z of [-34.2,-20.2]){box(g,x,6,z,.35,12,.35,steel);solid(w,x,z,.45,.45,12);}
 for(const z of [-34.2,-20.2])box(g,41,12.1,z,32,.4,.4,steel);
 w.worksite=buildWorksite(g,w.solids);w.cameraOnly!.push({x:41,z:-27.3,w:32,d:14.6,y:11.91,height:.33});solid(w,106,-8,2,2,32);solid(w,106,48,3,5,5);
 for(let i=0;i<5;i++)box(g,105,.35+i*.36,30,7,.3,1.7,0x8b7653);
 for(let i=0;i<7;i++){cyl(g,55+i*8,.55,64,.30,1,0xe28e38,8,.07);box(g,55+i*8,.09,64,.7,.12,.7,0x414844);}
 for(let z=-32;z<58;z+=8)box(g,78,.24,z,41,.015,.026,0x8e948d);
 const spoil=ball(g,106,.1,56,2.5,0x867355,1);spoil.scale.y=.4;
 ring(w,{id:'signal-crane',label:'Signal the next steel lift',kind:'equipment',x:109,z:-13});textPanel(g,'CRANE LIFT CONTROL',109,1.3,-14,2,.6);
 label(g,'BALLROOM · UNDER CONSTRUCTION',77,3,65,7);

 for(const side of [-1,1])ring(w,{id:side<0?'north-stairs-west':'north-stairs-east',label:'North Portico: enter the Entrance Hall',kind:'door',x:side*10.5,y:3.22,z:-42,target:'entrance'});
 ring(w,{id:'south-door',label:'Enter the residence',kind:'door',x:0,z:-4.7,target:'diplomatic'});ring(w,{id:'north-door',label:'Enter the Entrance Hall',kind:'door',x:0,z:-55,target:'entrance'});ring(w,{id:'west-door',label:'Enter the West Wing',kind:'door',x:GARDEN_ENTRANCE[0],z:GARDEN_ENTRANCE[1],zone:'west',spawn:[40,-21]});ring(w,{id:'west-front',label:'West Wing north entrance',kind:'door',x:-89,y:residenceHeight(-89,-22.2),z:-22.2,zone:'west',spawn:[-5.5,-18]});
 w.landmarks=buildGroundsLandmarks(g,w.solids);groundsDetails(g);gardenFinishes(g);estatePlanting(g);for(const [x,z]of [[GARDENS[1].x,GARDENS[1].z]])for(const dx of [-9,9])for(const dz of [-5.5,5.5])solid(w,x+dx,z+dz,1.1,1.1,1.7);const sky=estateSky();g.userData.skyClock=sky.material.uniforms.time;g.add(sky);mergeStatic(g);return w;
}

export class Game{
 putting=new Putting();puttingView:PuttingView|null=null;
 private puttingReturn:{position:T.Vector3;rotation:T.Euler;yaw:number;pitch:number;zoom:number;firstPerson:boolean;fov:number;camera:T.Vector3;quaternion:T.Quaternion}|null=null;
 visitPuttingGreen(){this.change('grounds',GREEN.x+4.6,GREEN.z+1.5);this.publish();}
 startPutting(){
  if(this.paused||this.photoMode||this.zone!=='grounds'||this.cart?.driving||(this.arcade&&this.arcade.mode!=='off')||this.putting.active||Math.hypot(this.player.position.x-GREEN.x,this.player.position.z-GREEN.z)>8)return false;
  this.stopActivity();this.playerModel?.emote(null);
  this.puttingReturn={position:this.player.position.clone(),rotation:this.player.rotation.clone(),yaw:this.yaw,pitch:this.pitch,zoom:this.zoom,firstPerson:this.firstPerson,fov:this.camera.fov,camera:this.camera.position.clone(),quaternion:this.camera.quaternion.clone()};
  this.putting.enter();const entryRing=this.world.group.getObjectByName('putting-entry-ring');if(entryRing)entryRing.visible=false;this.teleportArmed=false;this.notice='';this.nearby=null;this.keys.clear();this.clearController();this.stick={x:0,y:0};this.motor.reset();this.velocityY=0;
  if(!this.puttingView){this.puttingView=new PuttingView();this.world.group.add(this.puttingView.group);}
  this.puttingView.update(this.putting);this.puttingView.camera(this.camera,this.mount.clientWidth,this.mount.clientHeight);this.publish();return true;
 }
 exitPutting(){
  if(!this.putting.active)return;this.cancelPointer();this.putting.exit();const entryRing=this.world.group.getObjectByName('putting-entry-ring');if(entryRing)entryRing.visible=true;if(this.puttingView)this.puttingView.group.visible=false;
  const saved=this.puttingReturn;if(saved){this.player.position.copy(saved.position);this.player.rotation.copy(saved.rotation);this.yaw=saved.yaw;this.pitch=saved.pitch;this.zoom=saved.zoom;this.firstPerson=saved.firstPerson;this.camera.fov=saved.fov;this.camera.position.copy(saved.camera);this.camera.quaternion.copy(saved.quaternion);this.camera.updateProjectionMatrix();}
  this.puttingReturn=null;this.player.visible=!this.firstPerson;this.keys.clear();this.clearController();this.stick={x:0,y:0};this.motor.reset();this.velocityY=0;this.followCamera.reset();this.last=0;this.publish();
 }
 puttAction(action:'shoot'|'reset'|'pause'|'exit',start?:number){
  if(!this.putting.active)return;if(action==='exit'){this.exitPutting();return;}if(this.paused||this.photoMode||this.putting.suspended)return;
  if(action==='reset'||action==='pause')this.clearController();
  if(action==='shoot')this.putting.shoot();if(action==='reset'){this.cancelPointer();this.putting.reset(start);this.keys.clear();}if(action==='pause'){this.cancelPointer();this.putting.togglePause();this.keys.clear();}this.publish();
 }
 aimPutt(angle:number){if(!this.paused)this.putting.aim(angle);this.publish();}
 powerPutt(power:number){if(!this.paused)this.putting.setPower(power);this.publish();}
 private aimPuttScreen(x:number,y:number){
  if(!this.putting.canShoot)return;const rect=this.renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();this.camera.updateMatrixWorld();ray.setFromCamera(new T.Vector2((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2),this.camera);
  const point=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-GREEN.y),new T.Vector3());if(point){const dx=point.x-GREEN.x-this.putting.position.x,dz=point.z-GREEN.z-this.putting.position.z;if(Math.hypot(dx,dz)>.05)this.aimPutt(Math.atan2(dx,dz));}
 }
 private puttingKey(code:string,repeat=false){
  if(this.paused)return;const action=code==='Escape'?'exit':code==='KeyR'?'reset':code==='KeyP'?'pause':code==='Space'?'shoot':null;
  if(action){if(!repeat)this.puttAction(action);return;}if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(code))this.keys.add(code);
 }

 private cameraStepTime=0;private feetShade:T.Mesh;private cancelPointer:()=>void=()=>{};
 options:GameOptions={...DEFAULT_OPTIONS};private pausedRender=0;photoMode=false;
 race:CartRace|null=null;raceLoading=false;private raceLoad:Promise<void>|null=null;teleportArmed=false;notice='';private noticeTime=0;
 arcade:Arcade|null=null;private preArcadeCamera=false;private flightBoxes:T.Box3[]=[];private flightNear:T.Box3[]=[];
 cart:GolfCart|null=null;motor=new LocomotionMotor();stick={x:0,y:0};stickRunning=false;
 crew:{staff:StaffActor;arm:T.Object3D|undefined;base:T.Quaternion;time:number}[]=[];crewStarted=false;
 westExterior:T.Group|null=null;residence:T.Group|null=null;estateMap='';activity='';activityTime=0;activePose:Hotspot|null=null;returnPosition=new T.Vector3();
 followCamera=new FollowCamera();orbit=new ThirdPersonOrbit();firstPerson=false;zoom=1;cameraFeetY=0;
 budget=new RenderBudget(Math.min(typeof window!=='undefined'&&window.matchMedia?.('(pointer: coarse)').matches?1:1.5,window.devicePixelRatio||1));
 controller=new ControllerInput();controllerFrame=emptyControllerFrame();controllerKeys=new Set<string>();controllerFocused=true;controllerCommand:((command:ControllerCommand)=>void)|null=null;
 shadowTick=0;staffModels=new StaffModels();furnitureModels=new FurnitureModels();staffEnabled=false;
 renderer:T.WebGLRenderer;scene=new T.Scene();camera=new T.PerspectiveCamera(60,1,.1,420);player=new T.Group();playerModel:PlayerModel|null=null;worlds=new Map<Place,World>();world:World;zone:Place='grounds';keys=new Set<string>();yaw=0;pitch=.068;velocityY=0;paused=false;disposed=false;nearby:Hotspot|null=null;visited=new Set<string>();met=new Set<string>();last=0;frame=0;tick=0;walkTime=0;audio:T.AudioListener|null=null;audioContext:AudioContext|null=null;ambient:AudioBufferSourceNode|null=null;gain:GainNode|null=null;cleanup:(()=>void)[]=[];sun=new T.DirectionalLight(0xfff4e4,2.15);hemi=new T.HemisphereLight(0xd9e9fa,0x77836b,1.85);
 constructor(public mount:HTMLElement,public update:(s:GameState)=>void,public talk:(id:string)=>void,public map:()=>void,public command:()=>void=()=>{}){this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(this.budget.ratio);this.renderer.shadowMap.autoUpdate=false;this.renderer.shadowMap.needsUpdate=true;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFShadowMap;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.02;this.renderer.domElement.tabIndex=0;this.renderer.domElement.setAttribute('aria-label','Game view. WASD or arrows to move; drag to look; E to interact.');mount.appendChild(this.renderer.domElement);this.scene.background=new T.Color(0xa4cee0);this.scene.fog=new T.Fog(0xa4cee0,140,360);this.scene.add(this.hemi);this.sun.position.set(-55,85,45);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:250});this.sun.shadow.bias=-.0007;this.sun.shadow.normalBias=.045;this.scene.add(this.sun);this.scene.add(this.sun.target);this.world=grounds();this.worlds.set('grounds',this.world);if(typeof document.createElementNS==='function')void loadLawnTextures(this.world.group,window.location.pathname).then(()=>{if(!this.disposed){this.worlds.get('grounds')!.group.userData.landmarksReady=true;}}).catch(()=>{});this.addNPCs(this.world,'grounds');this.scene.add(this.world.group);this.player.position.set(0,0,38);this.player.scale.setScalar(HUMAN_SCALE);this.scene.add(this.player);this.feetShade=contact(this.scene,1.15,.86,0,.53);this.camera.position.set(0,5.2,49);this.camera.lookAt(0,2,22);this.scene.add(this.camera);this.applyLight();this.events();this.publish();this.frame=requestAnimationFrame(this.loop);}
 setOptions(options:GameOptions){const old=this.options;this.options=cleanOptions(options);if(old.distance!==this.options.distance)this.zoom=this.options.distance;const mobile=window.matchMedia?.('(pointer: coarse)').matches;const cap=this.options.quality==='performance'?.8:this.options.quality==='balanced'?1:this.options.quality==='high'?1.5:mobile?1:1.5;const maximum=Math.min(window.devicePixelRatio||1,cap);if(old.quality!==this.options.quality||this.budget.maximum!==maximum){this.budget=new RenderBudget(maximum);this.renderer.setPixelRatio(this.budget.ratio);this.renderer.shadowMap.enabled=this.options.quality!=='performance';this.renderer.shadowMap.needsUpdate=true;}if(this.arcade)this.arcade.difficulty=this.options.difficulty;if(this.race)this.race.difficulty=this.options.difficulty;if(old.daylight!==this.options.daylight||old.quality!==this.options.quality)this.applyLight();}
 private applyLight(){
  sunlight(this.scene,this.renderer,this.hemi,this.sun,this.zone==='grounds',this.options.daylight==='golden',this.options.quality==='high',this.options.daylight==='overcast');
  this.placeSun();
 }
 private placeSun(){
  const {x,z}=this.player.position,outside=this.zone==='grounds';
  this.sun.position.set(x-(outside?35:8),outside?(this.options.daylight==='golden'?17:48):26,z+(outside?38:12));
  this.sun.target.position.set(x,0,z);
 }
 toggleRangePractice(){if(this.arcade?.mode!=='blaster'||!this.arcade.practice&&this.arcade.started&&!this.arcade.finished)return;const practice=!this.arcade.practice;this.arcade.setMode('blaster');this.arcade.practice=practice;this.publish();}
 recenter(){this.yaw=-this.player.rotation.y;this.pitch=.18;this.orbit.reset(this.yaw);this.followCamera.reset();}
 private photoAids=new Map<T.Object3D,boolean>();
 private hidePhotoAids(){for(const w of this.worlds.values()){const aids:T.Object3D[]=[...w.rings];w.group.traverse(o=>{if(o instanceof T.Sprite)aids.push(o);});for(const aid of aids){if(!this.photoAids.has(aid))this.photoAids.set(aid,aid.visible);aid.visible=false;}}}
 setPhotoMode(value:boolean){if(value)this.exitPutting();this.photoMode=value;this.keys.clear();this.stick={x:0,y:0};this.motor.reset();this.clearController();if(value)this.hidePhotoAids();else{for(const [aid,visible]of this.photoAids)aid.visible=visible;this.photoAids.clear();}}
 async savePhoto(share=false){this.hidePhotoAids();let url:string|undefined;try{this.renderer.render(this.scene,this.camera);const blob=await new Promise<Blob|null>(resolve=>this.renderer.domElement.toBlob(resolve,'image/png'));if(!blob)throw new Error('Your browser could not create the picture. Try again.');const file=new File([blob],'white-house-'+this.zone+'.png',{type:'image/png'});if(share&&navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'A visit to the White House'});return 'Photo shared';}url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=file.name;document.body.appendChild(link);link.click();link.remove();return 'Photo saved. Check your downloads.';}finally{if(url)setTimeout(()=>URL.revokeObjectURL(url!),10000);if(!this.photoMode){for(const [aid,visible]of this.photoAids)aid.visible=visible;this.photoAids.clear();}}}
 async loadCart(){const cart=await loadGolfCart(window.location.pathname,this.renderer);if(this.disposed){cart.dispose();return;}this.cart=cart;contact(cart.object,3.05,4.85,.072,.51);this.worlds.get('grounds')!.group.add(cart.object);this.worlds.get('grounds')!.spots.push({id:'gold-cart',label:'Drive the gold golf cart',kind:'vehicle',x:5,z:35});this.renderer.shadowMap.needsUpdate=true;}
 async loadPlayer(){const model=await loadPlayerModel(playerModelUrl(window.location.pathname));if(this.disposed){model.dispose();return;}this.playerModel=model;this.player.add(model.object);}
 async loadArchitecture(){const loaded=await Promise.allSettled([loadResidenceModel(window.location.pathname),loadWestWingModel(window.location.pathname)]);if(this.disposed){for(const r of loaded)if(r.status==='fulfilled')disposeResidence(r.value);return;}const grounds=this.worlds.get('grounds')!,[home,west]=loaded;if(west.status==='fulfilled'){this.westExterior=west.value;grounds.group.add(west.value);}if(home.status==='fulfilled'){const fallback=grounds.group.getObjectByName('Residence loading fallback');if(fallback){grounds.group.remove(fallback);fallback.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});}this.residence=home.value;grounds.group.add(home.value);}this.renderer.shadowMap.needsUpdate=true;if(loaded.some(r=>r.status==='rejected'))throw new Error('Some architecture could not load');}
 events(){const canvas=this.renderer.domElement;const listen=(el:EventTarget,type:string,fn:EventListener,options?:AddEventListenerOptions)=>{el.addEventListener(type,fn,options);this.cleanup.push(()=>el.removeEventListener(type,fn,options));};
 listen(window,'keydown',((e:KeyboardEvent)=>{const target=e.target as HTMLElement;if(target.matches('input,textarea,select')||target.isContentEditable||target.closest('[role=dialog]')||(e.code==='Space'&&target.tagName==='BUTTON'))return;if(this.putting.active&&e.code!=='KeyM'){if(['Space','KeyP','KeyR','Escape','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(e.code)){e.preventDefault();this.puttingKey(e.code,e.repeat);}return;}if(e.code==='KeyM'&&!e.repeat&&!this.photoMode){e.preventDefault();this.map();return;}if(this.photoMode){if(e.code==='Escape')this.controllerCommand?.('back');else if(e.code==='KeyL')this.recenter();else if(e.code==='KeyF')this.toggleCamera();return;}if(this.paused)return;if(e.code==='KeyT'&&!e.repeat){e.preventDefault();this.armTeleport();return;}if(e.code==='KeyR'&&this.arcade?.mode==='blaster'){this.arcade.reload();return;}if(e.code==='KeyL'&&!e.repeat){this.recenter();return;}if(e.code==='KeyF'&&!e.repeat){e.preventDefault();this.toggleCamera();return;}if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD','ControlLeft','ControlRight'].includes(e.code))e.preventDefault();this.keys.add(e.code);if(e.code==='KeyE'&&!e.repeat)this.interact();if(e.code==='Space'&&!e.repeat)this.jump();if(!e.repeat){const moves:Record<string,Emote>={KeyG:'dance',KeyY:'ymca',KeyV:'victory',KeyB:'backflip'};if(moves[e.code])this.emote(moves[e.code]);if(e.code==='Escape'){if(this.teleportArmed)this.armTeleport();else this.emote(null);}}}) as EventListener);
 listen(window,'keyup',((e:KeyboardEvent)=>{this.keys.delete(e.code);}) as EventListener);listen(window,'focus',()=>{this.putting.suspend(this.paused);this.last=0;this.controllerFocused=true;this.controller.reset();});listen(window,'blur',()=>{this.cancelPointer();this.putting.suspend(true);this.last=0;this.controllerFocused=false;this.clearController();this.keys.clear();this.stick={x:0,y:0};this.stickRunning=false;this.motor.reset();if(this.cart)this.cart.motor.reset();});listen(document,'visibilitychange',()=>{this.cancelPointer();this.putting.suspend(document.hidden||this.paused||!this.controllerFocused);this.last=0;this.clearController();this.keys.clear();this.stick={x:0,y:0};this.stickRunning=false;this.motor.reset();if(this.cart)this.cart.motor.reset();if(document.hidden)void this.audioContext?.suspend();else if(this.gain&&this.gain.gain.value>0)void this.audioContext?.resume();});
 let lookPointer:number|null=null,px=0,py=0,startX=0,startY=0,travel=0;this.cancelPointer=()=>{const id=lookPointer;lookPointer=null;if(id!==null&&canvas.hasPointerCapture?.(id))canvas.releasePointerCapture(id);this.keys.delete('KeyX');this.orbit.looking=false;};
 const aimAt=(e:PointerEvent)=>{const r=canvas.getBoundingClientRect();this.arcade?.aim.set(T.MathUtils.clamp((e.clientX-r.left)/r.width*2-1,-.96,.96),T.MathUtils.clamp(1-(e.clientY-r.top)/r.height*2,-.92,.92));};
 listen(canvas,'pointerdown',((e:PointerEvent)=>{if(this.paused||lookPointer!==null||e.button>0)return;lookPointer=e.pointerId;startX=e.clientX;startY=e.clientY;travel=0;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.focus();if(this.putting.active){this.aimPuttScreen(e.clientX,e.clientY);return;}if(this.arcade?.mode==='blaster'){aimAt(e);this.fireBlaster();this.keys.add('KeyX');return;}this.orbit.looking=true;this.orbit.manualLook();}) as EventListener);
 listen(canvas,'pointermove',((e:PointerEvent)=>{if(this.paused)return;if(this.putting.active){if(e.pointerId===lookPointer)this.aimPuttScreen(e.clientX,e.clientY);return;}if(this.arcade?.mode==='blaster'){if(e.pointerType==='mouse'||e.pointerId===lookPointer)aimAt(e);return;}if(e.pointerId!==lookPointer)return;travel=Math.max(travel,Math.hypot(e.clientX-startX,e.clientY-startY));this.orbit.manualLook();this.yaw+=(e.clientX-px)*.0045*this.options.sensitivity;this.pitch=T.MathUtils.clamp(this.pitch+(e.clientY-py)*.003*this.options.sensitivity*(this.options.invertY?-1:1),this.firstPerson?-.75:-.45,this.firstPerson?.75:.72);px=e.clientX;py=e.clientY;}) as EventListener);
 for(const type of ['pointerup','pointercancel','lostpointercapture'])listen(canvas,type,((e:PointerEvent)=>{if(e.pointerId!==lookPointer)return;const tapped=type==='pointerup'&&travel<8;lookPointer=null;if(tapped&&this.teleportArmed)this.teleportScreen(e.clientX,e.clientY);this.keys.delete('KeyX');this.orbit.looking=false;this.orbit.manualLook();}) as EventListener);
 listen(canvas,'contextmenu',e=>e.preventDefault());listen(canvas,'wheel',((e:WheelEvent)=>{if(this.paused||this.putting.active)return;e.preventDefault();this.zoom=T.MathUtils.clamp(this.zoom+e.deltaY*.001,.65,1.35);}) as EventListener,{passive:false});const resize=()=>{this.camera.aspect=this.mount.clientWidth/this.mount.clientHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(this.mount.clientWidth,this.mount.clientHeight);};const ro=new ResizeObserver(resize);ro.observe(this.mount);this.cleanup.push(()=>ro.disconnect());resize();
 }
 addNPCs(w:World,zone:Place){for(const data of npcs.filter(n=>n.zone===zone)){const actor=new T.Group();actor.name=data.name;actor.position.set(data.x,0,data.z);actor.scale.setScalar(HUMAN_SCALE);w.group.add(actor);const tag=label(actor,data.name,0,3.35,0,2.4);tag.userData.npcLabel=true;w.actors.push({group:actor,data});ring(w,{id:data.id,label:data.name,kind:'npc',x:data.x,z:data.z});}}
 async loadStaff(){this.staffEnabled=true;if(this.zone==='grounds'&&!this.crewStarted){this.crewStarted=true;void this.loadCrew().catch(error=>console.warn('Crew could not load',error));}const w=this.world;await Promise.all(w.actors.map(actor=>{if(actor.staff)return Promise.resolve();if(actor.loading)return actor.loading;actor.loading=this.staffModels.create(window.location.pathname,actor.data.id).then(model=>{if(!model)return;actor.staff=model;actor.group.add(model.object);contact(actor.group,1.85,1.42,w===this.worlds.get('grounds')?.105:.2);this.renderer.shadowMap.needsUpdate=true;}).finally(()=>{actor.loading=undefined;});return actor.loading;}));}
 async loadCrew(){for(const [i,x,z]of [[0,54,48],[1,104,15]]){const staff=await this.staffModels.create(window.location.pathname,'foreman');if(!staff)return;if(this.disposed){staff.dispose();return;}staff.object.position.set(x,0,z);staff.object.scale.multiplyScalar(HUMAN_SCALE);staff.object.rotation.y=i?-.6:2.2;this.worlds.get('grounds')!.group.add(staff.object);const arm=staff.object.getObjectByName('Bip01_R_Forearm');this.crew.push({staff,arm,base:arm?.quaternion.clone()??new T.Quaternion(),time:i*2});}}
 captureMap(){if(this.zone!=='grounds'||this.disposed)return;const hidden:T.Object3D[]=[this.player,...this.world.actors.map(a=>a.group),...this.world.rings,...this.crew.map(c=>c.staff.object)];this.world.group.traverse(o=>{if(o instanceof T.Sprite||o.userData.mapExclude)hidden.push(o);});try{this.estateMap=renderEstateMap(this.renderer,this.scene,hidden);}catch(error){console.warn('Estate map could not render',error);}this.publish();}
 stopActivity(){if(this.activePose){this.player.position.copy(this.returnPosition);this.activePose=null;this.playerModel?.pose(null);this.followCamera.reset();}this.activity='';}
 emote(name:Emote|null){if(this.putting.active)this.exitPutting();if(this.cart?.driving||this.arcade?.mode==='flight')return;this.stopActivity();if(this.player.position.y<=this.floorAt(this.player.position.x,this.player.position.z)+.01){this.keys.clear();this.playerModel?.emote(name);}}
 moveStick(x:number,y:number){if(this.paused||this.photoMode||this.putting.active){this.stick={x:0,y:0};this.stickRunning=false;return;}this.stick={x,y};const strength=Math.hypot(x,y);this.stickRunning=strength>(this.stickRunning?.72:.92);}
 clearController(){this.controller.reset();this.controllerKeys.clear();this.controllerFrame=emptyControllerFrame();}
 down(code:string){return this.keys.has(code)||this.controllerKeys.has(code);}
 pollController(dt:number){
  const wasReady=this.controller.status.state==='ready';
  const frame=this.controller.poll(dt,this.paused||this.photoMode,this.controllerFocused&&!document.hidden);this.controllerFrame=frame;this.controllerKeys.clear();
  if(wasReady&&this.controller.status.state!=='ready'){this.motor.reset();this.arcade?.velocity.set(0,0,0);this.cart?.motor.reset();}
  const command=(c:ControllerCommand)=>{this.controllerFrame=emptyControllerFrame();if(c==='menu'||c==='map')this.pause(true);this.controllerCommand?.(c);};
  if(this.photoMode){if(frame.lookX||frame.lookY){this.yaw+=frame.lookX*dt*2.1*this.options.sensitivity;this.pitch=T.MathUtils.clamp(this.pitch+frame.lookY*dt*1.35*this.options.sensitivity*(this.options.invertY?-1:1),-.45,.72);}this.controllerFrame=emptyControllerFrame();if(frame.pressed[1]||frame.pressed[9])command('back');else if(frame.pressed[0])command('accept');else if(frame.navigate)command(frame.navigate>0?'next':'previous');return;}if(frame.pressed[9]){command('menu');return;}if(frame.pressed[8]){command('map');return;}
  if(this.paused){this.controllerFrame=emptyControllerFrame();if(frame.pressed[1])command('back');else if(frame.pressed[0])command('accept');else if(frame.navigate)command(frame.adjust?(frame.adjust>0?'increase':'decrease'):(frame.navigate>0?'next':'previous'));return;}
  if(this.putting.active){
   this.controllerFrame=emptyControllerFrame();
   // Give menu actions priority above. During practice, translate the pad
   // to existing putt actions without leaking movement into free roam.
   if(frame.pressed[1])this.puttAction('exit');
   else if(frame.pressed[3])this.puttAction('pause');
   else if(frame.pressed[2]&&!this.putting.paused)this.puttAction('reset');
   else if(this.putting.canShoot){
    if(frame.pressed[0])this.puttAction('shoot');
    else {
     if(frame.held[14]||frame.x<-.25)this.controllerKeys.add('ArrowLeft');
     if(frame.held[15]||frame.x>.25)this.controllerKeys.add('ArrowRight');
     if(frame.held[12]||frame.y>.25)this.controllerKeys.add('ArrowUp');
     if(frame.held[13]||frame.y<-.25)this.controllerKeys.add('ArrowDown');
    }
   }
   return;
  }
  if(this.arcade?.mode==='blaster'){this.arcade.aim.x=T.MathUtils.clamp(this.arcade.aim.x+frame.lookX*dt*1.3*this.options.sensitivity,-.96,.96);this.arcade.aim.y=T.MathUtils.clamp(this.arcade.aim.y-frame.lookY*dt*1.3*this.options.sensitivity*(this.options.invertY?-1:1),-.92,.92);if(frame.pressed[2])this.arcade.reload();}else if(frame.lookX||frame.lookY){this.orbit.manualLook();this.yaw+=frame.lookX*dt*2.1*this.options.sensitivity;this.pitch=T.MathUtils.clamp(this.pitch+frame.lookY*dt*1.35*this.options.sensitivity*(this.options.invertY?-1:1),this.firstPerson?-.75:-.45,this.firstPerson?.75:.72);}
  if(frame.held[5]||frame.held[10])this.controllerKeys.add('ShiftLeft');
  if(this.cart?.driving){if(frame.held[1])this.controllerKeys.add('Space');if(frame.held[4])this.controllerKeys.add('KeyX');if(frame.pressed[3])this.toggleCamera();if(frame.pressed[2])this.interact();if(frame.pressed[12])this.recoverRace();}
  else{
   if(frame.held[0])this.controllerKeys.add('Space');if(this.arcade?.mode==='flight'&&frame.held[1])this.controllerKeys.add('KeyC');
   if(this.arcade?.mode==='blaster'&&frame.gas>.12)this.controllerKeys.add('KeyX');
   if(frame.pressed[0])this.jump();if(frame.pressed[2])this.interact();if(frame.pressed[3])this.toggleCamera();
   if(frame.pressed[1]&&this.arcade?.mode!=='flight'){if(this.teleportArmed)this.armTeleport();else this.emote(null);}
   if(frame.pressed[4]&&this.arcade?.mode==='flight')this.toggleFlightGuide();
  }
 }
 key(code:string,on:boolean){if(this.putting.active){if(on)this.puttingKey(code,this.keys.has(code));else this.keys.delete(code);return;}if(this.photoMode){this.keys.delete(code);return;}if(on&&!this.paused&&code==='KeyR'&&this.arcade?.mode==='blaster'){this.arcade.reload();return;}if(on&&!this.paused)this.keys.add(code);else this.keys.delete(code);}
 toggleCamera(){if(this.putting.active||this.arcade?.mode==='blaster')return;this.firstPerson=!this.firstPerson;this.pitch=this.firstPerson?0:this.activePose?.kind==='seat'?.32:.16;if(this.activePose?.pose)this.yaw=-this.activePose.pose[2]+(this.firstPerson?0:-Math.PI*.75);this.orbit.reset(this.yaw);this.followCamera.reset();this.publish();}
 focus(){this.renderer.domElement.focus();}
 pause(value:boolean){if(value)this.cancelPointer();this.putting.suspend(value||document.hidden||!this.controllerFocused);if(value!==this.paused)this.clearController();this.paused=value;this.keys.clear();this.stick={x:0,y:0};this.stickRunning=false;this.motor.reset();this.arcade?.velocity.set(0,0,0);if(value&&this.cart)this.cart.motor.reset();}
 jump(){if(this.putting.active||this.photoMode||this.paused||this.cart?.driving||this.arcade?.mode==='flight')return;this.stopActivity();this.playerModel?.emote(null);this.motor.requestJump();if(this.player.position.y<=this.floorAt(this.player.position.x,this.player.position.z)+.01&&this.motor.jump(true,0))this.velocityY=4.6;}
 enterCart(){if(this.arcade&&this.arcade.mode!=='off'&&this.arcade.mode!=='race')return;const cart=this.cart;if(!cart||this.zone!=='grounds')return;this.stopActivity();this.motor.reset();this.velocityY=0;cart.driving=true;cart.motor.reset();this.playerModel?.emote(null);this.playerModel?.pose('drive');this.player.position.copy(cart.driverPosition());this.player.rotation.y=-cart.motor.heading;this.yaw=cart.motor.heading;this.orbit.reset(this.yaw);this.followCamera.reset();this.activity='Driving the gold golf cart';this.publish();}
 exitCart(){if(this.arcade?.mode==='race'){this.notify('Use Exit race to return to free roam.');return false;}const cart=this.cart;if(!cart?.driving)return true;if(Math.abs(cart.motor.speed)>.4){this.activity='Brake to a stop before stepping out';return false;}for(const [x,z]of [[-1.5,.2],[1.5,.2],[-1.5,1.8],[1.5,1.8],[0,2.2]]){const p=cart.local(x,0,z);if(!this.blocked(p.x,p.z)&&this.floorAt(p.x,p.z)<.2){cart.driving=false;cart.motor.reset();this.playerModel?.pose(null);this.player.position.copy(p);this.player.position.y=this.floorAt(p.x,p.z);this.motor.reset();this.activity='';this.followCamera.reset();this.publish();return true;}}this.activity='Move the cart to a clearer place to get out';return false;}

 startArcade(mode:ArcadeMode){
  const saved=this.arcade?.mode&&this.arcade.mode!=='off'?this.preArcadeCamera:this.firstPerson;
  this.change('grounds',0,mode==='off'?38:88);this.preArcadeCamera=saved;
  if(!this.arcade){this.arcade=new Arcade();this.worlds.get('grounds')!.group.add(this.arcade.world);this.player.add(this.arcade.jetpack);this.camera.add(this.arcade.blaster);}
  this.arcade.difficulty=this.options.difficulty;this.arcade.setMode(mode);this.teleportArmed=false;this.race?.stop();this.firstPerson=mode==='blaster'?true:mode==='flight'?false:saved;
  if(mode==='flight'){this.player.position.copy(SKY_PATH.getPointAt(0));this.playerModel?.pose('flight');this.pitch=.08;this.yaw=this.arcade.flightHeading;this.player.rotation.y=-this.yaw;}
  else {this.playerModel?.pose(null);this.pitch=mode==='blaster'?-.1:.16;}
  this.cameraFeetY=this.player.position.y;this.followCamera.reset();this.orbit.reset();
  this.world.cameraObstacles??=new CameraObstacles(this.world.solids,true,this.world.cameraOnly);
  this.flightBoxes=this.world.cameraObstacles.meshes.map(m=>new T.Box3().setFromObject(m));
  if(mode==='race'){this.firstPerson=false;void this.loadRace();}
  this.publish();
 }
 notify(message:string){this.notice=message;this.noticeTime=4;this.publish();}
 toggleRaceAssist(){if(this.race){this.race.assisted=!this.race.assisted;this.publish();}}
 toggleFlightGuide(){if(this.arcade?.mode==='flight'){this.arcade.toggleGuide(this.player.position);this.yaw=this.arcade.flightHeading;this.pitch=.08;this.followCamera.reset();this.publish();}}
 armTeleport(){if(this.teleportArmed){this.teleportArmed=false;this.notice='';this.publish();return;}if(this.arcade&&this.arcade.mode!=='off')this.startArcade('off');if(this.cart?.driving)this.change('grounds',0,38);this.teleportArmed=true;this.keys.clear();this.stick={x:0,y:0};this.stickRunning=false;this.notify('Tap a floor or path to teleport. Drag still looks around.');}
 teleportTo(zone:Place,x:number,z:number){if(this.arcade&&this.arcade.mode!=='off'){this.notify('Exit the challenge before teleporting.');return false;}if(!this.worlds.has(zone)){const world=interior(zone);this.addNPCs(world,zone);this.worlds.set(zone,world);}const world=this.worlds.get(zone)!,landing=teleportLanding(zone,x,z,world.solids,world.actors.map(a=>({x:a.group.position.x,z:a.group.position.z})),zone==='grounds'&&this.cart?(x,z)=>this.cart!.contains(x,z):undefined);if(!landing){this.notify('Choose an open floor or path.');return false;}const yaw=this.yaw,pitch=this.pitch;this.change(zone,x,z);this.yaw=yaw;this.pitch=pitch;this.followCamera.reset();this.notify('Teleported');return true;}
 teleportScreen(clientX:number,clientY:number){if(this.paused||!this.teleportArmed)return false;const rect=this.renderer.domElement.getBoundingClientRect(),point=teleportRayTarget(this.camera,new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.world.group);if(!point||Math.abs(point.y-(this.zone==='grounds'?residenceHeight(point.x,point.z):0))>.25){this.notify('Choose an open floor or path.');return false;}return this.teleportTo(this.zone,point.x,point.z);}
 private raceRequest=0;
 private async loadRace(){
  const request=this.raceRequest;
  if(!this.cart){this.notify('The cart is still loading. Try again in a moment.');this.startArcade('off');return;}
  const begin=()=>{if(this.disposed||request!==this.raceRequest||this.arcade?.mode!=='race'||!this.race||!this.cart)return;this.race.difficulty=this.options.difficulty;this.race.reset();this.cart.motor.reset();this.cart.placeOnCourse(racePoint(0),raceHeading(0),0);this.enterCart();this.pitch=.25;this.zoom=1;this.publish();};
  if(this.race){begin();return;}
  if(!this.raceLoad){
  this.raceLoading=true;this.publish();this.raceLoad=(async()=>{const loaded=await Promise.allSettled(RACERS.map(r=>this.staffModels.create(window.location.pathname,r.id)));const actors=loaded.flatMap(r=>r.status==='fulfilled'&&r.value?[r.value]:[]);if(this.disposed||actors.length!==RACERS.length){actors.forEach(a=>a.dispose());if(!this.disposed)throw Error('Could not load cabinet drivers');return;}this.race=new CartRace(this.cart!.object,actors);this.worlds.get('grounds')!.group.add(this.race.group);this.race.stop();})();
  }
  const pending=this.raceLoad;try{await pending;begin();}catch{if(!this.disposed&&request===this.raceRequest&&this.arcade?.mode==='race'){this.startArcade('off');this.notify('Cabinet drivers could not load. Please try the race again.');}}finally{if(this.raceLoad===pending){this.raceLoading=false;this.raceLoad=null;}if(!this.disposed)this.publish();}
 }
 recoverRace(){if(this.race&&this.cart&&this.arcade?.mode==='race'&&this.race.ready()){this.race.recover(this.cart);this.player.position.copy(this.cart.driverPosition());this.yaw=this.cart.motor.heading;this.followCamera.reset();this.publish();}}
 private flightBlocked(p:T.Vector3){if(p.y<this.floorAt(p.x,p.z))return true;const body=new T.Box3(new T.Vector3(p.x-.28,p.y+.04,p.z-.28),new T.Vector3(p.x+.28,p.y+1.9,p.z+.28));return this.flightNear.some(b=>b.intersectsBox(body));}
 private fireBlaster(clientX?:number,clientY?:number){if(!this.arcade?.canFire||this.paused)return;this.camera.updateMatrixWorld();const origin=this.camera.getWorldPosition(new T.Vector3()),direction=this.camera.getWorldDirection(new T.Vector3());if(clientX!==undefined&&clientY!==undefined){const rect=this.renderer.domElement.getBoundingClientRect(),raycaster=new T.Raycaster();raycaster.setFromCamera(new T.Vector2((clientX-rect.left)/rect.width*2-1,1-(clientY-rect.top)/rect.height*2),this.camera);direction.copy(raycaster.ray.direction);}else {const r=new T.Raycaster();r.setFromCamera(this.arcade.aim,this.camera);direction.copy(r.ray.direction);}const ray=new T.Ray(origin,direction);let stop=120;for(const box of this.flightBoxes){const hit=ray.intersectBox(box,new T.Vector3());if(hit)stop=Math.min(stop,hit.distanceTo(origin));}const hit=this.arcade.fire(origin,direction,stop);this.shotSound(hit);this.publish();}
 private shotSound(hit:boolean){const ctx=this.audioContext;if(!ctx||!this.gain||this.gain.gain.value<.01)return;const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;osc.type=hit?'sine':'triangle';osc.frequency.setValueAtTime(hit?720:180,t);osc.frequency.exponentialRampToValueAtTime(hit?1100:65,t+.08);gain.gain.setValueAtTime(.10,t);gain.gain.exponentialRampToValueAtTime(.001,t+.13);osc.connect(gain);gain.connect(ctx.destination);osc.start(t);osc.stop(t+.14);}
 private cartBlocked(x:number,z:number){return this.blocked(x,z)||this.floorAt(x,z)>.16||this.world.actors.some(a=>Math.hypot(x-a.group.position.x,z-a.group.position.z)<.5)||(Math.abs(x-POOL.x)<POOL.w/2+.5&&Math.abs(z-POOL.z)<POOL.d/2+.5);}
 floorAt(x:number,z:number){return this.zone==='grounds'?residenceHeight(x,z):0;}
 updateSituation(state:SituationState){this.worlds.get('situation')?.situationDisplays?.update(state);}
 blocked(x:number,z:number){if(this.zone==='situation'&&!insideSituation(x,z))return true;if(this.zone==='state'&&stateRoomVoid(x,z))return true;if(this.zone==='grounds'&&!insideEstate(x,z))return true;if(this.zone==='west'&&!insideWest(x,z))return true;if(this.zone!=='grounds'&&this.zone!=='west'&&(x<-28.7||x>28.7||z<-18.7||z>18.7))return true;const radius=.24;if(this.zone==='grounds'&&this.cart&&!this.cart.driving&&this.cart.contains(x,z,radius))return true;if(this.zone==='grounds'&&this.player){const feet=this.player.position.y;if(residenceStepBlocked(x,z,feet))return true;}return this.world.solids.some(o=>Math.abs(x-o.x)<o.w/2+radius&&Math.abs(z-o.z)<o.d/2+radius);}
 travel(id:string){const d=destinations.find(d=>d.id===id);if(!d)throw new Error('Unknown destination');this.change(d.zone,d.spawn?.[0]??d.x,d.spawn?.[1]??(d.room?(d.z>2?d.z-d.room.d/2+1.6:d.z<-2?d.z+d.room.d/2-1.6:d.z):d.z));this.visited.add(id);this.publish();}
 change(zone:Place,x:number,z:number){this.exitPutting();this.raceRequest++;this.race?.stop();this.teleportArmed=false;if(this.arcade&&this.arcade.mode!=='off'){this.arcade.setMode('off');this.playerModel?.pose(null);this.firstPerson=this.preArcadeCamera;}if(this.cart?.driving){this.cart.driving=false;this.cart.motor.reset();this.cart.motor.maxForwardSpeed=8;this.cart.object.rotation.x=0;this.cart.object.position.y=this.floorAt(this.cart.object.position.x,this.cart.object.position.z);this.playerModel?.pose(null);}this.motor.reset();this.stick={x:0,y:0};this.stickRunning=false;this.stopActivity();this.renderer.shadowMap.needsUpdate=true;this.playerModel?.emote(null);if(zone!==this.zone){this.scene.remove(this.world.group);if(!this.worlds.has(zone)){const w=interior(zone);this.addNPCs(w,zone);this.worlds.set(zone,w);}this.zone=zone;if(zone==='grounds')this.scene.environment=null;this.world=this.worlds.get(zone)!;this.scene.add(this.world.group);}if(zone!=='grounds'&&typeof document.createElementNS==='function'){this.furnitureModels.prepare(this.renderer);this.scene.environment=this.furnitureModels.environment;this.scene.environmentIntensity=.26;void this.furnitureModels.populate(this.world.group,window.location.pathname,()=>{if(!this.disposed)this.renderer.shadowMap.needsUpdate=true;});}if(this.staffEnabled)void this.loadStaff().catch(error=>console.warn('Staff could not load; re-enter the room to retry.',error));this.player.position.set(x,this.floorAt(x,z),z);this.player.scale.setScalar(HUMAN_SCALE);this.player.rotation.set(0,0,0);this.orbit.reset();this.cameraFeetY=this.player.position.y;this.player.visible=true;this.followCamera.reset();this.camera.fov=zone==='grounds'?60:66;this.camera.near=zone==='grounds'?.1:.12;this.camera.far=zone==='grounds'?420:150;this.camera.updateProjectionMatrix();this.yaw=0;this.pitch=this.zone==='situation'?.10:.16;this.velocityY=0;this.keys.clear();this.nearby=null;this.scene.background=new T.Color(zone==='grounds'?0xa4cee0:0xabb9b7);this.scene.fog=zone==='grounds'?new T.Fog(0xa4cee0,140,360):null;this.hemi.intensity=zone==='grounds'?1.85:1.7;this.hemi.groundColor.setHex(zone==='grounds'?0x596142:0x817158);this.sun.intensity=zone==='grounds'?2.15:1.8;this.camera.position.set(x,5,z+9);this.applyLight();this.publish();}
 interact(){if(this.putting.active)return;if(this.photoMode||this.paused||(this.arcade&&this.arcade.mode!=='off'))return;if(this.cart?.driving){this.exitCart();return;}if(this.activePose){this.stopActivity();this.publish();return;}if(!this.nearby)return;const n=this.nearby;if(n.id==='putting-green'){this.startPutting();return;}if(n.kind==='command'){this.keys.clear();this.motor.reset();this.command();return;}if(n.kind==='vehicle'){this.enterCart();return;}if(n.kind==='npc'){this.keys.clear();this.met.add(n.id);this.publish();this.talk(n.id);}else if(n.kind==='equipment'){this.activity=this.world.worksite?.signal()??'';this.activityTime=8;this.publish();}else if((n.kind==='seat'||n.kind==='lectern')&&n.pose){this.returnPosition.copy(this.player.position);this.activePose=n;this.player.position.set(n.pose[0],0,n.pose[1]);this.player.rotation.y=n.pose[2];this.yaw=-n.pose[2]+(this.firstPerson?0:-Math.PI*.75);this.pitch=this.firstPerson?0:.32;this.orbit.reset(this.yaw);this.playerModel?.emote(null);this.playerModel?.pose(n.kind==='seat'?'sit':'briefing',n.kind==='seat'?{hipHeight:n.hipHeight??.8}:{standingOffset:.25});this.motor.reset();this.stick={x:0,y:0};this.stickRunning=false;this.keys.clear();this.velocityY=0;this.activity=n.kind==='seat'?'Seated · E or move to stand':'At the lectern · E or move to leave';this.followCamera.reset();this.publish();}else if(n.target)this.travel(n.target);else if(n.zone&&n.spawn)this.change(n.zone,...n.spawn);}
 publish(){const p=this.player.position;let location=this.zone==='grounds'?'White House grounds':this.zone==='west'?'West Wing corridor':'Residence corridor';for(const d of destinations.filter(d=>d.zone===this.zone)){const inRoom=d.room?(d.id==='blue'?((p.x-d.x)/(d.room.w/2))**2+((p.z-d.z)/(d.room.d/2))**2<1:Math.abs(p.x-d.x)<d.room.w/2&&Math.abs(p.z-d.z)<d.room.d/2):Math.hypot(p.x-d.x,p.z-d.z)<(d.id==='south'?30:d.id==='north'?30:14);if(inRoom){location=d.name;this.visited.add(d.id);break;}}this.update({putting:this.putting.active?this.putting.snapshot():undefined,controller:this.controller.status,race:this.arcade?.mode==='race'?this.race?.snapshot(this.cart?.object.position??p):undefined,raceLoading:this.raceLoading,teleportArmed:this.teleportArmed,notice:this.notice,arcade:this.arcade?.snapshot(p,this.camera),driving:!!this.cart?.driving,speed:Math.round(Math.abs(this.cart?.motor.speed??0)*3.6),estateMap:this.estateMap,activity:this.activity,firstPerson:this.firstPerson,location,zone:this.zone,x:p.x,z:p.z,heading:this.yaw,nearby:this.nearby,visited:[...this.visited],met:[...this.met]});}
 loop=(now:number)=>{if(this.disposed)return;if(document.hidden||!this.controllerFocused){this.last=now;this.frame=requestAnimationFrame(this.loop);return;}const elapsed=Math.max(0,(now-(this.last||now))/1000);this.last=now;this.pollController(Math.min(elapsed,.1));if(!this.paused&&this.options.quality==='auto'&&this.budget.sample(elapsed))this.renderer.setPixelRatio(this.budget.ratio);if(this.paused&&now-this.pausedRender<200){this.frame=requestAnimationFrame(this.loop);return;}this.pausedRender=now;const steps=frameSteps(elapsed);for(let i=0;i<steps.count;i++)this.advance(steps.duration/steps.count,now,i===steps.count-1,elapsed/steps.count);this.frame=requestAnimationFrame(this.loop);};
 private advance(dt:number,now:number,renderFrame:boolean,clockDt:number){
 if(this.putting.active){
  if(!this.paused){if(this.putting.canShoot){this.putting.aim(this.putting.angle+((this.down('ArrowRight')||this.down('KeyD')?1:0)-(this.down('ArrowLeft')||this.down('KeyA')?1:0))*dt*.7);this.putting.setPower(this.putting.power+((this.down('ArrowUp')||this.down('KeyW')?1:0)-(this.down('ArrowDown')||this.down('KeyS')?1:0))*dt*.25);}this.putting.advance(dt);}
  if(renderFrame&&this.puttingView){this.puttingView.update(this.putting);this.puttingView.camera(this.camera,this.mount.clientWidth,this.mount.clientHeight);this.player.visible=false;this.feetShade.visible=false;this.renderer.render(this.scene,this.camera);this.tick+=clockDt;if(this.tick>.1){this.tick=0;this.publish();}}return;
 }
const p=this.player.position;const previousX=p.x,previousZ=p.z;const running=this.down('ShiftLeft')||this.down('ShiftRight')||(this.arcade?.mode!=='flight'&&!this.cart?.driving&&this.options.autoRun&&this.stickRunning&&!this.down('KeyC')),slow=this.down('KeyC');const mode:Locomotion=running?(slow?'sprint':'run'):(slow?'stroll':'walk');if(!this.paused&&!this.photoMode){if(this.noticeTime>0){this.noticeTime-=dt;if(this.noticeTime<=0)this.notice='';}if(this.activityTime>0){this.activityTime-=dt;if(this.activityTime<=0)this.activity='';}if(this.arcade?.mode!=='blaster'&&(this.down('KeyQ')||this.down('KeyR'))){this.orbit.manualLook();this.yaw+=(this.down('KeyR')?1:-1)*dt*1.8;}let forward=(this.down('KeyW')||this.down('ArrowUp')?1:0)-(this.down('KeyS')||this.down('ArrowDown')?1:0)+this.stick.y+this.controllerFrame.y,right=(this.down('KeyD')||this.down('ArrowRight')?1:0)-(this.down('KeyA')||this.down('ArrowLeft')?1:0)+this.stick.x+this.controllerFrame.x;
 if(this.arcade?.mode==='flight'){
   this.flightNear=this.flightBoxes.filter(b=>p.x>b.min.x-2&&p.x<b.max.x+2&&p.z>b.min.z-2&&p.z<b.max.z+2&&p.y>b.min.y-4&&p.y<b.max.y+2);
   this.arcade.flight(dt,p,this.yaw,right,forward,(this.down('Space')?1:0)-(this.down('KeyC')?1:0),running,candidate=>this.flightBlocked(candidate),clockDt);
   if(this.arcade.guided)this.player.rotation.y=-this.arcade.flightHeading;else if(this.arcade.velocity.lengthSq()>.05)this.player.rotation.y=-Math.atan2(this.arcade.velocity.x,-this.arcade.velocity.z);this.velocityY=0;
 }else if(this.cart?.driving){
   if(this.controllerFrame.gas>0||this.controllerFrame.reverse>0)forward=this.controllerFrame.gas-this.controllerFrame.reverse;
   const cart=this.cart,racing=this.arcade?.mode==='race',canDrive=!racing||!!this.race?.ready();if(racing)this.race?.beforeDrive(dt,cart,this.down('ShiftLeft')||this.down('ShiftRight'),this.down('KeyX'));else cart.motor.maxForwardSpeed=8;const driving=racing&&this.race?this.race.driveInput(cart,right,this.down('Space')||forward<-.2||this.controllerFrame.reverse>.12):{throttle:T.MathUtils.clamp(forward,-1,1),steer:T.MathUtils.clamp(right,-1,1),brake:this.down('Space')};cart.update(canDrive?dt:0,driving.throttle,driving.steer,driving.brake,(x,z)=>this.cartBlocked(x,z));
   if(this.arcade?.mode==='race'){if(canDrive)this.race?.resolveContacts(cart,(x,z)=>cart.canOccupy(x,z,(px,pz)=>this.cartBlocked(px,pz)),dt);if(!canDrive)cart.motor.reset();if(raceDeviation(cart.object.position)>4.5)cart.motor.speed=Math.min(cart.motor.speed,5);this.race?.afterDrive(canDrive?dt:0,cart);}
   p.copy(cart.driverPosition());this.player.rotation.copy(cart.object.rotation);this.activity='Gold cart · '+Math.round(Math.abs(cart.motor.speed)*3.6)+' km/h';
 }else if(this.arcade?.mode==='blaster'){
   this.arcade.aim.x=T.MathUtils.clamp(this.arcade.aim.x+right*dt*1.15,-.96,.96);this.arcade.aim.y=T.MathUtils.clamp(this.arcade.aim.y+forward*dt*1.15,-.92,.92);
   p.set(0,0,170+Math.max(15,8.5/(Math.tan(Math.PI/6)*this.camera.aspect)));this.motor.reset();this.velocityY=0;this.yaw=T.MathUtils.clamp(this.yaw,-.4,.4);this.pitch=T.MathUtils.clamp(this.pitch,-.35,.12);
 }else{
   const len=Math.hypot(forward,right),magnitude=Math.min(1,len);
   // On foot the view never rotates itself, so input always follows that view.
   const basis=this.yaw;
   if(len){if(this.activePose)this.stopActivity();forward/=len;right/=len;}
   const speed=({walk:3.2,stroll:1.6,run:6.5,sprint:9}[mode])*(HUMAN_SCALE)*magnitude;
   const airborne=p.y>this.floorAt(p.x,p.z)+.04||this.velocityY>0;
   const delta=this.motor.horizontal((Math.sin(basis)*forward+Math.cos(basis)*right)*speed,(-Math.cos(basis)*forward+Math.sin(basis)*right)*speed,dt,airborne);
   const steps=Math.max(1,Math.ceil(Math.hypot(delta.x,delta.z)/.12));for(let i=0;i<steps;i++){if(!this.blocked(p.x+delta.x/steps,p.z))p.x+=delta.x/steps;else this.motor.x=0;if(!this.blocked(p.x,p.z+delta.z/steps))p.z+=delta.z/steps;else this.motor.z=0;}
   const dx=p.x-previousX,dz=p.z-previousZ;if(Math.hypot(dx,dz)>.0001){const target=-Math.atan2(dx,-dz);this.player.rotation.y+=Math.atan2(Math.sin(target-this.player.rotation.y),Math.cos(target-this.player.rotation.y))*(1-Math.exp(-dt*16));this.walkTime+=dt*speed*1.8;}
   const groundY=this.floorAt(p.x,p.z);if(this.motor.jump(p.y<=groundY+.03&&this.velocityY<=0,dt))this.velocityY=4.6;
   this.velocityY-=dt*17;p.y=Math.max(groundY,p.y+this.velocityY*dt);if(this.zone!=='grounds'&&p.y>1.15){p.y=1.15;this.velocityY=Math.min(0,this.velocityY);}if(p.y===groundY)this.velocityY=0;
 }
 const cartSpot=this.world.spots.find(s=>s.id==='gold-cart');if(cartSpot&&this.cart){cartSpot.x=this.cart.object.position.x;cartSpot.z=this.cart.object.position.z;}

 let near:Hotspot|null=null,best=3.5;for(const spot of this.world.spots){const distance=Math.hypot(p.x-spot.x,p.z-spot.z,spot.y===undefined?0:p.y-spot.y);if(distance<best&&distance<(spot.kind==='seat'?1.6:3.5)){near=spot;best=distance;}}this.nearby=this.arcade&&this.arcade.mode!=='off'?null:this.cart?.driving?{id:'exit-cart',label:'Get out of the golf cart',kind:'vehicle',x:p.x,z:p.z}:this.activePose?{...this.activePose,label:'Stand up / leave'}:near;this.world.worksite?.update(dt);this.world.landmarks?.update(dt,p);this.world.water?.update(dt,p);this.world.marine?.update(dt,p,this.arcade?.mode==='race'&&!!this.race?.ready());if(this.zone==='grounds')for(const c of this.crew){const near=c.staff.object.position.distanceTo(p)<65;c.staff.object.visible=near;if(near){c.staff.animate(dt);c.time+=dt;c.arm?.quaternion.copy(c.base).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.sin(c.time*1.8)*.3));}}for(const a of this.world.actors){const distance=a.group.position.distanceTo(p);if(distance<7){const target=-Math.atan2(p.x-a.group.position.x,-(p.z-a.group.position.z));a.group.rotation.y+=Math.atan2(Math.sin(target-a.group.rotation.y),Math.cos(target-a.group.rotation.y))*Math.min(1,dt*3);}a.group.visible=distance<65;if(distance<24)a.staff?.animate(dt);a.group.position.y=0;}}
 if(!this.paused&&!this.photoMode)this.playerModel?.animate(this.cart?.driving||this.arcade?.mode==='flight'?0:Math.hypot(p.x-previousX,p.z-previousZ)/(HUMAN_SCALE),dt,!this.cart?.driving&&this.arcade?.mode!=='flight'&&p.y>this.floorAt(p.x,p.z)+.05,mode);
 const moving=Math.hypot(p.x-previousX,p.z-previousZ)>.0001;
 if(!this.paused&&!this.photoMode&&!this.firstPerson&&(this.cart?.driving||(this.arcade?.mode==='flight'&&this.arcade.guided)))this.yaw=this.orbit.follow(this.yaw,-this.player.rotation.y,moving,dt);
 this.cameraStepTime+=dt;if(renderFrame){const cameraDt=this.cameraStepTime;this.cameraStepTime=0;
 const indoors=this.zone!=='grounds',humanScale=HUMAN_SCALE,distance=(this.arcade?.mode==='flight'?7:this.cart?.driving?6.8:this.activePose?.kind==='seat'?2.6:indoors?3.1:4.8)*this.zoom,pitch=this.pitch;
 // Smooth only step-height changes; the horizontal anchor follows this frame's position.
 this.cameraFeetY=T.MathUtils.lerp(this.cameraFeetY,p.y,1-Math.exp(-cameraDt*14));
 const seatedHip=this.activePose?.kind==='seat'?(this.activePose.hipHeight??.8):null,platform=this.activePose?.kind==='lectern'?.25:0;
 const target=new T.Vector3(p.x,Math.min(this.cameraFeetY+(seatedHip===null?(this.cart?.driving?1.65:2.05)*humanScale+platform:seatedHip+.65),indoors?3.25:100),p.z);
 const desired=target.clone().add(new T.Vector3(-Math.sin(this.yaw)*distance*Math.cos(pitch),Math.sin(pitch)*distance,Math.cos(this.yaw)*distance*Math.cos(pitch)));
 desired.y=T.MathUtils.clamp(desired.y,this.cameraFeetY+.22,this.zone==='situation'?3.12:indoors?3.9:100);
 this.world.cameraObstacles??=new CameraObstacles(this.world.solids,this.zone==='grounds',this.world.cameraOnly);
 const surfaces=this.world.cameraObstacles.nearby(p.x,p.z,false,this.activePose?.id);
 if(this.arcade?.mode==='blaster'){
   this.camera.position.set(0,5.1,p.z);this.camera.lookAt(0,5.1,170);this.player.visible=false;
 }else if(this.firstPerson){
   this.camera.position.set(p.x,Math.min(this.cameraFeetY+(seatedHip===null?(this.cart?.driving?2.15:2.7)*humanScale+platform:seatedHip+.78),indoors?3.8:100),p.z);
   this.camera.lookAt(this.camera.position.clone().add(new T.Vector3(Math.sin(this.yaw)*Math.cos(this.pitch),-Math.sin(this.pitch),-Math.cos(this.yaw)*Math.cos(this.pitch))));this.player.visible=false;
 }else{
   const follow=this.followCamera.solve(target,desired,surfaces,cameraDt,this.camera,seatedHip===null?2*humanScale:.8);this.camera.position.copy(follow.position);this.player.visible=follow.showPlayer;this.camera.lookAt(target);
 }
 }
 if(!this.paused&&!this.photoMode&&this.arcade&&this.arcade.mode!=='off'){this.arcade.update(clockDt,this.camera);if(this.arcade.mode==='race'&&this.cart)this.race?.update(dt,this.cart.object.position,clockDt);if(this.down('KeyX'))this.fireBlaster();}
 this.tick+=clockDt;this.shadowTick+=clockDt;
 if(!renderFrame)return;
 if(this.world.group.userData.skyClock)this.world.group.userData.skyClock.value=now*.001;
 const glow=.55+Math.sin(now*.0026)*.13;
 for(const r of this.world.rings){
  const near=1-T.MathUtils.smoothstep(r.position.distanceTo(p),3,14);
  (r.material as T.MeshBasicMaterial).opacity=glow*(.27+.73*near);
 }
 if(this.tick>(this.arcade?.mode==='blaster'?.033:.20)){this.publish();this.tick=0;}if(!this.paused&&this.shadowTick>1/15){this.shadowTick=0;this.placeSun();this.renderer.shadowMap.needsUpdate=true;}for(const object of this.world.group.children){if(object.userData.distanceCull){const d=object.position.distanceTo(p);object.visible=d<object.userData.distanceCull;for(const part of object.children){if(part.userData.leafDetail){part.visible=!!this.world.group.userData.foliageReady;if(part instanceof T.InstancedMesh)part.count=d<45?96:d<90?64:48;}if(part.userData.foliageCore)part.visible=!this.world.group.userData.foliageReady;}}}if(this.zone==='grounds'&&this.world.group.userData.landmarksReady){this.world.group.userData.landmarksReady=false;if(this.estateMap)this.captureMap();}
 const baseY=this.floorAt(p.x,p.z);
 this.feetShade.visible=this.player.visible&&!this.cart?.driving&&!this.activePose&&this.arcade?.mode!=='flight'&&p.y<baseY+.32;
 this.feetShade.position.set(p.x,baseY+(this.zone!=='grounds'?.135:.071),p.z);
 this.camera.updateMatrixWorld();for(const actor of this.world.actors)for(const child of actor.group.children)if(child instanceof T.Sprite){const distance=actor.group.position.distanceTo(p);child.visible=!this.photoMode&&this.mount.clientWidth>700&&!window.matchMedia?.('(pointer: coarse)').matches&&distance>4&&distance<12;if(child.visible){const depth=Math.max(.1,child.getWorldPosition(new T.Vector3()).applyMatrix4(this.camera.matrixWorldInverse).z*-1);const worldWidth=150/this.mount.clientHeight*2*depth*Math.tan(T.MathUtils.degToRad(this.camera.fov/2));child.scale.set(Math.min(2.4,worldWidth),Math.min(2.4,worldWidth)*96/512,1);}}if(this.photoMode)this.hidePhotoAids();this.renderer.render(this.scene,this.camera);};
 sound(enabled:boolean){if(!this.audioContext&&enabled){this.audioContext=new AudioContext();const ctx=this.audioContext,buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);const samples=buffer.getChannelData(0);let brown=0;for(let i=0;i<samples.length;i++){brown=(brown+Math.random()*.02-.01)/1.02;samples[i]=brown*.8;}this.ambient=ctx.createBufferSource();this.ambient.buffer=buffer;this.ambient.loop=true;const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=600;this.gain=ctx.createGain();this.gain.gain.value=0;this.ambient.connect(filter);filter.connect(this.gain);this.gain.connect(ctx.destination);this.ambient.start();}if(this.audioContext&&this.gain){void this.audioContext.resume();this.gain.gain.setTargetAtTime(enabled?.4:0,this.audioContext.currentTime,.4);}}
 dispose(){this.worlds.get('grounds')!.group.userData.lawnDisposed=true;this.furnitureModels.dispose();this.race?.dispose();this.race=null;this.arcade?.dispose();this.arcade=null;if(this.westExterior){this.westExterior.parent?.remove(this.westExterior);disposeResidence(this.westExterior);this.westExterior=null;}this.cart?.dispose();this.cart=null;for(const c of this.crew){c.staff.object.parent?.remove(c.staff.object);c.staff.dispose();}this.crew=[];if(this.residence){this.residence.parent?.remove(this.residence);disposeResidence(this.residence);this.residence=null;}this.disposed=true;cancelAnimationFrame(this.frame);this.cleanup.forEach(fn=>fn());void this.audioContext?.close();if(this.playerModel){this.player.remove(this.playerModel.object);this.playerModel.dispose();this.playerModel=null;}const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>();const collect=(obj:T.Object3D)=>{obj.traverse(child=>{if(child instanceof T.Mesh||child instanceof T.Sprite||child instanceof T.Points){if(child instanceof T.Mesh||child instanceof T.Points)geos.add(child.geometry);if(child instanceof T.InstancedMesh)child.dispose();for(const m of Array.isArray(child.material)?child.material:[child.material]){mats.add(m);for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value);}}});};this.worlds.forEach(w=>{for(const actor of w.actors)if(actor.staff){actor.group.remove(actor.staff.object);actor.staff.dispose();}w.cameraObstacles?.dispose();collect(w.group);});this.staffModels.dispose();collect(this.player);collect(this.feetShade);clearLight();clearDecor();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());this.followCamera.dispose();clearRoomFinishes();clearInteriorDetails();clearPlanting();clearVisualResources();this.renderer.dispose();this.renderer.domElement.remove();}
}

function chair(g:T.Group,x:number,z:number,color:number,rotation=0){const c=new T.Group();box(c,0,.61,0,.87,.18,.90,C.wood);cushion(c,0,.75,-.015,.76,.16,.79,color);box(c,0,1.18,.4,.88,1.05,.18,C.wood);cushion(c,0,1.19,.28,.73,.88,.15,color);for(const sx of [-.31,.31])for(const sz of [-.3,.3]){cyl(c,sx,.30,sz,.052,.61,C.wood,8,.065);}for(const side of [-1,1]){box(c,side*.48,.98,.05,.12,.13,.78,C.wood);cyl(c,side*.48,.78,-.24,.04,.4,C.wood,8);}for(const sx of [-.19,.19])for(const sy of [1.0,1.36]){const button=ball(c,sx,sy,.19,.024,C.gold);button.scale.z=.5;}c.position.set(x,0,z);c.rotation.y=rotation;furniturePiece(g,[],'Armchair',x,z,[.65,.56,.65],()=>g.add(c));}
function desk(w:World,x:number,z:number,width=4,depth=1.7,rotation=0){const g=w.group;const socket=furniturePiece(g,w.solids,'Office desk',x,z,[width>3?.56:.78,.57,.70],()=>{box(g,x,1.14,z,width,.27,depth,C.wood);box(g,x,1.26,z,width+.1,.08,depth+.1,0x815434);for(const side of [-1,1]){box(g,x+side*(width/2-.55),.52,z,1.02,1.1,depth-.15,0x6b452b);for(let j=0;j<3;j++){box(g,x+side*(width/2-.55),.3+j*.3,z-depth/2,.85,.23,.04,0x845d3c);box(g,x+side*(width/2-.55),.3+j*.3,z-depth/2-.04,.18,.035,.025,C.gold);}}box(g,x,1.32,z-.13,.75,.025,.55,0xf3eddb);box(g,x+.8,1.35,z,.5,.1,.4,0x1e2d32);deskDetails(g,x,z,width,depth,width>=4.7);solid(w,x,z,width,depth);});socket.rotation.y=rotation;socket.userData.modelFurniture.yaw=rotation;const props=new T.Group();props.position.set(x,0,z);props.rotation.y=rotation;g.add(props);desktopObjects(props,0,.87,0,(width+.1)*(width>3?.56:.78),(depth+.1)*.70);}
function cushion(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:number){const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,1,.065),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
function sofa(g:T.Group,x:number,z:number,rot=0,color=0xe0cf9e){const s=new T.Group();cushion(s,0,.55,0,2.6,.7,1,color);cushion(s,0,1.1,.44,2.6,1,.3,color);cushion(s,-1.25,.83,0,.28,.7,1.1,color);cushion(s,1.25,.83,0,.28,.7,1.1,color);for(const sx of [-.85,0,.85])cushion(s,sx,.97,-.05,.77,.15,.78,color);for(const sx of [-1,1])for(const sz of [-.35,.35])cyl(s,sx,.16,sz,.07,.32,C.wood,8);for(const sx of [-.85,0,.85])for(const sy of [1.08,1.38])ball(s,sx,sy,.255,.045,0xc4b182);box(s,0,.29,0,2.5,.10,.88,C.wood);for(const sx of [-.88,.88]){const pillow=cushion(s,sx,1.14,.13,.43,.46,.17,0xeee5ce);pillow.rotation.z=sx*.17;pillow.rotation.x=-.12;}s.position.set(x,0,z);s.rotation.y=rot;furniturePiece(g,[],'Upholstered sofa',x,z,[.78,.44,.78],()=>g.add(s));}
const plant=pottedPalm;
function chandelier(g:T.Group,x:number,z:number){cyl(g,x,4.15,z,.055,1.2,C.gold,8);const ring=new T.Mesh(new T.TorusGeometry(.9,.06,6,12),mat(C.gold));ring.rotation.x=Math.PI/2;ring.position.set(x,3.8,z);g.add(ring);for(let i=0;i<8;i++){const a=i/8*Math.PI*2;cyl(g,x+Math.cos(a)*.9,3.98,z+Math.sin(a)*.9,.08,.42,0xffefbd,6);ball(g,x+Math.cos(a)*.9,3.58,z+Math.sin(a)*.9,.12,0xe9e7cc);}}
function rug(g:T.Group,x:number,z:number,rx:number,rz:number,color:number,oval=false){carpetDetail(g,x,z,rx,rz,oval);if(oval){const r=cyl(g,x,.075,z,rx,.04,C.gold,48);r.scale.z=rz/rx;const r2=cyl(g,x,.105,z,rx-.15,.025,color,48);r2.scale.z=(rz-.15)/(rx-.15);}else{box(g,x,.075,z,rx*2,.03,rz*2,C.gold);box(g,x,.097,z,rx*2-.25,.025,rz*2-.25,color).material=tapestry(color);}if(oval)for(let i=0;i<12;i++){const a=i/12*Math.PI*2;const star=ball(g,x+Math.cos(a)*rx*.78,.13,z+Math.sin(a)*rz*.78,.08,0xdfc985);star.scale.y=.1;}}
function wall(w:World,x:number,z:number,length:number,vertical:boolean,color:number,doors:number[],inward=1){
 (w.wallPlans??=[]).push({x,z,length,vertical,color,doors,inward});
}
function officeStorage(w:World,d:Destination){
 const r=d.room!,width=.58,depth=Math.min(2.8,r.d-3);
 if(depth<1.8)return;
 // Try each corner. Reject cabinets that cross a doorway or an existing desk.
 for(const side of [-1,1])for(const end of [-1,1]){
   const x=d.x+side*(r.w/2-.58),z=d.z+end*(r.d/2-depth/2-.7);
   const doors=side<0?r.doors?.west:r.doors?.east;
   if(doors?.some(v=>Math.abs(v-z)<depth/2+2))continue;
   if(w.solids.some(o=>Math.abs(x-o.x)<(width+o.w)/2+.15&&Math.abs(z-o.z)<(depth+o.d)/2+.15))continue;
   modelAssembly(w.group,x,z,{asset:'bookcase',width:depth,height:2.45,depth:width,yaw:side*Math.PI/2},()=>{box(w.group,x,1.2,z,width,2.4,depth,0x69412d);
   // Shelf openings and individually sized books face into the room.
   for(let shelf=0;shelf<3;shelf++){
     box(w.group,x-side*.32,.52+shelf*.67,z,.035,.52,depth-.18,0x343c37);
     box(w.group,x-side*.38,.24+shelf*.67,z,.17,.07,depth,0x94754e);
     for(let b=0;b<7;b++)box(w.group,x-side*.37,.48+shelf*.67,z-depth/2+.3+b*(depth-.5)/7,.15,.33+(b%3)*.04,.13,[0x647262,0x7e4b40,0x3f5968,0xb09a70][(b+shelf)%4]);
   }
   box(w.group,x,2.45,z,width+.16,.1,depth+.12,0x815434);
   });solid(w,x,z,width,depth,2.5);return;
 }
}
function furnish(w:World,d:Destination){const g=w.group,{x,z}=d,r=d.room!,{style}=r;const rx=r.w/2,rz=r.d/2;
 if(style==='oval'){w.solids.push(...buildOvalOffice(g,x,z));const seat=OVAL_SEATS.find(s=>s.kind==='president')!;w.spots.push({id:'sit-resolute',label:'Sit at the Resolute desk',kind:'seat',hipHeight:SEATED_HIP,x:x-1.5,z:z+seat.z,pose:[x+seat.x,z+seat.z,seat.rotation]});return;}
 floorFinish(g,d);
 if(d.id==='blue'){blueRoomShell(w,d);furnishStateRoom(w,d);return;}
 const north=z-rz,south=z+rz;if(!isStateRoom(d))roomDetails(g,d);
 wall(w,x,north,r.w,false,r.color,r.doors?r.doors.north??[]:[x],1);wall(w,x,south,r.w,false,r.color,r.doors?r.doors.south??[]:[x],-1);
 wall(w,x-rx,z,r.d,true,r.color,r.doors?r.doors.west??[]:[-10,0,10],1);wall(w,x+rx,z,r.d,true,r.color,r.doors?r.doors.east??[]:[-10,0,10],-1);
 if(isStateRoom(d)){furnishStateRoom(w,d);return;}
 if(d.zone==='west')corridorRoomSigns(g,d);
 if(style==='corridor'){hallDetails(g,d);
   if(d.id==='west-lobby'){
     // Blue upholstery and dark wood from the archived lobby tour; keep all four routes open.
     for(const [sx,sz,rot]of [[-10,-9.6,Math.PI],[-1.2,-8,Math.PI/2]]){sofa(g,sx,sz,rot,0x637b94);solid(w,sx,sz,Math.abs(Math.sin(rot))>.5?.858:2.106,Math.abs(Math.sin(rot))>.5?2.106:.858,.84);}
     for(const [tx,tz]of [[-11,-3.1],[-1.2,-10]]){modelAssembly(g,tx,tz,{asset:'ClassicNightstand_01',width:1,height:.82,depth:1,yaw:0},()=>{box(g,tx,.86,tz,1,.13,1,0x69412d);for(const dx of [-.35,.35])for(const dz of [-.35,.35])box(g,tx+dx,.42,tz+dz,.075,.84,.075,0x69412d);});lamp(g,tx,.93,tz);solid(w,tx,tz,1,1,1.8);}
   }
   if(d.id==='reception'){sofa(g,-14,20.8,0,0x637b94);solid(w,-14,20.8,2.106,.858,.84);}
return;}
 if(style==='small-office'){const fromNorth=!!r.doors?.south?.length,deskZ=fromNorth?z-rz+2.1:z+rz-1.8;desk(w,x,deskZ,Math.min(2.2,r.w-1.6),1,fromNorth?Math.PI:0);chair(g,x,deskZ+(fromNorth?-1.1:1.1),0x4b3b2d,fromNorth?Math.PI:0);lamp(g,x-.45,.865,deskZ);officeStorage(w,d);if(r.w>5.5&&r.d>8)chair(g,x,deskZ+(fromNorth?1.5:-1.5),0x6d766e,fromNorth?0:Math.PI);return;}
 if(style==='palm'){for(const px of [x-rx+1.4,x+rx-1.4])for(const pz of [z-rz+1.5,z+rz-1.5])plant(g,px,0,pz);bench(g,x,z-rz+1,0);return;}
 if(style==='press-offices'){for(let px=x-rx+4;px<x+rx-2;px+=5)for(const pz of [z-rz+3,z+rz-4]){desk(w,px,pz,2.6,1.2);chair(g,px,pz+1.2,0x394d57);}return;}
 if(style!=='press')chandelier(g,x,z);
 if(style==='office'){
   rug(g,x,z,rx*.7,rz*.6,0x61736d);desk(w,x,z+rz-3,Math.min(r.w-3,3.8));chair(g,x,z+rz-2.0,0x4b3b2d);lamp(g,x-.75,.865,z+rz-2.85);chair(g,x-1,z+1,0x716958,Math.PI);chair(g,x+1,z+1,0x716958,Math.PI);w.spots.push({id:'sit-'+d.id,label:'Sit at the desk',kind:'seat',hipHeight:SEATED_HIP,x:x-1.1,z:z+rz-2.0,pose:[x,z+rz-2.0,0]});plant(g,x-rx+1.2,0,z+rz-1.4);flag(g,x+rx-1.2,0,z+rz-1.2,.53);officeStorage(w,d);
 }else if(style==='meeting'||style==='dining'){
   if(d.id==='cabinet'){
    const paintings=['washington','jefferson','lincoln','adams'];
    for(const [i,cz] of [-14.25,-11.1,-4.9,-1.6].entries()){
     const mount=new T.Group();mount.position.set(x-rx+.21,0,cz);mount.rotation.y=-Math.PI/2;
     portrait(mount,paintings[i],1.13,1.5,2.78);g.add(mount);
    }
    for(const side of [-1,1]){
     const mount=new T.Group();mount.position.set(x+3.2*side,0,north+.21);mount.rotation.y=Math.PI;
     portrait(mount,side===1?'jackson':'franklin',1.17,1.54,2.78);g.add(mount);
    }
   }
   const length=Math.min(r.d-5,d.id==='cabinet'?12.6:style==='dining'?12:7);rug(g,x,z,rx*.77,rz*.78,0x778177);modelAssembly(g,x,z,{asset:length>10?'banquet_table_12m':length>7?'banquet-table':'banquet_table_6m',width:1.8,height:.75,depth:length,yaw:0},()=>{cushion(g,x,.81,z,1.8,.10,length,C.wood);for(const sz of [-length/2+1,length/2-1])box(g,x,.45,z+sz,1.3,.72,.3,C.wood);});solid(w,x,z,1.8,length,.86);const count=d.id==='cabinet'?10:Math.floor(length/1.7),spacing=(length-1.8)/Math.max(1,count-1);for(let i=0;i<count;i++)for(const side of [-1,1]){const cz=z-length/2+.9+i*spacing;chair(g,x+side*1.36,cz,0x584837,side>0?Math.PI/2:-Math.PI/2);box(g,x+side*.50,.874,cz,.48,.018,.58,0x223634);
   box(g,x+side*.50,.888,cz,.32,.008,.25,C.white);for(let row=0;row<6;row++)box(g,x+side*(.42+.03*row),.893,cz,.003,.002,.155,0x919287);
   box(g,x+side*.31,.896,cz,.012,.012,.21,0xd9b458);cyl(g,x+side*.69,.95,cz-.24,.05,.14,0xc5d0c2,8);if(d.id==='cabinet'){box(g,x+side*.47,.92,cz+.24,.25,.05,.12,0x263330);const mic=cyl(g,x+side*.39,1.05,cz+.24,.012,.23,0x263330,6);mic.rotation.z=side*.35;ball(g,x+side*.35,1.16,cz+.24,.026,0x1c242b,1);box(g,x+side*.47,.95,cz+.24,.05,.006,.026,0xb44a43);}}flag(g,x-rx+1.3,0,z+rz-1.3,.55);
 }else if(style==='press'){
   const podiumX=x-rx+3;
   box(g,podiumX,.13,z-1,4,.24,8.6,0x334b61);box(g,podiumX,.94,z-1,1,1.65,1.2,0x283b50);box(g,podiumX,1.78,z-1,1.25,.12,1.5,C.wood);solid(w,podiumX,z-1,1.25,1.5,1.9);
   box(g,x-rx+.4,2.35,z-1,.12,4.35,9,0x14375d);for(const offset of [-3.7,-1.9,1.9,3.7]){cyl(g,x-rx+.57,2.30,z-1+offset,.13,4.15,0xe9e5d8,14,.11);box(g,x-rx+.57,4.39,z-1+offset,.39,.16,.39,0xe9e5d8);}box(g,x-rx+.6,2.55,z-1,.10,3.5,3.6,0x68a6c1);const plaque=cyl(g,x-rx+.70,2.92,z-1,1.08,.05,0x24779a,48);plaque.rotation.z=Math.PI/2;plaque.scale.z=.67;textPanel(g,'THE WHITE HOUSE',x-rx+.77,2.64,z-1,1.9,.36,Math.PI/2);box(g,x-rx+.62,4.58,z-1,.3,.26,9.4,0xe9e5d8);
   for(const offset of [-3,3]){flag(g,podiumX-.9,0,z-1+offset,.62,offset>0);}
   // Seven rows of seven fixed seats. A continuous south aisle preserves the door connection.
   for(let row=0;row<7;row++)for(let col=0;col<7;col++){const px=39.2+row*1.7,pz=[-37.6,-36.35,-35.1,-32.2,-30.95,-29.7,-28.45][col];const seat=new T.Group();seat.name='Press seat '+(row*7+col+1);seat.position.set(px,0,pz);seat.rotation.y=Math.PI/2;g.add(seat);cushion(seat,0,.72,0,.68,.19,.72,0x304b70);cushion(seat,0,1.2,.31,.68,.93,.16,0x304b70);box(seat,0,.32,0,.19,.64,.38,0x39414a);for(const side of [-1,1])box(seat,side*.39,.91,0,.07,.08,.73,0x28353d);solid(w,px,pz,.82,.82,1.65);const footprint=w.solids.pop()!;g.remove(seat);furniturePiece(g,w.solids,'Press audience chair',px,pz,[.78,.65,.78],()=>{g.add(seat);w.solids.push(footprint);});}
   for(const px of [35,39,43,47,51]){box(g,px,4.25,z-1,.1,.12,10,0xd6d6ce);for(const pz of [z-4.2,z-1,z+2.2]){box(g,px,4.12,pz,1.40,.12,.90,0xd9dfdf);box(g,px,4.045,pz,1.30,.02,.8,0xfff9e8);}}textPanel(g,'THE WHITE HOUSE',45,2.65,-39.72,2.3,.44,0);
   for(const px of [36,48])openDoor(g,px,-25);openDoor(g,54,-28,Math.PI/2);
   w.spots.push({id:'briefing-lectern',label:'Address the press',kind:'lectern',x:34,z:-31,pose:[33.6,-33,-Math.PI/2]});
 }else if(style==='bedroom'){
   rug(g,x,z,rx*.7,rz*.65,0x7d7773);furniturePiece(w.group,w.solids,'Bed and nightstands',x,z+1,[.56,.50,.52],()=>{box(g,x,0.65,z+1,3.5,.75,4.4,C.wood);cushion(g,x,1.1,z+1,3.4,.25,4.2,0xf1e7cd);cushion(g,x,1.28,z+1.6,3.3,.16,2.6,0xa3afa0);box(g,x,1.8,z-1.2,3.6,1.8,.2,C.wood);for(const side of [-1,1]){cushion(g,x+side*.85,1.3,z-.5,1.2,.23,.8,C.white);cyl(g,x+side*1.75,1.5,z-1.2,.1,3,C.wood);box(g,x+side*2.7,.6,z-1,1,1.2,1,C.wood);lamp(g,x+side*2.7,1.22,z-1);}solid(w,x,z+1,3.5,4.4);});for(const side of [-1,1]){modelAssembly(g,x+side*1.52,z+.0,{asset:'ClassicNightstand_01',width:.55,height:.60,depth:.51,yaw:0},()=>{});solid(w,x+side*1.52,z,.55,.51,.71);lamp(g,x+side*1.52,.71,z);}plant(g,x-rx+1.2,0,z+rz-1.3);
  }else if(style==='kitchen'){
   // Stainless island with panelled storage, a recessed sink and a gooseneck tap.
   furniturePiece(w.group,w.solids,'Kitchen island',x,z,[.60,.48,.75],()=>{cushion(g,x,.91,z,3.35,1.72,3.8,0xb8bfc0);box(g,x,1.82,z,3.55,.12,4,0xdce0da);solid(w,x,z,3.6,4,1.9);
   for(const side of [-1,1])for(let dz=-1.3;dz<=1.4;dz+=.9){box(g,x+side*1.685,.94,z+dz,.03,1.45,.83,0xa5b1b3);box(g,x+side*1.72,1.44,z+dz,.055,.055,.40,0x596b6e);}
   box(g,x-.65,1.888,z-.6,.85,.025,1.15,0x4b6267);box(g,x-.65,1.90,z-.6,.64,.022,.94,0x879b9b);
   const tap=new T.CatmullRomCurve3([new T.Vector3(x-.65,1.9,z+.08),new T.Vector3(x-.65,2.35,z+.08),new T.Vector3(x-.65,2.38,z-.3),new T.Vector3(x-.65,2.22,z-.4)]);g.add(new T.Mesh(new T.TubeGeometry(tap,12,.035,6,false),mat(0xa8b5b6)));
   });for(const end of [-1,1]){const cz=z+end*(rz-2.4),length=2.7;furniturePiece(g,w.solids,'Kitchen counter',x-rx+1.3,cz,[.42,.48,1],()=>{box(g,x-rx+1.3,.91,cz,1.8,1.8,length,0xd1d2c6);box(g,x-rx+1.3,1.86,cz,2,.12,length+.1,0x89989a);solid(w,x-rx+1.3,cz,2,length,1.95);for(const offset of [-.6,.6]){box(g,x-rx+2.21,.95,cz+offset,.03,1.45,1.13,0xb8bfc0);box(g,x-rx+2.24,1.43,cz+offset,.06,.05,.40,0x596b6e);cyl(g,x-rx+1.3,1.95,cz+offset,.28,.035,0x354449,20);}});}
   furniturePiece(w.group,w.solids,'Refrigerator',x+rx-1.1,z+rz-2,[.56,.54,.56],()=>{cushion(g,x+rx-1.1,1.8,z+rz-2,1.7,3.5,1.7,0xa8b5b6);box(g,x+rx-1.1,1.8,z+rz-2.87,.025,3.32,.03,0x596b6e);for(const side of [-1,1])box(g,x+rx-1.1+side*.16,1.83,z+rz-2.89,.045,.65,.055,0x596b6e);solid(w,x+rx-1.1,z+rz-2,1.7,1.7,3.6);});
   modelAssembly(g,x+rx-3,z+rz-1,{asset:'electric_stove',width:.72,height:.93,depth:.70,yaw:0},()=>{});solid(w,x+rx-3,z+rz-1,.72,.70,1.04);
   modelAssembly(g,x-.42,z-.38,{asset:'brass_pot_02',width:.34,height:.28,depth:.32,yaw:0},()=>{},1.04);
   modelAssembly(g,x+.36,z+.5,{asset:'brass_pan_01',width:.52,height:.10,depth:.31,yaw:.35},()=>{},1.04);
 }else if(style==='library'||style==='china'){
   for(const side of [-1,1]){if(!r.doors||(side<0?r.doors.west:r.doors.east)?.some(v=>Math.abs(v-z)<(r.d-5)/2+1.6))continue;const shelfCount=Math.max(1,Math.floor((r.d-5)/1.45)),shelfWidth=(r.d-5)/shelfCount;for(let section=0;section<shelfCount;section++)modelAssembly(g,x+side*(rx-.7),z-(r.d-5)/2+shelfWidth*(section+.5),{asset:'bookcase',width:shelfWidth-.025,height:2.35,depth:.65,yaw:side*Math.PI/2},()=>{});solid(w,x+side*(rx-.7),z,1.1,r.d-5);}for(const side of [-1,1]){const width=Math.min(2.4,rx-2.0);if(width>1){const sx=x+side*(rx-1.55),sz=z+rz-.55;modelAssembly(g,sx,sz,{asset:'bookcase',width,height:2.35,depth:.62,yaw:0},()=>{box(g,sx,1.3,sz,width,2.6,.62,C.wood);for(let shelf=0;shelf<4;shelf++){box(g,sx,.35+shelf*.57,sz-.34,width,.065,.12,0x94754e);for(let b=0;b<6;b++)box(g,sx-width/2+.18+b*(width-.3)/6,.57+shelf*.57,sz-.34,.14,.36,.10,[0x657262,0x8a5145,0x416174][b%3]);}});solid(w,sx,sz,width,.62,2.6);}}rug(g,x,z,rx*.55,rz*.52,0x8c7660);modelAssembly(g,x,z,{asset:'round_wooden_table_01',width:1.6,height:.74,depth:1.6,yaw:0},()=>{cyl(g,x,.80,z,.8,.10,C.wood);cyl(g,x,.43,z,.18,.74,C.wood);});solid(w,x,z,1.6,1.6,.85);chair(g,x,z+2,0x8c6e54);
 }else if(style==='flowers'){
   desk(w,x,z+2,Math.min(5,r.w-4),1.8);for(let i=0;i<5;i++){const px=x-.95+i*.475;cyl(g,px,1.02,z+2,.13,.30,0x7e9ca2,8,.25);const bouquet=new T.Group();bouquet.position.set(px,1.17,z+2);bouquet.scale.setScalar(.32);roseBed(bouquet,0,0,.8,.8);g.add(bouquet);}for(const side of [-1,1])plant(g,x+side*(rx-1.5),0,z+rz-2);
 }else if(style==='games'){
   furniturePiece(w.group,w.solids,'Billiard table',x,z,[.44,.61,.47],()=>{box(g,x,1,z,3.5,.3,6,C.wood);box(g,x,1.19,z,3.1,.1,5.6,0x477556);for(const sx of [-1,1])for(const sz of [-2,2])box(g,x+sx,.5,z+sz,.2,1,.2,C.wood);for(let i=0;i<7;i++)ball(g,x+Math.sin(i)*.75,1.33,z+Math.cos(i)*1.7,.12,[0xf4e9c9,0xc95240,0xd6aa32][i%3]);solid(w,x,z,3.5,6);});sofa(g,x-rx+2,z+2.8,-Math.PI/2);
 }else if(style==='music'){
   furniturePiece(w.group,w.solids,'Grand piano',x,z,[.52,.50,.65],()=>{box(g,x,1.2,z,3,.5,3.5,0x272c2c);box(g,x,1.45,z-1.5,2.7,.1,.7,C.white);for(let i=0;i<14;i++)box(g,x-1.2+i*.18,1.54,z-1.4,.08,.06,.25,0x1a2525);const lid=box(g,x,2,z+.3,3,.1,2.8,0x272c2c);lid.rotation.z=.2;for(const sx of [-1.2,1.2])box(g,x+sx,.6,z+1,.15,1.2,.15,0x272c2c);});chair(g,x,z-1.75,0x4d4037,Math.PI);solid(w,x,z,1.56,2.28,1.23);
 }else if(style==='ballroom'){
   for(const sz of [-10,0,10]){chandelier(g,x,z+sz);rug(g,x,z+sz,rx*.67,3.2,0xc8b890);sofa(g,x-rx+1.3,z+sz,-Math.PI/2,0xe8d8b0);}plant(g,x+rx-1.2,0,z-rz+2);plant(g,x+rx-1.2,0,z+rz-2);
 }else if(style==='hall'){
   for(const sx of [-rx+1,rx-1]){cyl(g,x+sx,2.1,z,.34,4.2,C.white,12);plant(g,x+sx,0,z+3.5);}rug(g,x,z,rx*.65,rz*.65,0xa24f48);
 }else{
   rug(g,x,z,rx*.71,rz*.62,style==='salon-oval'?0x41627a:0x867660,style==='salon-oval');modelAssembly(g,x,z,{asset:'round_wooden_table_01',width:1.4,height:.55,depth:1.4,yaw:0},()=>{cyl(g,x,.61,z,.70,.10,C.wood);cyl(g,x,.36,z,.17,.50,C.wood);});solid(w,x,z,1.4,1.4,.66);sofa(g,x-rx+1.6,z+2.8,-Math.PI/2);sofa(g,x+rx-1.6,z+2.8,Math.PI/2);w.spots.push({id:'sit-'+d.id,label:'Sit on the sofa',kind:'seat',hipHeight:SOFA_HIP,x:x-rx+2.8,z:z+1.3,pose:[x-rx+1.6,z+2.8,-Math.PI/2]});plant(g,x-rx+1.1,0,z+rz-1.3);plant(g,x+rx-1.1,0,z+rz-1.3);
 }
}
export function interior(zone:Place):World {const w:World={group:new T.Group(),solids:[],spots:[],actors:[],rings:[]};const g=w.group;g.userData.zone=zone;if(zone==='situation'){w.situationDisplays=buildSituationRoom(w);roomShadows(g);mergeStatic(g);return w;}g.userData.west=zone==='west';if(zone==='west'){for(const r of WEST_FOOTPRINT){box(g,r.x,-.15,r.z,r.w,.3,r.d,0xcfbf98);circulationFloor(g,r.x,r.z,r.w,r.d);}}else box(g,0,-.15,0,60,.3,40,0xcfbf98);if(zone!=='west')floorFinish(g,{id:'residence-circulation',name:'Corridor',zone,x:0,z:0,description:'',room:{w:60,d:40,color:0xe4dfcf,style:'hall'}},.015);for(const d of destinations.filter(d=>d.zone===zone&&d.room))furnish(w,d);
 if(zone==='west'){const landing=new T.Group();landing.position.set(-15.3,0,7);landing.name='Situation Room lower-level access';g.add(landing);for(let i=0;i<4;i++)box(landing,-.6+i*.4,.05+i*.075,0,.4,.1+i*.15,1.35,0xc9c1ad);textPanel(g,'SITUATION ROOM  ↓',-16.6,2.2,7,1.5,.22,Math.PI/2);ring(w,{id:'to-situation',label:'Situation Room · West Wing lower level',kind:'door',x:-15.3,z:7,target:'situation'});openDoor(g,-5.5,-22,Math.PI);openDoor(g,96,-23,Math.PI/2);ring(w,{id:'exit-west',label:'Exit to the portrait gallery and Rose Garden',kind:'door',x:44,z:-18.5,zone:'grounds',spawn:[...GARDEN_EXIT]});ring(w,{id:'residence-west',label:'Palm Room: enter the residence',kind:'door',x:93,z:-23,zone:'ground',spawn:[-26,0]});ring(w,{id:'exit-west-north',label:'North lobby entrance',kind:'door',x:-5.5,z:-20,zone:'grounds',spawn:[-89,-24.5]});}
 else {if(zone==='ground'){ring(w,{id:'residence-exit',label:'Exit to the South Lawn',kind:'door',x:0,z:16.2,target:'south'});openDoor(g,0,18);}if(zone==='state'){ring(w,{id:'residence-exit',label:'Exit to the North Lawn',kind:'door',x:0,z:-11.5,target:'north'});openDoor(g,0,-13,Math.PI);}const order:Place[]=['ground','state','second','third'];const index=order.indexOf(zone);if(index<3)ring(w,{id:'stairs-up',label:`Up to the ${floors.find(f=>f.id===order[index+1])?.label}`,kind:'door',x:9,z:zone==='state'?-8:0,zone:order[index+1],spawn:[5,0]});if(index>0)ring(w,{id:'stairs-down',label:`Down to the ${floors.find(f=>f.id===order[index-1])?.label}`,kind:'door',x:-9,z:zone==='state'?-8:0,zone:order[index-1],spawn:[-5,0]});if(zone==='ground')ring(w,{id:'to-west',label:'Palm Room and West Wing',kind:'door',x:-27,z:0,zone:'west',spawn:[91,-23]});for(const x of [-9,9]){for(let step=0;step<5;step++)box(g,x-1+step*.45,.06+step*.08,zone==='state'?-9.6:-1.6,.4,.1+step*.16,1.8,0xdbcbaa);}}
 // Continuous outer shell closes the exposed ends of circulation areas.
 if(zone==='west'){
  for(const [x,z,len,vertical,doors,inward]of [
   [-27,1.5,47,true,[],1],[-4.5,-22,45,false,[-5.5],1],[18,-31,18,true,[],1],
   [57,-40,78,false,[],1],[96,-28.5,23,true,[-23],-1],[31,4,42,true,[], -1],[2,25,58,false,[],-1]
  ] as [number,number,number,boolean,number[],number][])wall(w,x,z,len,vertical,0xe8e3d8,doors,inward);
  for(const [x,z]of [[-15.3,-6],[-15.3,4],[-15.3,10],[3,10],[11,10],[17,4],[17,-5],[17,-14],[23,-30],[29,-30],[43,-21],[58,-21],[73,-21]])ceilingFixture(g,x,z);
 }else{
  wall(w,0,-19,58,false,0xe4dfcf,[],1);wall(w,0,19,58,false,0xe4dfcf,zone==='ground'?[0]:[],-1);
  wall(w,-29,0,38,true,0xe4dfcf,zone==='ground'?[0]:[],1);wall(w,29,0,38,true,0xe4dfcf,[],-1);
  for(const x of (zone==='state'?[-8,0,8]:[-24,-16,0,16,24]))ceilingFixture(g,x,0);
 }
 assembleWalls(w,w.wallPlans??[]);referenceDetails(w,zone);
 if(zone==='west')for(const r of WEST_FOOTPRINT)ceiling(g,r.x,r.z,r.w,r.d,r.d===47?{x:22,z:15.6,rx:8,rz:8.6}:undefined);else ceiling(g,0,0,60,40);
 // Generic chairs and sofas used to be visual-only. Register their resized, rotated bounds too.
 g.updateMatrixWorld(true);g.traverse(o=>{const f=o.userData.furniture;if(!f||!['Armchair','Upholstered sofa'].includes(f.name))return;const p=o.getWorldPosition(new T.Vector3()),existing=w.solids.find(s=>Math.abs(s.x-p.x)<.08&&Math.abs(s.z-p.z)<.08),shape={x:p.x,z:p.z,w:f.width,d:f.depth,height:f.base+f.height+.03};if(existing)Object.assign(existing,shape);else w.solids.push(shape);});
 for(const spot of w.spots)if(spot.kind==='seat'&&spot.pose){const own=w.solids.find(o=>Math.abs(o.x-spot.pose![0])<.08&&Math.abs(o.z-spot.pose![1])<.08);if(own)own.seatId=spot.id;const forward=spot.id==='sit-resolute'?.14:.06;spot.pose[0]-=Math.sin(spot.pose[2])*forward;spot.pose[1]-=Math.cos(spot.pose[2])*forward;}
 roomShadows(g);mergeStatic(g);return w;}
