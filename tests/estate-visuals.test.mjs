// Run after world.test.cjs, which transpiles the game into .qa.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { estateSky, sunlight, contact } from '../.qa/estate-light.mjs';
import { dressActor } from '../.qa/wardrobe.mjs';
import { npcs } from '../.qa/world-data.mjs';
import { STAFF_ASSETS } from '../.qa/npc-model.mjs';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
loader.register(() => ({
  name: 'geometry-only',
  loadTexture: () => Promise.resolve(new T.Texture()),
}));
async function scene(file) {
  const bytes = readFileSync('public/models/' + file + '.glb');
  return (
    await loader.parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      '',
    )
  ).scene;
}
for (const asset of ['white-house-residence-v3', 'white-house-west-v2']) {
  const root = await scene(asset);
  const bytes = readFileSync('public/models/' + asset + '.ao.bin');
  assert.equal(
    bytes.length,
    root.getObjectByProperty('isMesh', true).geometry.attributes.position.count,
  );
  assert(new Set(bytes).size > 40, 'ambient occlusion must contain gradients');
}
const s = new T.Scene(),
  sky = estateSky(),
  renderer = { shadowMap: {} },
  hemi = new T.HemisphereLight(),
  sun = new T.DirectionalLight();
s.add(sky);
sunlight(s, renderer, hemi, sun, true, false, false);
const day = sky.material.uniforms.sunPosition.value.y;
const directSun = sun.intensity;
const { cleanOptions, DEFAULT_OPTIONS } = await import('../.qa/experience.mjs');
assert.equal(DEFAULT_OPTIONS.daylight, 'overcast');
for (const daylight of ['day','overcast','golden']) {
  assert.equal(cleanOptions({daylight}).daylight, daylight);
}
sunlight(s,renderer,hemi,sun,true,false,false,true);
assert(sky.material.uniforms.overcast.value);
assert(sun.intensity < directSun && hemi.intensity > sun.intensity);
assert(sky.material.fragmentShader.includes('if (overcast)'));
assert.equal(sun.shadow.mapSize.x, 1024);
assert(sky.material.fragmentShader.includes('lightCloud'));
sunlight(s, renderer, hemi, sun, true, true, true);
assert(sky.material.uniforms.sunPosition.value.y < day);
assert.equal(sun.shadow.mapSize.x, 2048);
assert(!sky.material.uniforms.overcast.value);
sunlight(s, renderer, hemi, sun, false, true, false);
assert.equal(s.fog, null);
assert.equal(sun.shadow.mapSize.x, 1024);
const feet = contact(s, 1, 1, 0);
assert(!feet.material.depthWrite && feet.userData.mapExclude);
for (const id of [...npcs.map((p) => p.id), 'trump']) {
  const bytes = readFileSync('public/art/cast/' + id + '.webp');
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
}
const actor = await scene('staff/' + STAFF_ASSETS.bessent + '-v1');
const original = actor.getObjectByProperty('isSkinnedMesh', true);
const source = original.material;
const release = dressActor(actor, 'bessent');
assert.notEqual(original.material, source);
assert.equal(
  original.geometry.attributes.position.count,
  original.geometry.attributes.tailor.count,
);
assert(actor.getObjectByName('Eyewear and grooming'));
release();
assert(!actor.getObjectByName('Eyewear and grooming'));
console.log(
  'PASS: Both architecture bakes, lighting presets, contact shading, 15 portraits, staff materials and accessory cleanup.',
);
