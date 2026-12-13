import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {CartMotor} from './locomotion';
import {disposeResidence} from './residence-model';

/** Conservative floor-to-roof contact span; relative heights also work on raised terrain. */
export const CART_CONTACT_HEIGHT=2.25;
export function cartContactOverlap(a:T.Vector3,b:T.Vector3){return Math.abs(a.y-b.y)<CART_CONTACT_HEIGHT;}

export class GolfCart {
  object:T.Group;motor=new CartMotor();driving=false;private wheels:{node:T.Object3D;front:boolean}[]=[];
  private roll=0;private reflection:T.WebGLRenderTarget|null=null;
  constructor(scene:T.Group,renderer?:T.WebGLRenderer){
    this.object=scene;scene.position.set(5,0,35);scene.rotation.y=0;
    if(renderer){const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();this.reflection=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();}
    scene.traverse(o=>{o.userData.dynamic=true;if(o.name.startsWith('wheel-'))this.wheels.push({node:o,front:o.name.startsWith('wheel-f')});if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial&&this.reflection){m.envMap=this.reflection.texture;m.envMapIntensity=1.1;}}});
  }
  /** Both player and cabinet use the asset's seat anchor, in metres. */
  driverPosition(){const [x,y,z]=cartDriverSeat(this.object);return this.local(x,y-.608,z);}
  local(x:number,y:number,z:number){return new T.Vector3(x,y,z).applyEuler(this.object.rotation).add(this.object.position);}
  contains(x:number,z:number,radius=.24){const p=new T.Vector3(x,0,z).sub(this.object.position).applyAxisAngle(new T.Vector3(0,1,0),this.motor.heading);return Math.abs(p.x)<.86+radius&&p.z>-1.45-radius&&p.z<1.5+radius;}
  /** The same swept footprint is used by driving and external contact displacement. */
  canOccupy(x:number,z:number,blocked:(x:number,z:number)=>boolean,heading=this.motor.heading){const c=Math.cos(heading),s=Math.sin(heading);for(const dx of [-.82,0,.82])for(const dz of [-1.42,-.7,0,.7,1.45])if(blocked(x+dx*c-dz*s,z+dx*s+dz*c))return false;return true;}
  placeOnCourse(p:T.Vector3,heading:number,distance:number){this.object.position.copy(p);this.motor.heading=heading;this.object.rotation.y=-heading;this.roll-=distance/(this.object.userData.wheelRadius??.246);for(const {node,front}of this.wheels)node.rotation.set(this.roll,front?-.10:0,0,'YXZ');}
  update(dt:number,throttle:number,steer:number,brake:boolean,blocked:(x:number,z:number)=>boolean){
    const steps=Math.max(1,Math.ceil(dt/(1/90))),h=dt/steps;
    for(let i=0;i<steps;i++){
      const old=this.motor.heading,delta=this.motor.step(throttle,steer,brake,h),next=this.object.position.clone().add(new T.Vector3(delta.x,0,delta.z));
      // Sweep a closely spaced footprint, so a narrow post cannot pass between corner tests.
      const hit=!this.canOccupy(next.x,next.z,blocked);
      if(hit){this.motor.heading=old;this.motor.speed=0;}else{this.object.position.copy(next);this.roll-=this.motor.speed*h/(this.object.userData.wheelRadius??.246);}
    }
    this.object.rotation.y=-this.motor.heading;
    for(const {node,front}of this.wheels){node.rotation.set(this.roll,front?-this.motor.steer*.45:0,0,'YXZ');}
  }
  dispose(){this.object.parent?.remove(this.object);disposeResidence(this.object);this.reflection?.dispose();}
}
export function cartDriverSeat(object:T.Group):[number,number,number]{return object.userData.driverSeat??[-.27,.78,.12];}
export async function loadGolfCart(pathname:string,renderer:T.WebGLRenderer){const base=pathname==='/trumpgame'||pathname.startsWith('/trumpgame/')?'/trumpgame/':'/';const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(base+'models/presidential-golf-cart-v2.glb');return new GolfCart(gltf.scene,renderer);}
