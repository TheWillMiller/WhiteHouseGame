'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  Bookmark,
  Check,
  Compass,
  Search,
  Star,
  Trophy,
  X,
} from 'lucide-react';
import type { GameState } from '@/lib/game';
import { destinations, floors, type Place } from '@/lib/world-data';
import {
  TRAIL,
  atDestination,
  collectClue,
  findDestinations,
  passportBadges,
  type AdventureSave,
  type MapFilter,
} from '@/lib/adventure';
import {
  getAdventureSnapshot,
  getServerAdventure,
  subscribeAdventure,
  updateAdventure,
} from '@/lib/adventure-store';

export function useAdventure(state: GameState, playable: boolean) {
  const snapshot = useSyncExternalStore(
    subscribeAdventure,
    getAdventureSnapshot,
    getServerAdventure,
  );
  const { loaded } = snapshot;
  const { zone, x, z, location } = state;
  const moved = useRef(false);
  useEffect(() => {
    if (!loaded || !playable) return;
    if (zone !== 'grounds' || Math.hypot(x, z - 38) > 1) moved.current = true;
    if (!moved.current) return; // Keep the previous visit available at the starting screen.
    const place = destinations.find(
      (d) => d.name === location && atDestination({ zone, x, z }, d),
    );
    if (place)
      updateAdventure((old) =>
        old.lastPlace === place.id ? old : { ...old, lastPlace: place.id },
      );
  }, [zone, x, z, location, loaded, playable]);
  return { ...snapshot, setSave: updateAdventure };
}

export function AdventureDesk({
  save,
  visited,
  met,
  warning,
  onTrail,
  onPause,
  onRestart,
  onTravel,
}: {
  save: AdventureSave;
  visited: string[];
  met: string[];
  warning: string;
  onTrail: () => void;
  onPause: () => void;
  onRestart: () => void;
  onTravel: (id: string) => void;
}) {
  const badges = passportBadges(visited, met, save.collected);
  const last = destinations.find((d) => d.id === save.lastPlace);
  const complete = save.trailStep === TRAIL.length;
  return (
    <div className="adventure-desk">
      {warning && <output className="adventure-warning">{warning}</output>}
      <section className="trail-invitation">
        <div className="adventure-kicker">
          <Compass size={17} /> A LITTLE EXECUTIVE DETOUR
        </div>
        <h3>The souvenir trail</h3>
        <p>
          Eight riddles. Eight pocket-sized prizes. Follow the clues through the
          existing estate and collect each souvenir when you arrive. Walk,
          drive, or use the map; there is no timer.
        </p>
        <div className="adventure-actions">
          <button onClick={complete ? onRestart : onTrail}>
            {complete
              ? 'Replay souvenir trail'
              : save.trailStep
                ? `Continue trail · ${save.trailStep}/8`
                : 'Start souvenir trail'}
          </button>
          {save.trailActive && <button onClick={onPause}>Pause trail</button>}
          {!complete && save.trailStep > 0 && (
            <button onClick={onRestart}>Restart trail</button>
          )}
        </div>
        <small>
          Clue progress saves automatically. Restarting keeps your souvenirs and
          badges.
        </small>
      </section>
      {last && (
        <section className="return-visit">
          <Bookmark size={22} />
          <div>
            <h3>Pick up your visit</h3>
            <p>
              {last.name} · {floors.find((f) => f.id === last.zone)?.label}
            </p>
            <small>Return to this place’s safe arrival point.</small>
          </div>
          <button onClick={() => onTravel(last.id)}>
            Return to {last.short ?? last.name}
          </button>
        </section>
      )}
      <div className="passport-heading">
        <div>
          <div className="adventure-kicker">EXPLORER PASSPORT</div>
          <h3>Your estate, discovered</h3>
        </div>
        <span>
          {badges.filter((b) => b.earned).length}/{badges.length} badges
        </span>
      </div>
      <p className="passport-counts">
        {visited.length}/{destinations.length} places discovered · {met.length}{' '}
        people met · {save.collected.length}/8 souvenirs
      </p>
      <div className="passport-badges">
        {badges.map((b) => (
          <section
            key={b.name}
            className={b.earned ? 'earned' : ''}
            aria-label={`${b.name}: ${b.earned ? 'earned' : `${b.value} of ${b.goal}`}`}
          >
            <span className="badge-symbol" aria-hidden="true">
              {b.symbol}
            </span>
            <div>
              <h4>
                {b.name}
                {b.earned && <Check size={15} />}
              </h4>
              <p>{b.detail}</p>
              <progress
                value={b.value}
                max={b.goal}
                aria-label={`${b.name} progress`}
              />
              <small>{b.earned ? 'STAMPED' : `${b.value} / ${b.goal}`}</small>
            </div>
          </section>
        ))}
      </div>
      <h3 className="souvenir-title">
        The souvenir cabinet <span>{save.collected.length}/8</span>
      </h3>
      <div className="souvenir-grid">
        {TRAIL.map((t, i) => {
          const found = save.collected.includes(t.place);
          return (
            <div key={t.place} className={found ? 'found' : ''}>
              <span aria-hidden="true">{found ? t.symbol : '?'}</span>
              <strong>{found ? t.souvenir : `Souvenir ${i + 1}`}</strong>
              <small>
                {found
                  ? destinations.find((d) => d.id === t.place)?.name
                  : 'Follow the trail to reveal'}
              </small>
            </div>
          );
        })}
      </div>
      <p className="adventure-footnote">
        Fictional keepsakes for this unofficial adventure. Saved on this device
        alongside your existing discovery journal.
      </p>
    </div>
  );
}

