import {
  destinations,
  floors,
  type Destination,
  type Place,
} from './world-data';

export const ADVENTURE_KEY = 'wh-adventure-v1';
export const TRAIL = [
  {
    place: 'colonnade',
    title: 'A very long guest list',
    clue: 'Find the open-air gallery where presidents line up without a single campaign speech.',
    hint: 'Look along the West Colonnade.',
    souvenir: 'Pocket portrait',
    symbol: '▣',
  },
  {
    place: 'rose',
    title: 'Stop and smell the…',
    clue: 'Between the Residence and the West Wing, a garden lends its name to a flower.',
    hint: 'The Rose Garden is just south of the colonnade.',
    souvenir: 'Golden rose',
    symbol: '✿',
  },
  {
    place: 'pool',
    title: 'Executive downtime',
    clue: 'Trade the briefing for a splash. A putting green is this outdoor spot’s neighbor.',
    hint: 'Head southwest to Pool & putting green.',
    souvenir: 'Lucky golf ball',
    symbol: '◉',
  },
  {
    place: 'helipad',
    title: 'A presidential landing',
    clue: 'No boarding pass needed: find the stone landing pad marked by the presidential seal.',
    hint: 'Find the South Lawn helipad on the Grounds map.',
    souvenir: 'Rotor pin',
    symbol: '✥',
  },
  {
    place: 'library',
    title: 'A quieter kind of story',
    clue: 'Leave the lawn for the Ground floor. Here the shelves do most of the talking.',
    hint: 'Visit the Library, one floor below the state rooms.',
    souvenir: 'Gilt bookmark',
    symbol: '▤',
  },
  {
    place: 'blue',
    title: 'Feeling presidential blue',
    clue: 'Find the oval drawing room nestled between its Red and Green neighbors.',
    hint: 'The Blue Room is on the State floor.',
    souvenir: 'Blue ribbon',
    symbol: '◆',
  },
  {
    place: 'press',
    title: 'One last question',
    clue: 'Rows of seats face a lectern. This is where the questions keep coming.',
    hint: 'Visit the Press Briefing Room in the West Wing.',
    souvenir: 'Press pass',
    symbol: '▥',
  },
  {
    place: 'oval',
    title: 'The desk at the end',
    clue: 'Your last souvenir awaits in the curved office at the heart of the West Wing.',
    hint: 'Find the Oval Office on the West Wing map.',
    souvenir: 'Desk-sized trophy',
    symbol: '★',
  },
] as const;

export type AdventureSave = {
  favorites: string[];
  collected: string[];
  trailStep: number;
  trailActive: boolean;
  lastPlace: string | null;
};
export const emptyAdventure = (): AdventureSave => ({
  favorites: [],
  collected: [],
  trailStep: 0,
  trailActive: false,
  lastPlace: null,
});
export function cleanAdventure(value: unknown): AdventureSave {
  const v =
    value && typeof value === 'object' ? (value as Partial<AdventureSave>) : {};
  const ids = (list: unknown, allowed: readonly string[]) =>
    Array.isArray(list)
      ? [
          ...new Set(
            list.filter(
              (id): id is string =>
                typeof id === 'string' && allowed.includes(id),
            ),
          ),
        ]
      : [];
  return {
    favorites: ids(
      v.favorites,
      destinations.map((d) => d.id),
    ),
    collected: ids(
      v.collected,
      TRAIL.map((t) => t.place),
    ),
    trailStep:
      Number.isInteger(v.trailStep) &&
      v.trailStep! >= 0 &&
      v.trailStep! <= TRAIL.length
        ? v.trailStep!
        : 0,
    trailActive: v.trailActive === true,
    lastPlace: destinations.some((d) => d.id === v.lastPlace)
      ? v.lastPlace!
      : null,
  };
}
export type Position = { zone: Place; x: number; z: number };
/** Match a room footprint (including the oval), or a small outdoor arrival area. */
export function atDestination(
  position: Position,
  destination: Destination,
): boolean {
  if (
    position.zone !== destination.zone ||
    !Number.isFinite(position.x) ||
    !Number.isFinite(position.z)
  )
    return false;
  const dx = position.x - destination.x,
    dz = position.z - destination.z;
  if (!destination.room) return Math.hypot(dx, dz) < 9;
  const { w, d, style } = destination.room;
  return style.includes('oval')
    ? (dx / (w / 2)) ** 2 + (dz / (d / 2)) ** 2 < 1
    : Math.abs(dx) < w / 2 && Math.abs(dz) < d / 2;
}
export function collectClue(
  save: AdventureSave,
  position: Position,
  playable: boolean,
): AdventureSave {
  const clue = TRAIL[save.trailStep];
  const destination = clue && destinations.find((d) => d.id === clue.place);
  if (
    !playable ||
    !save.trailActive ||
    !destination ||
    !atDestination(position, destination)
  )
    return save;
  return {
    ...save,
    trailStep: save.trailStep + 1,
    collected: [...new Set([...save.collected, clue.place])],
  };
}
export type MapFilter = 'all' | 'unvisited' | 'favorites';
export function findDestinations(
  query: string,
  floor: Place,
  filter: MapFilter,
  visited: readonly string[],
  favorites: readonly string[],
): Destination[] {
  const needle = query.trim().toLocaleLowerCase();
  return destinations.filter(
    (d) =>
      (needle
        ? `${d.name} ${d.short ?? ''} ${d.description} ${floors.find((f) => f.id === d.zone)?.label}`
            .toLocaleLowerCase()
            .includes(needle)
        : d.zone === floor) &&
      (filter !== 'unvisited' || !visited.includes(d.id)) &&
      (filter !== 'favorites' || favorites.includes(d.id)),
  );
}
export function passportBadges(
  visited: readonly string[],
  met: readonly string[],
  collected: readonly string[],
) {
  const count = (ids: string[]) =>
    ids.filter((id) => visited.includes(id)).length;
  const outdoor = destinations
    .filter((d) => d.zone === 'grounds')
    .map((d) => d.id);
  return [
    {
      name: 'First steps',
      detail: 'Discover five places',
      value: visited.length,
      goal: 5,
      symbol: '✦',
    },
    {
      name: 'Social secretary',
      detail: 'Meet five people',
      value: met.length,
      goal: 5,
      symbol: '◌',
    },
    {
      name: 'Garden party',
      detail: 'Visit both gardens and the pool',
      value: count(['rose', 'kennedy', 'pool']),
      goal: 3,
      symbol: '✿',
    },
    {
      name: 'House colors',
      detail: 'Visit the Red, Green and Blue Rooms',
      value: count(['red', 'green', 'blue']),
      goal: 3,
      symbol: '◆',
    },
    {
      name: 'Groundskeeper',
      detail: 'Discover every outdoor destination',
      value: count(outdoor),
      goal: outdoor.length,
      symbol: '⌂',
    },
    {
      name: 'Collector in chief',
      detail: 'Collect all eight trail souvenirs',
      value: collected.length,
      goal: TRAIL.length,
      symbol: '★',
    },
  ].map((b) => ({
    ...b,
    value: Math.min(b.value, b.goal),
    earned: b.value >= b.goal,
  }));
}
