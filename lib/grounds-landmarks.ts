import * as T from 'three';
import {HELIPAD,SOUTH_FLAG,PRESS_TENTS,PRESS_TENT_YAW} from './grounds-layout';

type Solid={x:number;z:number;w:number;d:number;height?:number};
export type GroundsLandmarks={update:(dt:number,player:T.Vector3)=>void};

/** Photo-led detail built at human scale, batched with the rest of the estate. */
export function buildGroundsLandmarks(parent:T.Group,solids:Solid[]):GroundsLandmarks{
 const stone=new T.MeshStandardMaterial({color:0xe2e0d7,roughness:.79});
 const aluminum=new T.MeshStandardMaterial({color:0xd2d4d0,metalness:.44,roughness:.32});
 const black=new T.MeshStandardMaterial({color:0x252c30,roughness:.82});
 const cloth=new T.MeshStandardMaterial({color:0xe9e8dd,roughness:1,side:T.DoubleSide});
 const canopyCloth=new T.MeshStandardMaterial({color:0x204f43,roughness:1,side:T.DoubleSide});
 const weatherCloth=new T.MeshStandardMaterial({color:0x434b49,roughness:1,side:T.DoubleSide});
 const glass=new T.MeshStandardMaterial({color:0x183e4c,metalness:.25,roughness:.12});
 const plant=new T.MeshStandardMaterial({color:0x4d6548,roughness:1});
 const diffuser=new T.MeshStandardMaterial({color:0xfff5df,emissive:0xfff5df,emissiveIntensity:.22});
 const mesh=(g:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;};
 const box=(g:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z);
 const rod=(g:T.Group,a:number[],b:number[],r:number,m:T.Material)=>{const from=new T.Vector3(...a),to=new T.Vector3(...b),o=mesh(g,new T.CylinderGeometry(r,r,from.distanceTo(to),6),m);o.position.copy(from).add(to).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize());return o;};
 const pad=new T.Group();pad.name='South Lawn granite helipad';pad.position.set(HELIPAD.x,0,HELIPAD.z);parent.add(pad);
 // A flush, continuous disk keeps shoes and wheels on the inlay. The
 // limestone approach ramps down after crossing the higher South Drive.
 const baseDisk=mesh(pad,new T.CylinderGeometry(HELIPAD.radius,HELIPAD.radius,.065,160,1,true),stone,0,-.033,0);
 baseDisk.castShadow=false;
 const rim=mesh(pad,new T.RingGeometry(HELIPAD.radius-.08,HELIPAD.radius,160),stone,0,.0005,0);
 rim.rotation.x=-Math.PI/2;rim.castShadow=false;
 const seal=new T.MeshStandardMaterial({color:0xffffff,roughness:.64,metalness:.025});
 if(typeof document!=='undefined'&&typeof document.createElementNS==='function'){
  const base=window.location.pathname.startsWith('/trumpgame')?'/trumpgame/':'/';
  const tx=new T.TextureLoader().load(base+'textures/helipad-seal-v1.svg',texture=>{
   // Keep the original portable vector, and let the browser rasterize it at
   // double resolution for the especially oblique view from the lawn.
   const canvas=document.createElement('canvas');canvas.width=canvas.height=2048;
   const context=canvas.getContext('2d');
   if(context){context.drawImage(texture.image,0,0,2048,2048);const raster:T.Texture=texture;raster.image=canvas;raster.needsUpdate=true;}
   parent.userData.landmarksReady=true;
  });tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;seal.map=tx;
 }
 const grain=new Uint8Array(256*256*4);let seed=73;
 for(let i=0;i<grain.length;i+=4){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;
   grain[i]=grain[i+1]=grain[i+2]=Math.min(255,178+(seed>>>25));grain[i+3]=255;
 }
 const stoneGrain=new T.DataTexture(grain,256,256);
 stoneGrain.wrapS=stoneGrain.wrapT=T.RepeatWrapping;stoneGrain.repeat.set(36,36);
 stoneGrain.minFilter=T.LinearMipmapLinearFilter;stoneGrain.magFilter=T.LinearFilter;
 stoneGrain.generateMipmaps=true;stoneGrain.needsUpdate=true;
 seal.bumpMap=stoneGrain;seal.bumpScale=.008;
 seal.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   #ifdef USE_MAP
    vec2 unit = 2.*vMapUv-1.;
    float radial = length(unit);
    // Broader field of stars, slender outside legend, pale granite rim.
    float ringUV = radial*.889 + max(0.,radial-.866)*.825;
    vec2 inlay = .5+.5*unit*(ringUV/max(radial,.0001));
    // Resolve the long footprint of an oblique pixel in four strips.
    vec2 dx=dFdx(inlay), dy=dFdy(inlay);
    vec2 axis = dot(dx,dx)>dot(dy,dy) ? dx : dy;
    vec2 major = axis*.25, minor = dx+dy-axis;
    float mask=0.;
    for(int i=0;i<4;++i)
      mask += .25*textureGrad(map,inlay+(float(i)-1.5)*major,major,minor).r;
    mask = smoothstep(.001,.87,mask);
    vec2 meter = unit*15.16;
    // Each course is sawn in progressively wider rings of wedge-shaped
    // blocks. Keep the grout a hairline, even at a grazing angle.
    float radius = length(meter);
    float course = floor(radius/1.52);
    float count = max(6.,6.*course);
    float wedge = atan(meter.y,meter.x+.000001)*.15915494*count+course*.413;
    float jointR = abs(fract(radius/1.52+.5)-.5)*1.52;
    float jointT = abs(fract(wedge+.5)-.5)*6.2831853*radius/count;
    float line = min(jointT,jointR);
    float filterWidth = clamp(fwidth(radius),.002,.24);
    float joint = (1.-smoothstep(0.,.013+filterWidth,line))*.012/(.012+filterWidth);
    float tile = fract(sin(dot(vec2(floor(wedge),course),vec2(12.98,7.65)))*827.2);
    float grain = texture2D(bumpMap,vBumpMapUv).r;
    float wave = sin(meter.x*.84+sin(meter.y*.84))*sin(meter.y*1.68+meter.x*.29);
    vec3 rock = mix(vec3(.078,.093,.113),vec3(.529,.528,.502),mask);
    diffuseColor.rgb = rock*(.974+.115*(tile-.5)+.047*wave+.91*(grain-.895))*(1.-.51*joint);
   #endif`);
 };
 seal.customProgramCacheKey=()=> 'inlaid-granite-2';
 const face=mesh(pad,new T.CircleGeometry(HELIPAD.radius-.08,160),seal,0,.0005,0);
 face.name='Stone eagle and stars';face.rotation.x=-Math.PI/2;face.castShadow=false;
 const joint=new T.MeshStandardMaterial({color:0x8d928d,roughness:1});
 const approachStart=-4.7,approachEnd=HELIPAD.z-HELIPAD.radius+.15;
 const walkTop=(z:number)=>.051-.050*T.MathUtils.smoothstep(z,7,approachEnd);
 for(let z=approachStart;z<approachEnd;z+=1.2){
   const end=Math.min(z+1.2,approachEnd),height=(walkTop(z)+walkTop(end))*.5;
   const slab=box(parent,0,height-.033,(z+end)*.5,3.4,.066,end-z,stone);
   slab.rotation.x=Math.atan2(walkTop(z)-walkTop(end),end-z);
   box(parent,0,walkTop(z)-.002,z,3.4,.005,.014,joint);
 }
 const pole=new T.Group();pole.name='South Lawn 88-foot flagpole';pole.position.set(SOUTH_FLAG.x,0,SOUTH_FLAG.z);parent.add(pole);
 const h=SOUTH_FLAG.height;
 mesh(pole,new T.CylinderGeometry(.105,.245,h,20),aluminum,0,h/2,0);
 mesh(pole,new T.CylinderGeometry(.44,.56,.34,24),aluminum,0,.17,0);
 mesh(pole,new T.SphereGeometry(.18,14,10),new T.MeshStandardMaterial({color:0xd0ae61,metalness:.8,roughness:.26}),0,h+.15,0);
 rod(pole,[.15,1.2,0],[.12,h-.1,0],.018,stone);box(pole,.25,1.25,0,.09,.36,.10,aluminum);
 const bed=mesh(pole,new T.CylinderGeometry(2.9,2.9,.025,64),new T.MeshStandardMaterial({color:0x55483a,roughness:1}),0,.015,0);bed.castShadow=false;
 const edge=mesh(pole,new T.TorusGeometry(2.9,.10,6,64),stone,0,.07,0);edge.rotation.x=Math.PI/2;
 for(let i=0;i<24;i++){const a=i*Math.PI/12;const bush=mesh(pole,new T.IcosahedronGeometry(.44,1),plant,Math.cos(a)*2.25,.30,Math.sin(a)*2.25);bush.scale.set(1.1,.7,1);}
 for(let i=0;i<72;i++){const a=i*Math.PI/36,r=2.68+(i%2)*.07;mesh(pole,new T.SphereGeometry(.075,5,4),cloth,Math.cos(a)*r,.21+(i%3)*.025,Math.sin(a)*r);}
 solids.push({x:SOUTH_FLAG.x,z:SOUTH_FLAG.z,w:.55,d:.55,height:h});
 const flagCanvas=document.createElement('canvas');flagCanvas.width=760;flagCanvas.height=400;const ctx=flagCanvas.getContext('2d')!;
 ctx.fillStyle='#eeeae1';ctx.fillRect(0,0,760,400);ctx.fillStyle='#a7353b';for(let i=0;i<13;i+=2)ctx.fillRect(0,i*400/13,760,400/13);ctx.fillStyle='#20385c';ctx.fillRect(0,0,304,400*7/13);ctx.fillStyle='#fff9e7';
 for(let row=0;row<9;row++)for(let col=0;col<(row%2?5:6);col++){const x=25+col*50+(row%2?25:0),y=13+row*24;ctx.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?3:7;k?ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.closePath();ctx.fill();}
 const flagTexture=new T.CanvasTexture(flagCanvas);flagTexture.anisotropy=4;flagTexture.colorSpace=T.SRGBColorSpace;
 const flagGeo=new T.PlaneGeometry(7.62,4.01,28,16),positions=flagGeo.getAttribute('position'),rest=Float32Array.from(positions.array);
 const flag=mesh(pole,flagGeo,new T.MeshStandardMaterial({map:flagTexture,roughness:.92,side:T.DoubleSide}),3.95,h-2.68,0);flag.userData.dynamic=true;

 const northPole=pole.clone(true);northPole.name='North Lawn 88-foot flagpole';northPole.position.set(-18,0,-76);parent.add(northPole);solids.push({x:-18,z:-76,w:.55,d:.55,height:h});

 // Follow the relocated canopy row, beside the west fence and perimeter walk.
 box(parent,PRESS_TENTS[0][0]+3.5,.028,-52,2.5,.05,25,stone);
 for(const [index,[x,z]]of PRESS_TENTS.entries()){
  const tent=new T.Group();tent.name='Press live-shot canopy '+(index+1);tent.position.set(x,0,z);tent.rotation.y=PRESS_TENT_YAW;parent.add(tent);
  // All equipment collisions use the same transform as the rotated canopy.
  const obstacle=(lx:number,lz:number,w:number,d:number,height:number)=>{
   const c=Math.cos(PRESS_TENT_YAW),s=Math.sin(PRESS_TENT_YAW);
   solids.push({x:x+lx*c+lz*s,z:z-lx*s+lz*c,w:Math.abs(c)*w+Math.abs(s)*d,d:Math.abs(s)*w+Math.abs(c)*d,height});
  };
  box(tent,0,.025,0,5.3,.05,4.8,stone);
  // Tensioned hip roof with sag between the ridge and eaves, not a solid pyramid.
  const roof=new T.BufferGeometry(),v:number[]=[];
  const corners=[[-2.5,2.55,-2.15],[2.5,2.55,-2.15],[2.5,2.55,2.15],[-2.5,2.55,2.15]];
  for(let side=0;side<4;side++){const a=new T.Vector3(...corners[side]),b=new T.Vector3(...corners[(side+1)%4]),peak=new T.Vector3(0,3.68,0);for(let i=0;i<10;i++){const p=a.clone().lerp(b,i/10),q=a.clone().lerp(b,(i+1)/10),m=p.clone().lerp(peak,.5),n=q.clone().lerp(peak,.5);m.y-=.08;n.y-=.08;for(const t of [p,q,m,q,n,m,m,n,peak])v.push(t.x,t.y,t.z);}}
  roof.setAttribute('position',new T.Float32BufferAttribute(v,3));roof.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2));roof.computeVertexNormals();mesh(tent,roof,canopyCloth);
  for(const sx of [-2.4,2.4])for(const sz of [-2.05,2.05]){rod(tent,[sx,.03,sz],[sx,2.65,sz],.027,aluminum);box(tent,sx,.18,sz,.34,.34,.34,black);obstacle(sx,sz,.34,.34,2.65);rod(tent,[sx,2.6,sz],[0,3.6,0],.017,aluminum);}
  for(const sz of [-2.16,2.16]){box(tent,0,2.43,sz,5,.25,.015,canopyCloth);for(const sign of [-1,1])rod(tent,[-2.4,2.43+sign*.15,sz],[2.4,2.43-sign*.15,sz],.014,aluminum);}
  for(const sx of [-2.5,2.5])box(tent,sx,2.43,0,.015,.25,4.3,canopyCloth);
  // Folded side drape and rear weather curtain leave a usable front opening.
  const curtain=mesh(tent,new T.PlaneGeometry(5,2.28,32,1),weatherCloth,0,1.28,-2.1);const cp=curtain.geometry.getAttribute('position');for(let i=0;i<cp.count;i++)cp.setZ(i,Math.sin(cp.getX(i)*15)*.035);curtain.geometry.computeVertexNormals();
  obstacle(0,-2.1,5,.08,2.5);
  // Camera points back toward the residence; a lens, hood, viewfinder, and pan bar.
  const camera=new T.Group();camera.position.set(-.9,0,.3);camera.rotation.y=-2.0-PRESS_TENT_YAW;tent.add(camera);
  for(let leg=0;leg<3;leg++){const a=leg*Math.PI*2/3;rod(camera,[0,1.4,0],[Math.sin(a)*.55,.06,Math.cos(a)*.55],.023,black);}
  box(camera,0,1.6,0,.32,.26,.51,black);box(camera,0,1.60,-.33,.42,.31,.16,black);box(camera,0,1.60,-.42,.30,.20,.012,glass);box(camera,.23,1.75,.1,.14,.13,.22,black);rod(camera,[0,1.48,.05],[.25,1.42,.55],.02,black);
  obstacle(-.9,.3,.8,.8,1.9);
  // Light stand and softbox; visible emitter without another shadow-casting light.
  rod(tent,[1.5,.05,.8],[1.5,2.1,.8],.022,aluminum);for(let leg=0;leg<3;leg++){const a=leg*Math.PI*2/3;rod(tent,[1.5,.4,.8],[1.5+Math.sin(a)*.45,.04,.8+Math.cos(a)*.45],.018,black);}
  box(tent,1.5,2.02,.8,.6,.43,.08,black);box(tent,1.5,2.02,.855,.52,.35,.025,diffuser);
  box(tent,1.6,.38,-1.1,1,.65,.55,black);for(const dx of [-.45,.45])box(tent,1.6+dx,.4,-1.39,.04,.58,.025,aluminum);box(tent,1.6,.45,-1.40,.18,.08,.026,aluminum);
  obstacle(1.6,-1.1,1,.6,.8);
  const cablePoints=[new T.Vector3(-.9,.055,.3),new T.Vector3(-.7,.055,-.8),new T.Vector3(.3,.055,-1.6),new T.Vector3(1.6,.055,-1.3)];mesh(tent,new T.TubeGeometry(new T.CatmullRomCurve3(cablePoints),18,.018,4,false),black);
 }
 // A hanging flag drapes under gravity. Sample one arc for all rows so
 // the fabric follows a light breeze without stretching its free edge.
 let time=0,acc=0;
 const wave=(t:number)=>{
  const uStep=7.62/28;
  const wind=.16+.14*Math.sin(t*.67)+.055*Math.sin(t*1.12);
  let dx=0,dy=0,dz=0;
  for(let col=0;col<=28;col++){
   const u=col/28,theta=wind+.09*Math.sin(u*5-t*1.32);
   const twist=.57*Math.sin(u*12-t*2.13)+.19*Math.sin(u*19+t);
   if(col){
    dx+=uStep*Math.sin(Math.max(.03,theta))*Math.cos(twist);
    dy-=uStep*Math.cos(theta)*Math.cos(twist);
    dz+=uStep*Math.sin(twist);
   }
   for(let row=0;row<=16;row++){
    const i=row*29+col, v=row/16;
    const fold=u*(.24*Math.sin(11*v+u*3-t)+.067*Math.sin(19*v-t*1.9));
    positions.setXYZ(i,-3.81+dx+u*(1.-v)*(1.93-wind*.45)+fold*.46,
      rest[i*3+1]+dy+u*(1.-v)*.58,dz+fold);
   }
  }
  positions.needsUpdate=true;flagGeo.computeVertexNormals();
 };
 flagGeo.boundingSphere=new T.Sphere(new T.Vector3(0,-3,0),9);
 wave(0);
 return {update(dt,player){
   time+=dt;acc+=dt;
   if(acc<.05||Math.hypot(player.x,player.z)>210)return;
   acc=0;wave(time);
 }};
}
