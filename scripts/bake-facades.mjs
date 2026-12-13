// Bake ambient visibility from the actual architectural meshes. Each depth
// buffer sees the building from a different point of a Fibonacci sphere.
import { readFileSync, writeFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer';
await MeshoptDecoder.ready;
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({
  name: 'BAKE',
  loadTexture: () => Promise.resolve(new T.Texture()),
}));
for (const file of ['white-house-residence-v3', 'white-house-west-v2']) {
  const bytes = readFileSync('public/models/' + file + '.glb');
  const { scene } = await loader.parseAsync(
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    '',
  );
  scene.updateMatrixWorld(true);
  const meshes = [];
  scene.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  if (meshes.length !== 1) throw Error('Check primitive order');
  const mesh = meshes[0],
    g = mesh.geometry,
    p = g.attributes.position,
    n = g.attributes.normal,
    indices = g.index.array;
  const P = [],
    N = [],
    C = new T.Box3().setFromObject(scene).getCenter(new T.Vector3());
  const normalMatrix = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < p.count; i++) {
    P.push(
      new T.Vector3()
        .fromBufferAttribute(p, i)
        .applyMatrix4(mesh.matrixWorld)
        .sub(C),
    );
    N.push(
      new T.Vector3().fromBufferAttribute(n, i).applyNormalMatrix(normalMatrix),
    );
  }
  const size = 1536,
    px =
      (size - 4) /
      (2 * Math.max(...P.slice(0, 50000).map((v) => v.length())) + 12);
  const [X, Y, Z, weight, light] = Array.from(
    { length: 5 },
    () => new Float32Array(p.count),
  );
  const depth = new Float32Array(size * size);
  const rays = 96;
  for (let j = 0; j < rays; j++) {
    const dir = new T.Vector3().setFromSphericalCoords(
      1,
      Math.acos(((j + 0.5) / rays) * 2 - 1),
      j * 2.399963,
    );
    const u = new T.Vector3(dir.z, 0, -dir.x).normalize(),
      v = new T.Vector3().crossVectors(dir, u);
    depth.fill(-Infinity);
    for (let i = 0; i < p.count; i++) {
      X[i] = size / 2 + P[i].dot(u) * px;
      Y[i] = size / 2 + P[i].dot(v) * px;
      Z[i] = P[i].dot(dir);
    }
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k],
        b = indices[k + 1],
        c = indices[k + 2],
        x = X[a],
        y = Y[a],
        dx = X[b] - x,
        dy = Y[b] - y,
        ex = X[c] - x,
        ey = Y[c] - y;
      const det = dx * ey - dy * ex;
      if (Math.abs(det) < 0.00001) continue;
      const right = Math.min(size - 1, Math.max(x, X[b], X[c])),
        bottom = Math.min(size - 1, Math.max(y, Y[b], Y[c]));
      const left = Math.max(0, Math.ceil(Math.min(x, X[b], X[c]))),
        top = Math.max(0, Math.ceil(Math.min(y, Y[b], Y[c])));
      for (let row = top; row <= bottom; row++)
        for (let col = left; col <= right; col++) {
          const s = ((col - x) * ey - (row - y) * ex) / det,
            t = ((row - y) * dx - (col - x) * dy) / det;
          if (s < 0 || t < 0 || s + t > 1) continue;
          const id = row * size + col;
          depth[id] = Math.max(
            depth[id],
            Z[a] * (1 - s - t) + Z[b] * s + Z[c] * t,
          );
        }
    }
    for (let i = 0; i < p.count; i++) {
      const w = N[i].dot(dir);
      if (w <= 0) continue;
      const col = Math.round(X[i] + N[i].dot(u) * 1.25),
        row = Math.round(Y[i] + N[i].dot(v) * 1.25);
      const delta = depth[row * size + col] - Z[i];
      weight[i] += w;
      light[i] += w * (delta > 0.048 ? Math.min(0.56, delta * 0.094) : 1);
    }
  }
  const ao = Uint8Array.from(light, (s, i) =>
    Math.round(255 * (0.36 + 0.64 * Math.min(1, s / weight[i]))),
  );
  writeFileSync('public/models/' + file + '.ao.bin', ao);
  console.log(
    file,
    ao.length,
    'vertices',
    ao.reduce((s, x) => s + x, 0) / ao.length,
  );
}
