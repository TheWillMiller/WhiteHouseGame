import * as T from 'three';
export type Footprint={x:number;z:number;w:number;d:number;height?:number;y?:number;seatId?:string};
type Obstacle={mesh:T.Mesh;box:Footprint;ovalWall:boolean};
const CELL_SIZE=16, CAMERA_REACH=10;
export class CameraObstacles {
 readonly meshes:T.Mesh[]=[];
 private records:Obstacle[]=[];
 private cells:Map<number,Map<number,Obstacle[]>>|null=null;
 constructor(solids:Footprint[],grounds:boolean,cameraOnly:Footprint[]=[]){
  const geometry=new T.BoxGeometry(1,1,1),material=new T.MeshBasicMaterial({side:T.DoubleSide});
  for(const box of [...solids,...cameraOnly]){
   const narrow=Math.min(box.w,box.d)<.7;
   const ovalWall=box.w<=.4&&box.d<=.4;
   const height=box.height??(grounds?(box.w>45?22:box.x===0&&box.z<-35?19:box.x===0&&box.z<0?17:box.w>20?10:box.w<1.5&&box.d<1.5?9:3):(narrow?5.4:1.55));
   const mesh=new T.Mesh(geometry,material);mesh.position.set(box.x,(box.y??0)+height/2,box.z);mesh.scale.set(box.w+(narrow?.12:0),height,box.d+(narrow?.12:0));mesh.updateMatrixWorld(true);this.meshes.push(mesh);this.records.push({mesh,box,ovalWall});
  }
  if(this.records.length>24)this.indexCells();
 }
 // Static proxies can be indexed once when the world opens. Expand each
 // footprint by the camera reach, preserving the original order in each cell.
 private indexCells(){
  const cells=new Map<number,Map<number,Obstacle[]>>();
  for(const record of this.records){
   const {x,z,w,d}=record.box;
   const x0=Math.floor((x-w/2-CAMERA_REACH)/CELL_SIZE),x1=Math.floor((x+w/2+CAMERA_REACH)/CELL_SIZE);
   const z0=Math.floor((z-d/2-CAMERA_REACH)/CELL_SIZE),z1=Math.floor((z+d/2+CAMERA_REACH)/CELL_SIZE);
   // A huge or malformed proxy should fall back to the bounded linear query.
   if(![x0,x1,z0,z1].every(Number.isSafeInteger)||x1<x0||z1<z0||(x1-x0+1)*(z1-z0+1)>1024)return;
   for(let i=x0;i<=x1;i++){
    let column=cells.get(i);
    if(!column){column=new Map();cells.set(i,column);}
    for(let j=z0;j<=z1;j++){
     const bucket=column.get(j);
     if(bucket)bucket.push(record);else column.set(j,[record]);
    }
   }
  }
  this.cells=cells;
 }
 nearby(x:number,z:number,ovalOnly=false,ignoreSeat?:string){
  const candidates=this.cells?this.cells.get(Math.floor(x/CELL_SIZE))?.get(Math.floor(z/CELL_SIZE)):this.records;
  const nearby:T.Mesh[]=[];
  if(!candidates)return nearby;
  for(const {mesh,box,ovalWall} of candidates){
   if((ignoreSeat&&box.seatId===ignoreSeat)||(ovalOnly&&!ovalWall))continue;
   if(Math.abs(x-box.x)<box.w/2+CAMERA_REACH&&Math.abs(z-box.z)<box.d/2+CAMERA_REACH)nearby.push(mesh);
  }
  return nearby;
 }
 dispose(){this.meshes[0]?.geometry.dispose();(this.meshes[0]?.material as T.Material|undefined)?.dispose();}
}

// Hysteresis avoids resolution changes caused by one slow loading frame.
export class RenderBudget {
 ratio:number;private frames=0;private elapsed=0;private cooldown=0;
 constructor(readonly maximum:number){this.ratio=maximum;}
 sample(seconds:number){
  if(!Number.isFinite(seconds)||seconds<=0||seconds>1)return false;
  this.frames++;this.elapsed+=seconds;if(this.elapsed<3)return false;
  const fps=this.frames/this.elapsed;this.frames=0;this.elapsed=0;
  if(this.cooldown>0){this.cooldown--;return false;}
  const old=this.ratio;
  if(fps<38)this.ratio=Math.max(Math.min(.65,this.maximum),this.ratio-.15);
  else if(fps>57)this.ratio=Math.min(this.maximum,this.ratio+.1);
  if(Math.abs(old-this.ratio)>.01){this.cooldown=2;return true;}return false;
 }
}
