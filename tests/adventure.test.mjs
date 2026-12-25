// Run after node tests/world.test.cjs; uses the same real destination definitions.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
const source = fs.readFileSync('lib/adventure.ts', 'utf8');
fs.writeFileSync(
  '.qa/adventure.mjs',
  ts
    .transpileModule(source, {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
      },
    })
    .outputText.replace("'./world-data'", "'./world-data.mjs'"),
);
const {
  cleanAdventure,
  emptyAdventure,
  TRAIL,
  atDestination,
  collectClue,
  findDestinations,
  passportBadges,
} = await import('../.qa/adventure.mjs');
const { destinations, floors, npcs } = await import('../.qa/world-data.mjs');
for (const invalid of [
  null,
  [],
  4,
  'bad',
  {},
  { trailStep: -1 },
  { trailStep: Infinity },
  { trailStep: 1.5 },
  { trailStep: 99 },
]) {
  assert.equal(cleanAdventure(invalid).trailStep, 0);
}
assert.deepEqual(
  cleanAdventure({
    favorites: ['oval', 'oval', '__proto__', 7],
    collected: ['rose', 'rose', 'unknown'],
    trailActive: 'yes',
    lastPlace: 'unknown',
  }),
  { ...emptyAdventure(), favorites: ['oval'], collected: ['rose'] },
);
assert.equal(
  cleanAdventure({ trailStep: 8, trailActive: true, lastPlace: 'oval' })
    .lastPlace,
  'oval',
);
const arrival = (d) => ({
  zone: d.zone,
  x: d.spawn?.[0] ?? d.x,
  z:
    d.spawn?.[1] ??
    (d.room
      ? d.z > 2
        ? d.z - d.room.d / 2 + 1.6
        : d.z < -2
          ? d.z + d.room.d / 2 - 1.6
          : d.z
      : d.z),
});
let save = { ...emptyAdventure(), trailActive: true };
for (const [index, clue] of TRAIL.entries()) {
  const d = destinations.find((d) => d.id === clue.place);
  assert(d, 'Clue points to an existing destination');
  const position = arrival(d);
  assert(
    atDestination(position, d),
    `${d.name} can be collected at the existing safe travel spawn`,
  );
  assert(
    !atDestination(
      { ...position, zone: floors.find((f) => f.id !== d.zone).id },
      d,
    ),
    'Other floors cannot claim',
  );
  assert(!atDestination({ ...position, x: NaN }, d));
  assert(!atDestination({ ...position, x: d.x + 100 }, d));
  assert.equal(
    collectClue(save, position, false),
    save,
    'Paused, loading and arcade activity cannot collect',
  );
  assert.equal(
    collectClue({ ...save, trailActive: false }, position, true).trailStep,
    index,
    'Inactive trail cannot collect',
  );
  const next = collectClue(save, position, true);
  assert.equal(next.trailStep, index + 1);
  assert(next.collected.includes(clue.place));
  assert.equal(
    collectClue(next, position, true),
    next,
    'Repeated claim at previous location never skips a clue',
  );
  save = cleanAdventure(JSON.parse(JSON.stringify(next))); // Resume after every single clue.
}
assert.equal(save.collected.length, 8);
assert.equal(
  collectClue(save, arrival(destinations.find((d) => d.id === 'oval')), true),
  save,
  'Completed trail is stable',
);
const replay = { ...save, trailStep: 0 };
const replayed = collectClue(
  replay,
  arrival(destinations.find((d) => d.id === TRAIL[0].place)),
  true,
);
assert.equal(
  replayed.collected.length,
  8,
  'Replaying keeps and deduplicates all souvenirs',
);
assert.equal(replayed.trailStep, 1);
const blue = destinations.find((d) => d.id === 'blue');
assert(
  !atDestination(
    {
      zone: blue.zone,
      x: blue.x + blue.room.w * 0.48,
      z: blue.z + blue.room.d * 0.48,
    },
    blue,
  ),
  'Oval room corner outside the ellipse does not count',
);
assert(
  findDestinations('  OVAL OFFICE  ', 'grounds', 'all', [], []).some(
    (d) => d.id === 'oval',
  ),
  'Search reaches other floors',
);
assert(
  findDestinations('second floor', 'grounds', 'all', [], []).every(
    (d) => d.zone === 'second',
  ),
);
assert.equal(
  findDestinations('nonsense-987654', 'grounds', 'all', [], []).length,
  0,
);
assert.equal(
  findDestinations(
    '',
    'grounds',
    'unvisited',
    destinations.map((d) => d.id),
    [],
  ).length,
  0,
);
assert.deepEqual(
  findDestinations('oval', 'grounds', 'favorites', [], ['oval']).map(
    (d) => d.id,
  ),
  ['oval'],
);
assert(
  findDestinations('', 'grounds', 'all', [], []).every(
    (d) => d.zone === 'grounds',
  ),
  'Empty search respects the selected floor',
);
assert.equal(passportBadges([], [], []).filter((b) => b.earned).length, 0);
assert.equal(
  passportBadges(
    destinations.map((d) => d.id),
    npcs.map((n) => n.id),
    save.collected,
  ).filter((b) => b.earned).length,
  6,
);
assert(
  passportBadges([], [], save.collected).find(
    (b) => b.name === 'Collector in chief',
  ).earned,
  'Collection badge survives replay',
);
console.log(
  'PASS: 8 safe arrival points; wrong-floor/distance/paused guards; full trail; repeat collection; pause/reload/replay; corrupted save sanitation; map search and filters; all 6 badge thresholds.',
);

