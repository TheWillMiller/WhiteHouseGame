import * as T from 'three';
import {material} from './visuals';
import {wallPanels} from './room-finishes';
import {corridorFace} from './interior-details';
export type WallPlan={x:number;z:number;length:number;vertical:boolean;color:number;doors:number[];inward:number};
type World={group:T.Group;solids:{x:number;z:number;w:number;d:number;height?:number}[];cameraOnly?:{x:number;z:number;w:number;d:number;height:number;y:number}[]};

/** Assemble a shared partition once, unioning door openings before either face is finished. */
export function assembleWalls(world:World,plans:WallPlan[]){
 const lines=new Map<string,WallPlan[]>();
 for(const p of plans){const key=(p.vertical?'x':'z')+':'+(p.vertical?p.x:p.z).toFixed(3);const list=lines.get(key)??[];list.push(p);lines.set(key,list);}
 const mesh=(x:number,y:number,z:number,w:number,h:number,d:number)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material(0xe9e2cd));m.position.set(x,y,z);m.userData.cameraBlocker=true;world.group.add(m);return m;};
 for(const rows of lines.values()){
  const vertical=rows[0].vertical,line=vertical?rows[0].x:rows[0].z;
  const ranges=rows.map(p=>{const center=vertical?p.z:p.x;return {p,a:center-p.length/2,b:center+p.length/2};});
  const doors=[...new Set(ranges.flatMap(({p,a,b})=>p.doors.filter(d=>d>a+1.2&&d<b-1.2)))].sort((a,b)=>a-b);
  const openings:{a:number;b:number}[]=[];
  for(const door of doors){const a=door-1.6,b=door+1.6,last=openings.at(-1);if(last&&a<=last.b+.001)last.b=Math.max(last.b,b);else openings.push({a,b});}
  const cuts=[...new Set([...ranges.flatMap(r=>[r.a,r.b]),...openings.flatMap(d=>[d.a,d.b])])].sort((a,b)=>a-b);
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],mid=(a+b)/2,owners=ranges.filter(r=>mid>r.a-1e-6&&mid<r.b+1e-6);
   if(!owners.length||openings.some(d=>mid>d.a&&mid<d.b))continue;
   const x=vertical?line:mid,z=vertical?mid:line,len=b-a;
   mesh(x,2.3,z,vertical?.22:len+.002,4.6,vertical?len+.002:.22);
   world.solids.push({x,z,w:vertical?.22:len,d:vertical?len:.22,height:4.6});
   const faces=new Set<number>();for(const {p}of owners){if(faces.has(p.inward))continue;faces.add(p.inward);wallPanels(world.group,x,z,len,vertical,p.inward,p.color);if(world.group.userData.west)corridorFace(world.group,x,z,len,vertical,p.inward);}
  }
  for(const {a,b} of openings){const d=(a+b)/2,width=b-a,x=vertical?line:d,z=vertical?d:line;
   mesh(x,4.1,z,vertical?.25:width,1,vertical?width:.25);
   (world.cameraOnly??=[]).push({x,z,w:vertical?.4:width,d:vertical?width:.4,height:1,y:3.6});
   for(const edge of [a,b]){const jamb=mesh(vertical?line:edge,1.8,vertical?edge:line,vertical?.34:.10,3.6,vertical?.10:.34);jamb.name='Continuous doorway jamb';}
  }
 }
}
