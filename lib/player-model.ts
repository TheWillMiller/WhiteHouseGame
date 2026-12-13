import {dressActor} from './wardrobe';
import * as T from 'three';
import {synchronizeSkin} from './skinning';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

export const TRUMP_MODEL_FILE='models/trump-detailed-v4.glb';
export function playerModelUrl(pathname:string){return(pathname==='/trumpgame'||pathname.startsWith('/trumpgame/')?'/trumpgame/':'/')+TRUMP_MODEL_FILE;}
export type Emote='dance'|'ymca'|'victory'|'backflip';
export type Locomotion='walk'|'stroll'|'run'|'sprint';
export type PoseOptions={hipHeight?:number;standingOffset?:number};
export type PlayerModel={object:T.Group;animate:(distance:number,dt:number,airborne:boolean,mode?:Locomotion)=>void;emote:(name:Emote|null)=>void;pose:(name:'sit'|'drive'|'briefing'|'flight'|null,options?:PoseOptions)=>void;dispose:()=>void};

export function createAnimatedPlayer(scene:T.Group,clips:T.AnimationClip[]):PlayerModel{
  const object=new T.Group();object.name='Animated Meshy Trump';object.add(scene);
  const meshes:T.SkinnedMesh[]=[];
  scene.traverse(o=>{if(o instanceof T.SkinnedMesh){meshes.push(o);synchronizeSkin(o);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
  if(!meshes.length)throw Error('Trump export has no skinned mesh');
  // Keep the supplied skeleton and inverse bind matrices intact.
  const bounds=new T.Box3();for(const mesh of meshes){mesh.geometry.computeBoundingBox();bounds.union(mesh.geometry.boundingBox!);}
  const scale=3/(bounds.max.y-bounds.min.y);if(!Number.isFinite(scale)||scale<=0)throw Error('Invalid character bounds');
  scene.scale.setScalar(scale);scene.position.y=-bounds.min.y*scale;object.rotation.y=Math.PI;
  dressActor(object,'trump');
  const mixer=new T.AnimationMixer(scene),actions=new Map<string,T.AnimationAction>();
  const walking=clips.find(c=>c.name==='walk');if(!walking)throw Error('Missing walking clip');
  // Average opposite phases of the walk, cancelling the stride and arm swing.
  // This avoids holding a hunched, anticipatory frame from a gesture animation.
  const idle=new T.AnimationClip('idle',3,walking.tracks.map(track=>{
    const t=track.clone(),n=t.getValueSize(),interpolant=n===4?new T.QuaternionLinearInterpolant(track.times,track.values,n):new T.LinearInterpolant(track.times,track.values,n);
    const a=Array.from(interpolant.evaluate(.05) as ArrayLike<number>),b=Array.from(interpolant.evaluate(.05+walking.duration/2) as ArrayLike<number>);
    let value=a.map((v,i)=>(v+b[i])/2);
    if(n===4)value=new T.Quaternion().fromArray(a).slerp(new T.Quaternion().fromArray(b),.5).normalize().toArray();
    const boneName=track.name.split('.')[0],bone=scene.getObjectByName(boneName);
    if(bone&&/^(Hips|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg|LeftFoot|RightFoot|LeftToeBase|RightToeBase)$/.test(boneName)){
      if(track.name.endsWith('.quaternion'))value=bone.quaternion.toArray();
      if(track.name.endsWith('.position'))value=bone.position.toArray();
    }
    t.times=new Float32Array([0,1.5,3]);t.values=new Float32Array([...value,...value,...value]);
    if(track.name==='Hips.position')t.values[n+1]+=.003;
    return t;
  }));
  for(const clip of [...clips,idle]){const a=mixer.clipAction(clip);if(clip.name==='victory'||clip.name==='backflip'){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;}a.setEffectiveWeight(0).play();actions.set(clip.name,a);}
  for(const key of ['walk','stroll','run','sprint','dance','ymca','victory','backflip'])if(!actions.has(key))throw Error('Missing animation '+key);
  let current='idle',gesture:Emote|null=null,gestureTime=0,posed:'sit'|'drive'|'briefing'|'flight'|null=null,poseTime=0;
  const bones=new Map<string,T.Object3D>();scene.traverse(o=>{if(o instanceof T.Bone)bones.set(o.name,o);});
  let unposed:{bone:T.Object3D;rotation:T.Quaternion}[]=[];
  const restorePose=()=>{for(const {bone,rotation}of unposed)bone.quaternion.copy(rotation);unposed=[];};
  // Aim the exported skeleton's local +Y bone axes in model space, preserving its bind matrices.
  const aim=(name:string,direction:T.Vector3)=>{const bone=bones.get(name);if(!bone?.parent)return;object.updateMatrixWorld(true);const worldDirection=direction.clone().applyQuaternion(scene.getWorldQuaternion(new T.Quaternion()));const rotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),worldDirection.normalize());bone.quaternion.copy(bone.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(rotation));};
  let poseOptions:PoseOptions={};
  const pose=(name:'sit'|'drive'|'briefing'|'flight'|null,options:PoseOptions={})=>{restorePose();posed=name;poseOptions=options;poseTime=0;gesture=null;object.position.y=0;};
  actions.get('idle')!.setEffectiveWeight(1);mixer.update(0);
  function select(name:string){if(current===name)return;const next=actions.get(name)!,weight=next.getEffectiveWeight();next.reset().play();next.setEffectiveWeight(weight);current=name;}
  const emote=(name:Emote|null)=>{gesture=name;gestureTime=0;if(name){select(name);actions.get(name)!.reset().play();}};
  const animate=(distance:number,dt:number,airborne:boolean,mode:Locomotion='walk')=>{
    restorePose();
    const moving=distance>.0001;
    if(moving||airborne){gesture=null;posed=null;object.position.y=0;}
    if(gesture){gestureTime+=dt;const duration=actions.get(gesture)!.getClip().duration;if((gesture==='victory'||gesture==='backflip')&&gestureTime>=duration)gesture=null;}
    // Normal jumping uses a bent-leg running pose while game physics owns height.
    const desired=airborne?'run':gesture??(moving?(mode==='stroll'?'walk':mode):'idle');select(desired);
    for(const [name,action] of actions){action.setEffectiveWeight(T.MathUtils.damp(action.getEffectiveWeight(),name===desired?1:0,14,dt));action.setEffectiveTimeScale(1);}
    const selected=actions.get(desired)!;
    if(airborne){selected.setEffectiveTimeScale(.35);}
    if(moving&&!airborne){const nominal={walk:3.2,stroll:3.2,run:6.5,sprint:9}[mode];selected.setEffectiveTimeScale(T.MathUtils.clamp(distance/Math.max(dt,.001)/nominal,.2,1.5));}
    mixer.update(dt);
    if(posed){unposed=[...bones.values()].map(bone=>({bone,rotation:bone.quaternion.clone()}));poseTime+=dt;const scaleY=object.parent?.getWorldScale(new T.Vector3()).y??1;object.position.y=posed==='briefing'?(poseOptions.standingOffset??.25)/scaleY:0;object.updateMatrixWorld(true);
      const feet=['LeftFoot','RightFoot'].map(name=>bones.get(name)!.getWorldQuaternion(new T.Quaternion()));
      if(posed==='flight'){
        for(const [i,side]of ['Left','Right'].entries()){aim(side+'Arm',new T.Vector3(i===0?.25:-.25,-1,.12));aim(side+'ForeArm',new T.Vector3(0,-.5,.7));aim(side+'UpLeg',new T.Vector3(i===0?.08:-.08,-1,.08));aim(side+'Leg',new T.Vector3(0,-1,-.14));}
      }else if(posed==='sit'||posed==='drive'){
        const hip=object.worldToLocal(bones.get('LeftUpLeg')!.getWorldPosition(new T.Vector3()));object.position.y=(poseOptions.hipHeight===undefined?.96:poseOptions.hipHeight/scaleY)-hip.y;
        for(const [i,side] of ['Left','Right'].entries()){
          // Preserve leg lengths: slope the thigh down to the seated knee height
          // rather than raising both feet when a higher cushion lifts the pelvis.
          const upper=bones.get(side+'UpLeg')!,lower=bones.get(side+'Leg')!;
          object.updateMatrixWorld(true);
          const thigh=upper.getWorldPosition(new T.Vector3()).distanceTo(lower.getWorldPosition(new T.Vector3()));
          const drop=posed==='sit'?T.MathUtils.clamp((poseOptions.hipHeight??.64)-.64,0,thigh*.55):0;
          const reach=Math.sqrt(thigh*thigh-drop*drop);
          aim(side+'UpLeg',new T.Vector3((i===0?.09:-.09)*reach,-drop,reach));aim(side+'Leg',new T.Vector3(0,-1,.07));
          const foot=bones.get(side+'Foot')!;object.updateMatrixWorld(true);foot.quaternion.copy(foot.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(feet[i]));
          aim(side+'Arm',new T.Vector3(i===0?.12:-.12,-1,posed==='drive'?.9:.14));aim(side+'ForeArm',new T.Vector3(0,posed==='drive'?-.2:-.15,1));
        }
      }else{
        aim('RightArm',new T.Vector3(-.2,-1,.18));aim('RightForeArm',new T.Vector3(-.12,.2+Math.sin(poseTime*1.9)*.15,1));
      }
    }
  };
  return {object,animate,emote,pose,dispose(){
    mixer.stopAllAction();mixer.uncacheRoot(scene);
    const geos=new Set<T.BufferGeometry>(),mats=new Set<T.Material>(),textures=new Set<T.Texture>(),skeletons=new Set<T.Skeleton>();
    scene.traverse(o=>{if(o instanceof T.Mesh){geos.add(o.geometry);if(o instanceof T.SkinnedMesh)skeletons.add(o.skeleton);for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const value of Object.values(m))if(value instanceof T.Texture)textures.add(value);}}});
    geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());skeletons.forEach(s=>s.dispose());textures.forEach(t=>{t.dispose();(t.image as {close?:()=>void}|undefined)?.close?.();});
  }};
}
export async function loadPlayerModel(url:string){const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);return createAnimatedPlayer(gltf.scene,gltf.animations);}