// Exercise the actual persistence adapter independently of a renderer.
fs.writeFileSync(
  '.qa/adventure-store.mjs',
  ts
    .transpileModule(fs.readFileSync('lib/adventure-store.ts', 'utf8'), {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
      },
    })
    .outputText.replace("'./adventure'", "'./adventure.mjs'"),
);
const storage = new Map([
  ['wh-journal-v1', '{"visited":["rose"],"met":["usher"]}'],
  ['wh-options-v1', '{"difficulty":"expert"}'],
  ['wh-records-v1', '{"flight-expert":{"score":1200,"seconds":45}}'],
  [
    'wh-adventure-v1',
    JSON.stringify({ ...save, lastPlace: 'oval', favorites: ['rose'] }),
  ],
]);
const originalSaves = [...storage].filter(([key]) => key !== 'wh-adventure-v1');
let writes = 0,
  failWrite = false;
globalThis.window = new EventTarget();
globalThis.localStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => {
    if (failWrite) throw Error('Quota exceeded');
    writes++;
    storage.set(key, value);
  },
};
const store = await import('../.qa/adventure-store.mjs');
assert(
  !store.getServerAdventure().loaded,
  'SSR is stable and does not read browser storage',
);
const resumed = store.getAdventureSnapshot();
assert.equal(resumed.save.lastPlace, 'oval');
assert.equal(resumed.save.trailStep, 8);
assert.equal(writes, 0, 'Opening the app does not overwrite the last visit');
assert.equal(
  store.getAdventureSnapshot(),
  resumed,
  'Snapshot identity stays stable between changes',
);
let notifications = 0;
const unsubscribe = store.subscribeAdventure(() => notifications++);
store.updateAdventure((old) => old);
assert.equal(notifications, 0);
store.updateAdventure((old) => ({ ...old, trailStep: 0, trailActive: true }));
assert.equal(notifications, 1);
assert.equal(JSON.parse(storage.get('wh-adventure-v1')).collected.length, 8);
assert.deepEqual(
  [...storage].filter(([key]) => key !== 'wh-adventure-v1'),
  originalSaves,
  'Existing journal, options and records remain byte-for-byte unchanged',
);
failWrite = true;
store.updateAdventure((old) => ({ ...old, favorites: ['blue'] }));
assert.deepEqual(
  store.getAdventureSnapshot().save.favorites,
  ['blue'],
  'Storage failure keeps the current session usable',
);
assert.match(store.getAdventureSnapshot().storageWarning, /could not save/);
failWrite = false;
store.updateAdventure((old) => ({ ...old, trailActive: false }));
assert.equal(store.getAdventureSnapshot().storageWarning, '');
const previous = store.getAdventureSnapshot();
window.dispatchEvent(Object.assign(new Event('storage'), { key: 'unrelated' }));
assert.equal(
  store.getAdventureSnapshot(),
  previous,
  'Other save keys do not invalidate adventure progress',
);
storage.set(
  'wh-adventure-v1',
  JSON.stringify({ ...emptyAdventure(), lastPlace: 'library' }),
);
window.dispatchEvent(
  Object.assign(new Event('storage'), { key: 'wh-adventure-v1' }),
);
assert.equal(
  store.getAdventureSnapshot().save.lastPlace,
  'library',
  'Cross-tab save changes refresh the passport',
);
storage.set('wh-adventure-v1', 'broken JSON');
window.dispatchEvent(
  Object.assign(new Event('storage'), { key: 'wh-adventure-v1' }),
);
assert.equal(store.getAdventureSnapshot().save.trailStep, 0);
assert.match(store.getAdventureSnapshot().storageWarning, /could not read/);
unsubscribe();
console.log(
  'PASS: real save adapter, SSR hydration snapshot, saved bookmark retained on load, restart preserves collectibles, legacy saves untouched, quota failure/recovery, cross-tab refresh and malformed JSON.',
);

