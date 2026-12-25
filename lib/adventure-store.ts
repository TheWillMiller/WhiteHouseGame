import {
  ADVENTURE_KEY,
  cleanAdventure,
  emptyAdventure,
  type AdventureSave,
} from './adventure';

type Snapshot = {
  save: AdventureSave;
  loaded: boolean;
  storageWarning: string;
};
const serverSnapshot: Snapshot = {
  save: emptyAdventure(),
  loaded: false,
  storageWarning: '',
};
let snapshot: Snapshot | undefined;
// A failed read means this tab has no trustworthy base for its first write.
let sessionOnly = false;
const listeners = new Set<() => void>();

export const getServerAdventure = () => serverSnapshot;
export function getAdventureSnapshot(): Snapshot {
  if (snapshot) return snapshot;
  try {
    snapshot = {
      save: cleanAdventure(
        JSON.parse(localStorage.getItem(ADVENTURE_KEY) || '{}'),
      ),
      loaded: true,
      storageWarning: '',
    };
    sessionOnly = false;
  } catch {
    sessionOnly = true;
    snapshot = {
      save: emptyAdventure(),
      loaded: true,
      storageWarning:
        'Adventure progress is available for this visit. This browser could not read its saved adventure.',
    };
  }
  return snapshot;
}
export function updateAdventure(change: (old: AdventureSave) => AdventureSave) {
  const previous = getAdventureSnapshot();
  const save = change(previous.save);
  if (save === previous.save) return;
  if (sessionOnly) {
    snapshot = { ...previous, save };
    listeners.forEach((notify) => notify());
    return;
  }
  let storageWarning = '';
  try {
    localStorage.setItem(ADVENTURE_KEY, JSON.stringify(save));
  } catch {
    storageWarning =
      'Adventure progress is available for this visit, but this browser could not save it.';
  }
  snapshot = { save, loaded: true, storageWarning };
  listeners.forEach((notify) => notify());
}
function storageChanged(event: StorageEvent) {
  if (event.key !== ADVENTURE_KEY && event.key !== null) return;
  if (event.storageArea) {
    try {
      if (event.storageArea !== localStorage) return;
    } catch {
      return;
    }
  }
  snapshot = undefined;
  listeners.forEach((notify) => notify());
}
export function subscribeAdventure(notify: () => void) {
  if (listeners.size === 0) window.addEventListener('storage', storageChanged);
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
    if (listeners.size === 0)
      window.removeEventListener('storage', storageChanged);
  };
}
