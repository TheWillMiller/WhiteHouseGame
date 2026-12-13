import * as T from 'three';
import { contactMaterial } from './estate-light';

let view: T.Texture | undefined;
let brocade: T.DataTexture | undefined;
let seal: T.Texture | undefined;
const glass = new Map<number, T.MeshStandardMaterial>();
const rugs = new Map<number, T.MeshStandardMaterial>();
function exteriorMap(file: string) {
  if (typeof document === 'undefined' || !document.createElementNS) return;
  const path = window.location.pathname.startsWith('/trumpgame')
    ? '/trumpgame/'
    : '/';
  const t = new T.TextureLoader().load(path + 'textures/' + file);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// The glazing uses a render from this estate. A slight change in the
// sightline reveals more of the view as the player approaches the glass.
export function glazing(frame = 0) {
  if (glass.has(frame)) return glass.get(frame)!;
  view ??= exteriorMap('south-lawn-view.webp');
  const m = new T.MeshStandardMaterial({
    color: 0xddf3ff,
    emissive: 0xd4eeff,
    emissiveIntensity: 0.72,
    roughness: 0.23,
    map: view ?? null,
    emissiveMap: view ?? null,
  });
  m.name = 'Garden view ' + frame;
  if (view)
    m.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
   vec3 into=normalize(vViewPosition);
   vec2 through=vec2(${(0.5 + frame * 0.169).toFixed(4)},.565)+(vMapUv-.5)*vec2(.165,.715)+into.xy*vec2(.115,.24);
   vec3 garden=texture2D(map,clamp(through,.003,.997)).rgb;
   diffuseColor.rgb*=garden*.75+vec3(.088,.12,.15);
  `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
   totalEmissiveRadiance*=garden*.84+vec3(.082,.105,.13);`,
        );
    };
  m.customProgramCacheKey = () => 'view-' + frame;
  glass.set(frame, m);
  return m;
}

export function tapestry(color: number) {
  if (rugs.has(color)) return rugs.get(color)!;
  if (!brocade) {
    const n = 256,
      data = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const i = 4 * (y * n + x),
          u = x / n,
          v = y / n;
        const dx = ((u + 0.25) % 0.5) - 0.25,
          dz = ((v + 0.25) % 0.5) - 0.25;
        const r = Math.hypot(dx, dz),
          a = Math.atan2(dz, dx);
        const rosette = Math.exp(
          -Math.pow((r - 0.106 - 0.042 * Math.cos(8 * a)) / 0.011, 2),
        );
        const diamonds = Math.pow(
          Math.abs(
            Math.sin((u + v) * Math.PI * 2) * Math.sin((u - v) * Math.PI * 2),
          ),
          9,
        );
        const yarn = ((x + y) % 2 ? 5 : -5) + 3 * Math.sin((y * Math.PI) / 2);
        data[i] = 235 - 32 * rosette - 16 * diamonds + yarn;
        data[i + 1] = 233 - 40 * rosette - 21 * diamonds + yarn;
        data[i + 2] = 230 - 57 * rosette - 28 * diamonds + yarn;
        data[i + 3] = 255;
      }
    brocade = new T.DataTexture(data, n, n);
    brocade.colorSpace = T.SRGBColorSpace;
    brocade.wrapS = brocade.wrapT = T.RepeatWrapping;
    brocade.repeat.set(6, 6);
    brocade.generateMipmaps = true;
    brocade.magFilter = T.LinearFilter;
    brocade.minFilter = T.LinearMipmapLinearFilter;
    brocade.anisotropy = 4;
    brocade.needsUpdate = true;
  }
  const m = new T.MeshStandardMaterial({
    map: brocade,
    color,
    roughness: 0.94,
  });
  rugs.set(color, m);
  return m;
}

export function medallion(g: T.Group) {
  seal ??= exteriorMap('helipad-seal-v1.svg');
  if (!seal) return;
  const m = new T.MeshStandardMaterial({
    map: seal,
    roughness: 0.94,
    color: 0xe9c688,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `
   float crest=texture2D(map,vMapUv).r;
   diffuseColor.rgb=mix(vec3(.31,.176,.065),vec3(.94,.816,.552),crest);
 `,
    );
  };
  const face = new T.Mesh(new T.CircleGeometry(1.19, 80), m);
  face.rotation.x = -Math.PI / 2;
  face.position.y = 0.121;
  face.receiveShadow = true;
  face.userData.dynamic = true;
  g.add(face);
}

export function roomShadows(world: T.Group) {
  const pieces: T.Object3D[] = [];
  world.updateMatrixWorld(true);
  world.traverse((o) => {
    if (o.userData.modelFurniture) pieces.push(o);
  });
  if (!pieces.length) return;
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    contactMaterial(0.47),
    pieces.length,
  );
  mesh.userData.dynamic = true;
  mesh.name = 'Furnishing contact shadows';
  mesh.raycast = () => {};
  const helper = new T.Object3D();
  pieces.forEach((o, i) => {
    const spec = o.userData.modelFurniture;
    o.getWorldPosition(helper.position);
    helper.position.y = 0.128;
    helper.rotation.y = spec.yaw;
    helper.scale.set(spec.width * 1.68 + 0.26, 1, spec.depth * 1.68 + 0.26);
    helper.updateMatrix();
    mesh.setMatrixAt(i, helper.matrix);
  });
  mesh.computeBoundingSphere();
  world.add(mesh);
}

export function clearDecor() {
  for (const m of [...glass.values(), ...rugs.values()]) m.dispose();
  glass.clear();
  rugs.clear();
  brocade?.dispose();
  view?.dispose();
  seal?.dispose();
  brocade = undefined;
  view = seal = undefined;
}
