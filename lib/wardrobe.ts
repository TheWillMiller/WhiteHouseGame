import * as T from 'three';

type Look = {
  jacket: number;
  tie: number;
  hair?: number;
  frames?: boolean;
  silver?: boolean;
};
const looks: Record<string, Look> = {
  vance: { jacket: 0x203958, tie: 0xb14b54 },
  duffy: { jacket: 0x424d60, tie: 0x45699d },
  bessent: {
    jacket: 0x263449,
    tie: 0x7492b5,
    hair: 0xb1afa5,
    frames: true,
    silver: true,
  },
  burgum: { jacket: 0x33495d, tie: 0x874846, hair: 0x807975, silver: true },
  marco: { jacket: 0x21314a, tie: 0x984248 },
  collins: { jacket: 0x38425a, tie: 0x7995b8, frames: true },
  susie: { jacket: 0x356075, tie: 0x5f7383, hair: 0xc5bba9 },
  leavitt: { jacket: 0xa53750, tie: 0xe0ceb3, hair: 0xd7b77e },
  usher: { jacket: 0x202c37, tie: 0x615945 },
  docent: { jacket: 0x49352d, tie: 0x936833 },
  'florist-npc': { jacket: 0x487668, tie: 0xbc8665 },
};
const rgb = (color: number) =>
  'vec3(' +
  new T.Color(color)
    .toArray()
    .map((n) => n.toFixed(5))
    .join(',') +
  ')';

