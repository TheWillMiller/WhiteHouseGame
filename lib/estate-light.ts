import * as T from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

// Dense banks of clouds over a blue zenith. Keep the sky independent of
// exposure on the sunlit masonry, with a separate twilight horizon.
export function estateSky() {
  const sky = new Sky();
  sky.scale.setScalar(10000);
  sky.userData.dynamic = sky.userData.mapExclude = true;
  sky.frustumCulled = false;
  const u = sky.material.uniforms;
  u.sunPosition.value.set(-35, 48, 38);
  u.cloudScale.value = 0.00062;
  u.cloudElevation.value = 0.36;
  u.cloudCoverage.value = 0.4;
  u.cloudDensity.value = 0.4;
  u.cloudSpeed.value = 0.000006;
  sky.material.fragmentShader = sky.material.fragmentShader
    .replace('direction.y * elevation', '(direction.y + .145) * elevation')
    .replace(
      'cloudMask *= horizonFade;',
      'horizonFade *= smoothstep(.035,.17,direction.y);cloudMask *= horizonFade;',
    )
    .replace(
      '// Clouds',
      `
    float amber=1.-smoothstep(.35,.59,vSunDirection.y);
    float rise=pow(clamp(direction.y*1.85,0.,1.),.63);
    vec3 horizon=mix(vec3(.63,1.07,1.63),vec3(2.5,1.13,.50),amber);
    vec3 vault=mix(vec3(.02,.145,.445),vec3(.094,.205,.43),amber);
    vec3 tint=mix(vec3(1.,.88,.70),vec3(1.,.46,.14),amber);
    texColor=mix(horizon,vault,rise)+tint*(pow(max(cosTheta,0.),12.)*.35+pow(max(cosTheta,0.),380.)*2.)+sundiscColor;
    // Clouds`,
    )
    .replace(
      'texColor = mix( texColor, cloudAerial, alpha );',
      `
    vec3 lightCloud=mix(vec3(.93,1.18,1.48),vec3(2.1,.95,.49),amber);
    texColor=mix(texColor, lightCloud*(.56+shade*1.1+edge*.35)+silver*tint*.28,alpha*.87);`,
    );
  return sky;
}

export function sunlight(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  hemi: T.HemisphereLight,
  sun: T.DirectionalLight,
  outdoor: boolean,
  golden: boolean,
  high: boolean,
) {
  const evening = outdoor && golden;
  const haze = evening ? 0xf4cda7 : 0xc6dff2;
  scene.background = new T.Color(outdoor ? haze : 0xabb9b7);
  scene.fog = outdoor ? new T.Fog(haze, 92, 295) : null;
  hemi.color.setHex(outdoor ? (evening ? 0xd0dfff : 0xe0edff) : 0xfff3de);
  hemi.groundColor.setHex(outdoor ? (evening ? 0xbc9478 : 0xb3b49d) : 0xd8c7b0);
  hemi.intensity = outdoor ? (evening ? 1.44 : 1.63) : 1.84;
  sun.color.setHex(outdoor ? (evening ? 0xffbc7d : 0xfff3de) : 0xffedce);
  sun.intensity = outdoor ? (evening ? 3.1 : 3.25) : 1.48;
  renderer.toneMappingExposure = outdoor ? (evening ? 1.03 : 1.02) : 1.12;
  const span = outdoor ? 41 : 13;
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    bottom: -span,
    top: span,
  });
  sun.shadow.camera.updateProjectionMatrix();
  const size = high ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
    sun.shadow.mapSize.set(size, size);
  }
  sun.shadow.radius = high ? 2.25 : 1.48;
  sun.shadow.normalBias = outdoor ? 0.034 : 0.015;
  sun.shadow.bias = outdoor ? -0.00024 : -0.00009;
  scene.traverse((o) => {
    if (o instanceof Sky)
      o.material.uniforms.sunPosition.value.set(-35, evening ? 17 : 48, 38);
  });
  renderer.shadowMap.needsUpdate = true;
}

// A small shared shadow under feet, wheels and furniture stays visible in
// shade and on phones with real-time shadows disabled.
let shade: T.Texture | undefined;
export function contactMaterial(opacity: number) {
  if (!shade) {
    const n = 64,
      bytes = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const r = Math.hypot(((x + 0.5) / n) * 2 - 1, ((y + 0.5) / n) * 2 - 1);
        bytes[(y * n + x) * 4 + 3] = Math.round(
          255 * Math.pow(Math.max(0, 1 - r * r), 2.8),
        );
      }
    shade = new T.DataTexture(bytes, n, n);
    shade.magFilter = shade.minFilter = T.LinearFilter;
    shade.needsUpdate = true;
  }
  return new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    opacity,
    depthWrite: false,
    toneMapped: false,
  });
}
export function contact(
  parent: T.Object3D,
  w: number,
  d: number,
  y: number,
  opacity = 0.42,
) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2),
    contactMaterial(opacity),
  );
  mesh.position.y = y;
  mesh.userData.dynamic = true;
  mesh.userData.mapExclude = true;
  mesh.name = 'Contact shade';
  mesh.raycast = () => {};
  parent.add(mesh);
  return mesh;
}
export function clearLight() {
  shade?.dispose();
  shade = undefined;
}
