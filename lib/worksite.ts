import * as T from 'three';
import {material} from './visuals';
export type Worksite={update:(dt:number)=>void;signal:()=>string;phase:()=>string};
function block(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:number){const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
export function buildWorksite(g:T.Group,solids:{x:number;z:number;w:number;d:number;height?:number}[]):Worksite{
 eastBays(g,solids);skyline(g);
 const crane=new T.Group();crane.position.set(106,0,-8);crane.name='Working tower crane';g.add(crane);
 for(const x of [-.7,.7])for(const z of [-.7,.7])block(crane,x,16,z,.22,32,.22,0xd4a03b);
 for(let y=1;y<32;y+=2){for(const z of [-.7,.7]){block(crane,0,y,z,1.6,.15,.15,0xe0aa37);const brace=block(crane,0,y+.8,z,1.9,.12,.12,0xd4a03b);brace.rotation.z=.87;}}
 const jib=new T.Group();jib.position.y=31.3;crane.add(jib);block(jib,-8,0,0,32,.4,1.4,0xe4b548);block(jib,4,-1,0,4,2.1,2.7,0x56676a);block(jib,-2,-1,0,2,1.8,1.7,0xc8952f);block(jib,-2,-.9,-.9,1.65,1.1,.08,0x456473);
 const carriage=new T.Group();jib.add(carriage);const cable=block(carriage,0,-8,0,.045,16,.045,0x3d4140),load=new T.Group();carriage.add(load);block(load,0,0,0,.65,.35,.65,0xe5b443);
 for(const s of [-1,1]){const sling=block(load,s*1.1,-1,0,.055,2.2,.055,0x565b59);sling.rotation.z=-s*.8;}block(load,0,-1.8,0,7,.32,.45,0x737e80);block(load,0,-1.58,0,7,.08,.75,0x899598);block(load,0,-2.02,0,7,.08,.75,0x899598);
 const digger=new T.Group();digger.position.set(106,0,48);digger.name='Working excavator';g.add(digger);
 for(const side of [-1,1]){block(digger,side*1.2,.5,0,.75,.9,4,0x35403e);for(let z=-1.6;z<2;z+=.4)block(digger,side*1.2,.95,z,.79,.08,.18,0x59625b);}
 const upper=new T.Group();upper.position.y=1.2;digger.add(upper);block(upper,0,.35,0,2.6,.7,3,0xe3ac3e);block(upper,-.55,1.5,-.5,1.25,1.8,1.7,0xe2b044);block(upper,-.55,1.6,.37,1.04,1.25,.04,0x375963);
 const boom=new T.Group();boom.position.set(.55,.9,.8);upper.add(boom);block(boom,0,1.8,0,.42,3.6,.48,0xdfaa3b);const stick=new T.Group();stick.position.y=3.45;boom.add(stick);block(stick,0,1.5,0,.32,3,.36,0xe6b344);const bucket=new T.Group();bucket.position.y=2.85;stick.add(bucket);block(bucket,0,.18,.3,1.6,.4,1,0x5b625b);for(const x of [-.6,-.2,.2,.6])block(bucket,x,.13,.95,.12,.18,.45,0xa6a394);
 // Keep only articulated assemblies out of static merging. No duplicate character/texture downloads.
 jib.traverse(o=>o.userData.dynamic=true);upper.traverse(o=>o.userData.dynamic=true);
 let time=0;
 const phase=()=>{const t=time%24;return t<8?'Lifting structural steel':t<16?'Crane slewing to the frame':'Lowering the next beam';};
 const update=(dt:number)=>{time+=dt;const t=time%24,raise=t<8?t/8:t<16?1:1-(t-16)/8,ease=raise*raise*(3-2*raise);jib.rotation.y=.12+Math.sin(time*Math.PI/24)*.2;carriage.position.x=-16-Math.sin(time*Math.PI/24)*3;const length=22-ease*11;cable.scale.y=length/16;cable.position.y=-length/2;load.position.y=-length;load.rotation.y=Math.sin(time*.5)*.05;upper.rotation.y=.25+Math.sin(time*.22)*.28;boom.rotation.x=1.05+Math.sin(time*.7)*.22;stick.rotation.x=1.45+Math.sin(time*.7+.8)*.45;bucket.rotation.x=.4+Math.sin(time*.7+1.3)*.35;};
 update(0);return{update,phase,signal(){time=0;return 'Lift signaled. Watch the crane raise, slew and lower the steel beam.';}};
}
// The lawn-facing side of the connecting structure is in shadow behind
// the exposed columns. All fixed parts merge into the estate batches.
function eastBays(g:T.Group,solids:{x:number;z:number;w:number;d:number;height?:number}[]){
 const concrete=0xb4b6b0,blue=0x346593,dark=0x3d4547,trim=0xd2d1ca;
 block(g,41,12.07,-27.3,31.9,.33,14.6,concrete);
 block(g,41,11.8,-20.1,31.9,.3,.5,trim);
 block(g,41,8.14,-32.8,31.9,6.75,.25,dark);
 block(g,41,4.87,-20.1,31.9,.26,.46,trim);
 for(let x=26;x<56;x+=2){
  block(g,x,12.76,-20,.06,1.25,.06,dark);
  block(g,x,5.37,-19.96,.06,1.05,.06,dark);
  if((x-26)%8!==0){
   block(g,x,8.25,-20.2,.135,6.85,.19,concrete);
   block(g,x,11.63,-25,.15,.33,9.6,dark);
  }
 }
 for(const [x,len] of [[29,7.6],[43,18],[54,4]]){
  block(g,x,12.68,-20.04,len,.79,.042,blue);
  block(g,x,13.19,-20.04,len,.044,.05,trim);
  block(g,x,5.32,-20.02,len,.67,.044,blue);
 }
 // Temporary hoarding, with recessed panels and returns at each end.
 for(let i=0;i<11;i++){
  const x=27+i*2.6;
  block(g,x,1.17,-17.65,2.62,2.34,.11,0xb8bab5);
  block(g,x,1.19,-17.56,2.23,1.71,.095,trim);
  block(g,x-1.28,1.25,-17.55,.16,2.5,.22,trim);
 }
 block(g,40,2.36,-17.6,28.7,.12,.22,trim);
 solids.push({x:40,z:-17.6,w:28.7,d:.28,height:2.5});
 // A stowed mobile lift behind the barrier, separate from the working crane.
 const ochre=0xd99432,black=0x303337;
 block(g,51,1.74,-19.04,5.65,1.28,2.1,ochre);
 block(g,52.7,2.92,-19,1.82,1.24,1.88,ochre);
 block(g,52.88,3.16,-18.02,1.41,.71,.1,0x2d4148);
 const arm=(x:number,y:number,l:number,h:number,col:number,z=-19.25)=>{
  const part=block(g,x,y,z,l,h,.59,col);
  part.rotation.z=-1.16;
 };
 arm(49.5,6.89,10,.97,ochre);
 arm(47.02,12.57,3,.64,black);
 arm(49.58,6.44,7,.18,trim,-18.75);
 block(g,46.35,13.88,-19.25,.72,.67,.88,ochre);
 solids.push({x:51,z:-19,w:5.7,d:2.05,height:3.54});
}

// Distant brick rooflines rise behind the trees beyond the playable estate.
function skyline(g:T.Group){
 const city=new T.Group();city.name='Distant rooflines';city.userData.mapExclude=true;
 const body=new T.MeshStandardMaterial({color:0x79423b,roughness:.9,fog:false});
 body.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 street;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nstreet=position;');
  shader.fragmentShader='varying vec3 street;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 cell=vec2(street.x+street.z,street.y)/vec2(3.,4.);
   vec2 bay=abs(fract(cell)-.5);
   float pane=(1.-step(.209,bay.x))*(1.-step(.32,bay.y));
   vec3 glass=mix(vec3(.015,.025,.038),vec3(.046,.078,.104),fract(dot(floor(cell),vec2(.13,.34))));
   diffuseColor.rgb=mix(diffuseColor.rgb,glass,pane);
   diffuseColor.rgb*=1.-.27*step(.465,bay.y);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.25,.28),.16);`);
 };
 for(const [x,z,w,h] of [[-125,-148,51,25],[-94,-156,21,22],[103,-158,56,24]]){
  const facade=new T.Mesh(new T.BoxGeometry(w,h,22),body);facade.position.set(x,h*.5,z);city.add(facade);
  block(city,x,h+.31,z,w+.4,.62,22.5,0x545759);
  block(city,x-5,h+1.28,z,w*.6,1.49,16,0x505253);
 }
 g.add(city);
}