// Store a neutral-pose measurement in meters. Unlike a world projection,
// lapel pins, textile masks and facial hair stay attached during skinning.
function measure(mesh: T.SkinnedMesh) {
  if (mesh.geometry.hasAttribute('tailor')) return;
  const p = new T.Vector3(),
    a = new T.BufferAttribute(
      new Float32Array(mesh.geometry.attributes.position.count * 3),
      3,
    );
  for (let i = 0; i < a.count; i++) {
    mesh.localToWorld(mesh.getVertexPosition(i, p)).multiplyScalar(1.9 / 3);
    a.setXYZ(i, p.x, p.y, p.z);
  }
  mesh.geometry.setAttribute('tailor', a);
}
function shaderFinish(m: T.MeshStandardMaterial, id: string) {
  const suit = looks[id],
    hero = id === 'trump',
    body = /_body/.test(m.name),
    head = /_head|_opacity/.test(m.name);
  const personal = hero ? 'player' : suit ? id : 'staff';
  m.roughness = hero ? 0.88 : head ? 0.7 : 0.84;
  if (m.normalMap) m.normalScale.set(0.73, 0.73);
  if (m.map) m.map.anisotropy = 4;
  m.customProgramCacheKey = () => 'cloth-v4-' + personal + '-' + m.name;
  const suitMask = id === 'burgum' || id === 'bessent';
  const female = id === 'susie' || id === 'leavitt' || id === 'florist-npc';
  const goldHair = id === 'susie' || id === 'leavitt';
  const coat =
    suit && body
      ? `
  float front=1.-smoothstep(-.078,-.036,fit.z);
  float upper=smoothstep(.75,.94,fit.y)*(1.-smoothstep(1.588,1.64,fit.y));


  float tie=front*upper*(1.-smoothstep(.036,.05,abs(fit.x-.003)));
  float shirtWidth=clamp((fit.y-1.205)*.30,.002,.089);
  float lapel=front*upper*(1.-smoothstep(shirtWidth-.003,shirtWidth+.003,abs(fit.x-.005)));
  float textile=clamp(sqrt(lum)*6.,.42,2.);
  vec3 wool=${rgb(suit.jacket)}*${id === 'burgum' ? 'clamp(lum*1.64,.23,1.6)' : female ? 'clamp(lum*14.,.28,1.55)' : 'textile'};
  float cloth=upper;
  ${female ? 'cloth*=1.-(1.-smoothstep(.004,.015,abs(fit.x-.004)-clamp((fit.y-1.24)*.23,0.,.08)))*front;' : suitMask ? 'cloth*=1.-lapel;' : 'cloth*=1.-smoothstep(.016,.052,lum)*front;'}
  albedo=mix(albedo,wool,cloth*${suitMask ? '1.' : '0.87'});
  ${
    !female && !suitMask
      ? `
    float ink=smoothstep(.035,.15,(max(max(albedo.r,albedo.g),albedo.b)-min(min(albedo.r,albedo.g),albedo.b)))*(1.-smoothstep(.11,.31,lum));
    albedo=mix(albedo,${rgb(suit.tie)}*clamp(.39+lum*8.,.3,1.7),tie*ink*(1.-smoothstep(1.54,1.61,fit.y)));
  `
      : ''
  }
 `
      : '';
  const beard =
    id === 'vance' && head
      ? `
   float x=abs(fit.x-.005);
   float edge=1.672+smoothstep(.014,.074,x)*.047+smoothstep(.065,.085,x)*.035;
   float whiskers=1.-smoothstep(edge-.009,edge+.005,fit.y+fiber*.008);
   float stache=1.-smoothstep(.83,1.13,length(vec2(x/.039,(fit.y-1.694+x*.33)/.010)));
   float lips=1.-smoothstep(.75,1.2,length(vec2(x/.030,(fit.y-1.678)/.010)));
   whiskers=max(whiskers,stache)*(1.-lips)*smoothstep(1.601,1.65,fit.y)*(1.-smoothstep(-.068,-.038,fit.z));
   albedo=mix(albedo,vec3(.047,.021,.013)*(.32+fiber*1.1+lum*1.7),whiskers*.993);
 `
      : '';
  const hair =
    goldHair && head
      ? `
   float hairline=smoothstep(1.778,1.825,fit.y)+smoothstep(.063,.089,abs(fit.x-.005))+smoothstep(-.033,.019,fit.z);
   float mask=${m.name.includes('opacity') ? '1.' : 'clamp(hairline,0.,1.)*smoothstep(1.675,1.72,fit.y)'};
   float strand=sin(fit.x*1490.+fit.y*89.+sin(fit.y*40.)*8.)*.04;
   albedo=mix(albedo,${rgb(suit.hair!)}*clamp(${id === 'leavitt' ? '.35+sqrt(lum)*4.1' : '.19+sqrt(lum)*1.32'}+strand,.1,1.41),mask*.94);
 `
      : '';
  const player = hero
    ? `
   float coat=(1.-smoothstep(1.42,1.54,fit.y))*(1.-smoothstep(.82,.99,abs(fit.x)*3.));
   float back=smoothstep(-.03,.014,fit.z);
   float navy=max(back*coat,step(albedo.r*1.55,albedo.b)*(1.-smoothstep(.1,.31,lum)));
   vec3 fabric=vec3(.011,.024,.067)*clamp(.62+lum*21.,.61,2.05);
   albedo=mix(albedo,fabric,navy*.79);
   float chest=smoothstep(.99,1.09,fit.y)*(1.-smoothstep(1.51,1.555,fit.y))*(1.-smoothstep(-.124,-.075,fit.z));
   float halfWidth=.056+clamp((fit.y-1.12)*.084,.0,.039);
   float shirt=1.-smoothstep(halfWidth-.001,halfWidth+.001,abs(fit.x));
   float red=smoothstep(.025,.060,albedo.r-max(albedo.g,albedo.b));
   float lapel=1.-smoothstep(.096,.112,abs(fit.x));
   vec3 cotton=vec3(.65,.69,.76)*(.91+.19*lum);
   albedo=mix(albedo,mix(vec3(.012,.021,.051),cotton,shirt),chest*lapel*(1.-red));
   float hair=smoothstep(1.763,1.83,fit.y);
   float lock=sin(fit.y*720.+fit.x*130.+sin(fit.x*21.+fit.z*9.)*5.);
   albedo=mix(albedo,albedo*vec3(1.035,1.02,1.04)*(.98+.068*lock+.12*fiber),hair);
   float silk=step(albedo.b*2.,albedo.r)*(1.-step(.045,albedo.g))*step(.95,fit.y)*(1.-step(1.56,fit.y));
   // Cool blue silk and a more muted, ash-blond hair tone in daylight.
   albedo=mix(albedo,vec3(.055,.107,.261)*clamp(.47+lum*4.,.3,1.65),red*chest*lapel);
   albedo=mix(albedo,vec3(.055,.107,.261)*clamp(.47+lum*4.,.3,1.65),silk*lapel);
   albedo*=mix(vec3(1.),vec3(.54,.57,.66),hair);
   float cuff=smoothstep(1.019,1.074,fit.y)*(1.-smoothstep(1.50,1.59,fit.y));
   float fleck=step(albedo.b*1.4,albedo.r)*step(.12,abs(fit.x));
   albedo=mix(albedo,fabric,cuff*fleck*.96);
 `
    : '';
  m.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec3 tailor; varying vec3 fit;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfit=tailor;',
      );
    shader.fragmentShader =
      'varying vec3 fit;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
    vec3 albedo=diffuseColor.rgb;
    float lum=dot(albedo,vec3(.24,.67,.09));
    float fiber=fract(sin(dot(floor(fit.xy*1180.),vec2(18.837,72.66)))*2417.4);
    ${player}${coat}${beard}${hair}
    ${
      hero || (suit && body && !female)
        ? `
    vec2 pin=vec2((fit.x+${hero ? '.123' : '.13'})/.027,(fit.y-${hero ? '1.445' : '1.47'})/.017);
    if(fit.z<-.035&&max(abs(pin.x),abs(pin.y))<.56){
      albedo=vec3(.93,.63,.19);
      if(max(abs(pin.x),abs(pin.y))<.49)albedo=pin.x<-.06&&pin.y>.01?vec3(.025,.067,.23):mix(vec3(.68,.023,.031),vec3(.95),step(.48,fract(pin.y*5.)));
    }`
        : ''
    }
    diffuseColor.rgb=albedo;
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
    float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=vec3(.032,.042,.060)*rim;
    outgoingLight+=diffuseColor.rgb*vec3(.105,.092,.088);
    #include <opaque_fragment>`,
        );
  };
}

