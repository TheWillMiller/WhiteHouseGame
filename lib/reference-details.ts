import * as T from 'three';
import {material} from './visuals';
import {BLUE_ROOM} from './residence-layout';
type World={group:T.Group;solids:{x:number;z:number;w:number;d:number;height?:number}[]};
const box=(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:number)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(color));m.position.set(x,y,z);m.receiveShadow=true;g.add(m);return m;};
/** Public September 2026 photos. Decorative details stay out of circulation. */
export function referenceDetails(w:World,zone:string){
 const g=w.group;
 if(zone==='grounds'){
  const n=128,data=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const seam=(x+y)%64<2||(x-y+128)%64<2,base=seam?128:((Math.floor((x+y)/64)+Math.floor((x-y+128)/64))%2?166:181);for(let c=0;c<3;c++)data[(y*n+x)*4+c]=base+(c===0?4:0);data[(y*n+x)*4+3]=255;}
  const tx=new T.DataTexture(data,n,n);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.repeat.set(24,1.3);tx.needsUpdate=true;
  const floor=new T.Mesh(new T.PlaneGeometry(34.4,1.67),new T.MeshStandardMaterial({map:tx,roughness:.48}));floor.name='Colonnade diagonal paving inside dark granite border';floor.rotation.x=-Math.PI/2;floor.position.set(-47.05,.190,-20.7);g.add(floor);
  // Rounded masses behind the roses; the central connection remains open.
  const shrubGeo=new T.SphereGeometry(1,12,8),shrubs=new T.InstancedMesh(shrubGeo,material(0x3d5731),20),dummy=new T.Object3D();shrubs.userData.dynamic=true;let count=0;
  for(let x=-56;x<=-31;x+=1.3){if(Math.abs(x+43.5)<2.6)continue;dummy.position.set(x,.53,-14.4);dummy.scale.set(.85,.6,.85);dummy.updateMatrix();shrubs.setMatrixAt(count++,dummy.matrix);w.solids.push({x,z:-14.4,w:1.25,d:1.25,height:1.1});}shrubs.count=count;shrubs.name='Rose Garden clipped boxwood border';shrubs.receiveShadow=true;g.add(shrubs);
 }
 if(zone==='ground'){
  // Repeated groin vaults: two crossing barrel profiles, with continuous bay edges.
  for(let center=-24;center<=24;center+=6){const vertices:number[]=[];const point=(i:number,j:number)=>{const u=i/12*2-1,v=j/16*2-1;return [center+u*3,3.28+1.18*Math.min(Math.sqrt(Math.max(0,1-u*u)),Math.sqrt(Math.max(0,1-v*v))),v*3.7];};for(let i=0;i<12;i++)for(let j=0;j<16;j++)for(const [a,b]of [[i,j],[i+1,j],[i,j+1],[i+1,j],[i+1,j+1],[i,j+1]])vertices.push(...point(a,b));const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();const mat=material(0xece7dc).clone();mat.side=T.DoubleSide;const vault=new T.Mesh(geo,mat);vault.name='Ground floor groin vault';vault.receiveShadow=true;g.add(vault);}
 }
 if(zone==='state'){
  // Narrow blue-and-gold frieze follows the oval instead of crossing its doorways.
  const rx=BLUE_ROOM.w/2,rz=BLUE_ROOM.d/2;
  for(let i=0;i<112;i++){const a=i*Math.PI*2/112,x=Math.cos(a)*(rx-.20),z=BLUE_ROOM.z+Math.sin(a)*(rz-.20),detail=new T.Group();detail.position.set(x,0,z);detail.rotation.y=Math.atan2(-x/rx**2,-(z-BLUE_ROOM.z)/rz**2);g.add(detail);box(detail,0,4.24,0,.43,.15,.022,0x34546e);box(detail,0,4.34,0,.43,.025,.03,0xc3a255);box(detail,0,4.14,0,.43,.025,.03,0xc3a255);}
 }
}
