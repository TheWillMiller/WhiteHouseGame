import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

export const RESIDENCE_MODEL_FILE='models/white-house-residence-v3.glb';
export function residenceModelUrl(pathname:string){return(pathname==='/trumpgame'||pathname.startsWith('/trumpgame/')?'/trumpgame/':'/')+RESIDENCE_MODEL_FILE;}

export function disposeResidence(object:T.Object3D){
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 object.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const material of Array.isArray(o.material)?o.material:[o.material]){materials.add(material);for(const value of Object.values(material))if(value instanceof T.Texture)textures.add(value);}}});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());
}

export async function loadResidenceModel(pathname:string){
 const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(residenceModelUrl(pathname));
 gltf.scene.name='Sketchfab White House residence';
 gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;for(const material of Array.isArray(o.material)?o.material:[o.material])if(material instanceof T.MeshStandardMaterial){material.side=T.FrontSide;material.normalScale.set(.55,.55);for(const texture of [material.map,material.normalMap,material.roughnessMap,material.metalnessMap])if(texture)texture.anisotropy=4;}}});
 await finishExterior(gltf.scene,residenceModelUrl(pathname));return gltf.scene;
}

export async function loadWestWingModel(pathname:string){const url=residenceModelUrl(pathname).replace('white-house-residence-v3.glb','white-house-west-v2.glb');const gltf=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);gltf.scene.name='Sketchfab White House West Wing';gltf.scene.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;for(const m of Array.isArray(o.material)?o.material:[o.material])if(m instanceof T.MeshStandardMaterial){m.side=T.FrontSide;m.normalScale.set(.55,.55);if(m.map)m.map.anisotropy=4;}}});await finishExterior(gltf.scene,url);return gltf.scene;}

// The single material in the original atlas encodes glazing as black and
// limestone as medium gray. Restore the surfaces separately in linear light.
async function finishExterior(scene:T.Group,url:string){
 const mesh=scene.getObjectByProperty('isMesh',true) as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
 const m=mesh.material;
 m.metalness=.06;m.roughnessMap=null;m.roughness=.79;m.normalScale.set(.76,.76);
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 facadePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nfacadePoint = (modelMatrix * vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 facadePoint;\n'+shader.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
    float shade = max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
    float glass = (1.0-smoothstep(.006,.042,shade))*smoothstep(.52,.86,1.-abs(normalize(vNormal).y));
    if(abs(facadePoint.x)<11.5 && facadePoint.z>-13.9 &&
        (facadePoint.y<5.25 || (facadePoint.y>8.75 && facadePoint.y<10.75))) glass*=.17;
    float pale = smoothstep(.11,.29,shade) * (1.-smoothstep(.015,.07,abs(diffuseColor.r-diffuseColor.b)));
    diffuseColor.rgb *= mix(vec3(1.19),vec3(2.23,2.21,2.16),pale);
    diffuseColor.rgb += glass*vec3(.008,.012,.017);
    diffuseColor.rgb *= mix(.76,1.,smoothstep(.04,1.2,facadePoint.y));`)
   .replace('#include <opaque_fragment>',`
    vec3 ray = reflect(-normalize(vViewPosition),normal);
    float horizon = smoothstep(-.17,.21,(vec4(ray,0.)*viewMatrix).y);
    float gleam = pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
    float canopy=sin(facadePoint.x*2.+facadePoint.z+ray.x*5.)*.5+.5;
    vec3 reflection=mix(vec3(.014,.032,.037)+canopy*vec3(.009,.018,.013),vec3(.030,.048,.068),horizon);
    float recess=1.-smoothstep(-14.5,-10.7,facadePoint.z);
    float portico=(1.-smoothstep(8.65,10.2,abs(facadePoint.x)))*smoothstep(-19.,-14.,facadePoint.z);
    outgoingLight*=1.-recess*portico*(1.-smoothstep(12.4,14.5,facadePoint.y))*.43;
    outgoingLight += glass * (reflection + gleam*vec3(.08,.12,.15));
    #include <opaque_fragment>`);
 };
 m.customProgramCacheKey=()=> 'estate-limestone-v1';
 if(typeof fetch==='function'){
  try{
   const response=await fetch(url.replace('.glb','.ao.bin'));
   if(!response.ok)return;
   const ao=new Uint8Array(await response.arrayBuffer());
   if(ao.length!==mesh.geometry.attributes.position.count)return;
   const colors=new Uint8Array(ao.length*3);
   ao.forEach((v,i)=>colors.fill(v,i*3,i*3+3));
   mesh.geometry.setAttribute('color',new T.BufferAttribute(colors,3,true));m.vertexColors=true;
  }catch{/* The original mesh also works without the ambient bake. */}
 }
}