// Keep body geometry and clips shared. Only the actor's surface settings and
// bone-mounted accessories are private to that instance.
export function dressActor(root: T.Group, id: string) {
  root.updateMatrixWorld(true);
  const unique = new Set<T.Material>(),
    extras = new T.Group();
  root.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh)) return;
    measure(o);
    if (id === 'trump') refinePortrait(o.geometry);
    const prepare = (source: T.Material) => {
      if (!(source instanceof T.MeshStandardMaterial)) return source;
      const m = id === 'trump' ? source : source.clone();
      unique.add(m);
      shaderFinish(m, id);
      return m;
    };
    o.material = Array.isArray(o.material)
      ? o.material.map(prepare)
      : prepare(o.material);
  });
  const look = looks[id],
    head = root.getObjectByName('Bip01_Head');
  if (head && (look?.frames || look?.silver)) {
    extras.name = 'Eyewear and grooming';
    const metal = new T.MeshStandardMaterial({
      color: 0x32261e,
      roughness: 0.33,
      metalness: 0.36,
    });
    const comb = new T.MeshStandardMaterial({
      color: look.hair ?? 0x77716b,
      roughness: 0.76,
    });
    unique.add(metal);
    unique.add(comb);
    function part(geo: T.BufferGeometry, m: T.Material) {
      const piece = new T.Mesh(geo, m);
      piece.castShadow = true;
      extras.add(piece);
      return piece;
    }
    function curve(points: number[][], radius: number, m: T.Material) {
      return part(
        new T.TubeGeometry(
          new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
          12,
          radius,
          5,
          false,
        ),
        m,
      );
    }
    if (look.frames) {
      const y = id === 'bessent' ? 1.766 : 1.744,
        z = id === 'bessent' ? -0.145 : -0.135;
      for (const side of [-1, 1]) {
        const frame = new T.CurvePath<T.Vector3>();
        const points = Array.from({ length: 33 }, (_, i) => {
          const a = (i * Math.PI) / 16,
            u = Math.cos(a),
            v = Math.sin(a);
          return new T.Vector3(
            0.005 +
              side *
                (0.04 + 0.031 * Math.sign(u) * Math.pow(Math.abs(u), 0.62)),
            y + 0.021 * Math.sign(v) * Math.pow(Math.abs(v), 0.68),
            z + 0.009 * u,
          );
        });
        frame.add(new T.CatmullRomCurve3(points));
        part(new T.TubeGeometry(frame, 36, 0.0021, 6, true), metal);
        curve(
          [
            [0.005 + side * 0.071, y + 0.01, z + 0.009],
            [0.005 + side * 0.094, y + 0.007, -0.096],
            [0.005 + side * 0.098, y - 0.007, -0.02],
          ],
          0.0022,
          metal,
        );
      }
      curve(
        [
          [-0.007, y + 0.006, z - 0.007],
          [0.005, y + 0.01, z - 0.009],
          [0.017, y + 0.006, z - 0.007],
        ],
        0.0024,
        metal,
      );
    }
    if (look.silver) {
      const cap = new T.SphereGeometry(
          1,
          96,
          32,
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        ),
        p = cap.attributes.position;
      const colors = new T.BufferAttribute(new Float32Array(p.count * 3), 3);
      for (let i = 0; i < p.count; i++) {
        const az = Math.atan2(p.getZ(i), p.getX(i)),
          front = -Math.sin(az),
          k = (Math.acos(Math.min(1, p.getY(i))) * 2) / Math.PI;
        const edge =
          0.089 * Math.tanh(front * 1.42) +
          0.006 * Math.sin(az * 7) +
          0.016 * Math.cos(az * 2);
        const angle = k * Math.acos(edge / 0.149);
        const a = Math.sin(angle),
          x = Math.cos(az) * a,
          y = Math.cos(angle),
          z = -front * a;
        const ridges = Math.sin(55 * (x - 0.32 * y + 0.33 * z + 0.2 * y * y));
        const grain = 0.0004 * ridges + 0.00025 * Math.cos(z * 97 - x * 37);
        const scale = id === 'bessent' ? 1 : 1.04;
        p.setXYZ(
          i,
          0.005 + x * (0.1 + grain) + 0.007 * y,
          1.762 +
            (0.144 * scale + grain) * y -
            0.009 * x -
            0.003 * Math.sin(az * 6) * k,
          -0.024 + z * (0.122 + grain),
        );
        const lum =
          0.7 + 0.135 * ridges + 0.075 * Math.sin(az * 51 + k * 10) + 0.21 * y;
        colors.setXYZ(i, lum, lum, lum);
      }
      cap.setAttribute('color', colors);
      comb.vertexColors = true;
      cap.computeVertexNormals();
      part(cap, comb);
    }
    extras.scale.setScalar(3 / 1.9);
    head.attach(extras);
  }
  return () => {
    unique.forEach((m) => m.dispose());
    extras.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose();
    });
    extras.removeFromParent();
  };
}

