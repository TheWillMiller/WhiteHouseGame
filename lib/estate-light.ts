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
  u.overcast = { value: false };
  u.sunPosition.value.set(-35, 48, 38);
  u.cloudScale.value = 0.00062;
  u.cloudElevation.value = 0.36;
  u.cloudCoverage.value = 0.4;
  u.cloudDensity.value = 0.4;
  u.cloudSpeed.value = 0.000006;
  sky.material.fragmentShader = sky.material.fragmentShader
    .replace('uniform float cloudCoverage;', 'uniform float cloudCoverage; uniform bool overcast;')
    .replace('if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {', `
    if (overcast) {
      // Project the cloud banks around the entire horizon. Rotate each
      // octave to avoid a regular grid at low grazing angles.
      float up = max(0., direction.y);
      vec2 air = direction.xz / (up + .32);
      vec2 drift = vec2(.0017, .0008)*time;
      vec2 p = air * 1.37 + drift + vec2(3.41,-1.56);
      float bank = noise(p*.59-4.13);
      p += vec2(bank,noise(p+13.2))*.32;
      float cloud = 0., amplitude = .57;
      for(int i=0; i<7; ++i) {
        cloud += noise(p)*amplitude;
        p = mat2(1.59,1.27,-1.27,1.59)*p + vec2(8.2,-6.2) + drift;
        amplitude *= .58;
      }
      float depth = smoothstep(-.5,.6,cloud+bank*.46);
      float bloom = pow(max(0.,dot(direction,normalize(vec3(-.22,.35,-1.)))),9.);
      vec3 grey = mix(vec3(.24,.289,.343),vec3(.065,.083,.104),depth);
      grey += vec3(.337,.246,.105)*bloom*(1.-depth*.86);
      vec3 mist = mix(vec3(.27,.30,.325), vec3(.35,.33,.269),bloom);
      texColor = mix(mist,grey,smoothstep(.0,.18,up));
    } else if ( direction.y > 0.0 && cloudCoverage > 0.0 ) {`)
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
  cloudy = false,
) {
  const evening = outdoor && golden;
  const overcast = outdoor && cloudy && !evening;
  const haze = overcast ? 0xb6bfc4 : evening ? 0xf4cda7 : 0xc6dff2;
  scene.background = new T.Color(outdoor ? haze : 0xabb9b7);
  scene.fog = outdoor ? new T.Fog(haze, overcast ? 65 : 92, overcast ? 325 : 295) : null;
  hemi.color.setHex(outdoor ? (evening ? 0xd0dfff : 0xe0edff) : 0xfff3de);
  hemi.groundColor.setHex(outdoor ? (evening ? 0xbc9478 : 0xb3b49d) : 0xd8c7b0);
  hemi.intensity = outdoor ? (evening ? 1.44 : 1.63) : 1.84;
  sun.color.setHex(outdoor ? (evening ? 0xffbc7d : 0xfff3de) : 0xffedce);
  sun.intensity = outdoor ? (evening ? 3.1 : 3.25) : 1.48;
  renderer.toneMappingExposure = outdoor ? (evening ? 1.03 : 1.02) : 1.12;
  if (overcast) {
    hemi.color.setHex(0xf2f5ff);
    hemi.groundColor.setHex(0x9b9f97);
    hemi.intensity = 1.85;
    sun.color.setHex(0xfff1db);
    sun.intensity = .94;
    renderer.toneMappingExposure = .94;
  }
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
  sun.shadow.radius = overcast ? (high ? 5 : 3.2) : high ? 2.25 : 1.48;
  sun.shadow.normalBias = outdoor ? 0.034 : 0.015;
  sun.shadow.bias = outdoor ? -0.00024 : -0.00009;
  scene.traverse((o) => {
    if (o instanceof Sky) {
      o.material.uniforms.overcast.value = overcast;
      o.material.uniforms.sunPosition.value.set(-35, evening ? 17 : 48, 38);
    }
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