// A temporary storage read failure must never replace a valid passport with
// progress derived from the empty fallback. Storage may still accept writes.
const storedBeforeReadError = JSON.stringify({
  ...emptyAdventure(), lastPlace: 'oval', collected: ['rose']
});
storage.set('wh-adventure-v1', storedBeforeReadError);
const get = localStorage.getItem;
localStorage.getItem = () => { throw Error('storage unavailable'); };
const isolated = await import('../.qa/adventure-store.mjs?denied');
assert.match(isolated.getAdventureSnapshot().storageWarning, /could not read/);
localStorage.getItem = get;
isolated.updateAdventure((old) => ({ ...old, favorites: ['rose'] }));
assert.equal(storage.get('wh-adventure-v1'), storedBeforeReadError);
assert.deepEqual(isolated.getAdventureSnapshot().save.favorites, ['rose']);
assert.match(isolated.getAdventureSnapshot().storageWarning, /could not read/);

// A malformed save is also recoverable. Leave the original bytes in place.
storage.set('wh-adventure-v1', '{incomplete');
const damaged = await import('../.qa/adventure-store.mjs?damaged');
damaged.updateAdventure((old) => ({ ...old, trailActive: true }));
assert.equal(storage.get('wh-adventure-v1'), '{incomplete');
assert.ok(damaged.getAdventureSnapshot().save.trailActive);

// Storage events from a different area must not discard local session progress.
const stop = isolated.subscribeAdventure(() => {});
window.dispatchEvent(Object.assign(new Event('storage'), {
  key: 'wh-adventure-v1', storageArea: {},
}));
assert.deepEqual(isolated.getAdventureSnapshot().save.favorites, ['rose']);
storage.set('wh-adventure-v1', storedBeforeReadError);
window.dispatchEvent(Object.assign(new Event('storage'), {
  key: 'wh-adventure-v1', storageArea: localStorage,
}));
assert.equal(isolated.getAdventureSnapshot().save.lastPlace, 'oval');
isolated.updateAdventure((old) => ({ ...old, favorites: ['blue'] }));
assert.deepEqual(JSON.parse(storage.get('wh-adventure-v1')).collected, ['rose']);
assert.deepEqual(JSON.parse(storage.get('wh-adventure-v1')).favorites, ['blue']);
stop();
console.log('PASS: protected unreadable saves, isolated storage events and verified recovery.');