// Weld the shading at duplicated texture seams without changing the UVs,
// weights, joint hierarchy, face count, or outline of the supplied mesh.
function refinePortrait(g: T.BufferGeometry) {
  if (g.userData.portraitNormals) return;
  g.userData.portraitNormals = true;
  const p = g.attributes.position,
    n = g.attributes.normal,
    fit = g.attributes.tailor;
  const share = new Map<string, T.Vector3>(),
    smooth: T.Vector3[] = [];
  const v = new T.Vector3();
  for (let i = 0; i < n.count; i++) {
    const key = [p.getX(i), p.getY(i), p.getZ(i)]
      .map((c) => Math.round(c * 12000))
      .join('/');
    const a = share.get(key) ?? new T.Vector3();
    a.add(v.fromBufferAttribute(n, i));
    smooth.push(a);
    share.set(key, a);
  }
  // Relax the angular highlights over the brow and swept hair.
  const neighbors = Array.from({ length: n.count }, () => new T.Vector3());
  const end = g.index?.count ?? n.count;
  for (let i = 0; i < end; i += 3) {
    const a = g.index?.getX(i) ?? i,
      b = g.index?.getX(i + 1) ?? i + 1,
      c = g.index?.getX(i + 2) ?? i + 2;
    neighbors[a].add(smooth[b]).add(smooth[c]);
    neighbors[b].add(smooth[c]).add(smooth[a]);
    neighbors[c].add(smooth[a]).add(smooth[b]);
  }
  for (let i = 0; i < n.count; i++) {
    v.copy(smooth[i]).normalize();
    if (fit.getY(i) > 1.52) v.lerp(neighbors[i].normalize(), 0.56).normalize();
    if (v.lengthSq() > 0.8) n.setXYZ(i, v.x, v.y, v.z);
  }
  n.needsUpdate = true;
}