export function TrailGuide({
  save,
  state,
  playable,
  onChange,
  onDesk,
  onPause,
}: {
  save: AdventureSave;
  state: GameState;
  playable: boolean;
  onChange: (change: (old: AdventureSave) => AdventureSave) => void;
  onDesk: () => void;
  onPause: () => void;
}) {
  const [hintStep, setHintStep] = useState<number | null>(null),
    [collapsed, setCollapsed] = useState(false),
    [reward, setReward] = useState('');
  const clue = TRAIL[save.trailStep];
  const destination = clue && destinations.find((d) => d.id === clue.place)!;
  const arrived = destination && playable && atDestination(state, destination);
  const hint = hintStep === save.trailStep;
  const collect = () => {
    // Recheck against the latest save so rapid repeat clicks cannot award the next clue.
    const step = save.trailStep;
    if (!arrived) return;
    onChange((old) =>
      old.trailStep === step ? collectClue(old, state, playable) : old,
    );
    setReward(`${clue.souvenir} added to your cabinet.`);
  };
  return (
    <aside
      className={`trail-guide${collapsed ? ' collapsed' : ''}`}
      aria-label="Souvenir trail"
    >
      <div className="trail-top">
        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand trail clue' : 'Collapse trail clue'}
        >
          <Compass size={17} />{' '}
          {clue ? `Clue ${save.trailStep + 1} of 8` : 'Trail complete'}{' '}
          <span>{collapsed ? '+' : '−'}</span>
        </button>
        <button onClick={onPause} aria-label="Pause souvenir trail">
          <X size={17} />
        </button>
      </div>
      {!collapsed && (
        <>
          {clue ? (
            <>
              <h3>{clue.title}</h3>
              <p>{clue.clue}</p>
              {hint && <p className="trail-hint">{clue.hint}</p>}
              <div className="trail-buttons">
                <button
                  onClick={() => setHintStep(hint ? null : save.trailStep)}
                  aria-expanded={hint}
                >
                  {hint ? 'Hide hint' : 'Need a hint?'}
                </button>
                <button onClick={onDesk} aria-label="Open explorer passport">
                  Passport
                </button>
              </div>
              <button
                className="collect-souvenir"
                disabled={!arrived}
                onClick={collect}
              >
                {arrived ? 'Collect souvenir' : 'Find the place to collect'}
              </button>
            </>
          ) : (
            <>
              <Trophy className="trail-trophy" size={30} />
              <h3>Collector in chief!</h3>
              <p>
                Eight clues solved. Your desk-sized trophy is ready for its very
                important desk.
              </p>
              <button className="collect-souvenir" onClick={onDesk}>
                Open your passport
              </button>
            </>
          )}
          <output className="trail-reward">{reward}</output>
        </>
      )}
    </aside>
  );
}

export function DestinationBrowser({
  floor,
  visited,
  favorites,
  onFavorite,
  onTravel,
}: {
  floor: Place;
  visited: string[];
  favorites: string[];
  onFavorite: (id: string) => void;
  onTravel: (id: string) => void;
}) {
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState<MapFilter>('all');
  const matches = findDestinations(query, floor, filter, visited, favorites);
  return (
    <div className="destination-browser">
      <label className="destination-search">
        <Search size={17} />
        <span className="sr-only">Search all destinations</span>
        <input
          type="search"
          placeholder="Search every floor…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="destination-filters" aria-label="Filter destinations">
        {(
          [
            ['all', 'All'],
            ['unvisited', 'Undiscovered'],
            ['favorites', 'Favorites'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {favorites.length > 0 && !query && filter === 'all' && (
        <div
          className="favorite-shortcuts"
          aria-label="Favorite travel shortcuts"
        >
          <small>QUICK RETURNS · ALL FLOORS</small>
          {favorites.map((id) => {
            const place = destinations.find((d) => d.id === id)!;
            return (
              <button key={id} onClick={() => onTravel(id)}>
                <Star size={13} />
                {place.short ?? place.name}
              </button>
            );
          })}
        </div>
      )}
      <output className="destination-count">
        {matches.length} {matches.length === 1 ? 'place' : 'places'} ·{' '}
        {query.trim()
          ? 'all floors'
          : floors.find((f) => f.id === floor)?.label}
      </output>
      <div className="destination-list adventure-destinations">
        {matches.map((d) => (
          <div className="destination-row" key={d.id}>
            <button
              onClick={() => onTravel(d.id)}
              aria-label={`Visit ${d.name}`}
            >
              <div>
                <strong>
                  {d.name}
                  {visited.includes(d.id) && (
                    <Check size={14} aria-label="Discovered" />
                  )}
                </strong>
                <small>
                  {query.trim()
                    ? `${floors.find((f) => f.id === d.zone)?.label} · `
                    : ''}
                  {d.description}
                </small>
              </div>
            </button>
            <button
              className="favorite-toggle"
              aria-label={`${favorites.includes(d.id) ? 'Unfavorite' : 'Favorite'} ${d.name}`}
              aria-pressed={favorites.includes(d.id)}
              onClick={() => onFavorite(d.id)}
            >
              <Star
                size={18}
                fill={favorites.includes(d.id) ? 'currentColor' : 'none'}
              />
            </button>
          </div>
        ))}
      </div>
      {!matches.length && (
        <div className="destination-empty">
          <p>
            {filter === 'favorites'
              ? 'No favorites here yet. Star a destination to keep it close.'
              : filter === 'unvisited'
                ? 'No undiscovered places match this view.'
                : 'No places match that search.'}
          </p>
          <button
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
          >
            Show this floor
          </button>
        </div>
      )}
    </div>
  );
}
