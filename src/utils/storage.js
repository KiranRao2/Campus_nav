import { DEFAULT_BARRIERS, DEFAULT_SCHEDULE } from '../data/campusData';

const KEYS = {
  CUSTOM_PLACES: 'scn_custom_places_v1',
  FAVORITES: 'scn_favorites_v1',
  SCHEDULE: 'scn_schedule_v1',
  BARRIERS: 'scn_barriers_v1',
  PREFERENCES: 'scn_preferences_v1',
  SAVED_ROUTES: 'scn_saved_routes_v1',
};

function safeRead(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function loadCustomPlaces() {
  return safeRead(KEYS.CUSTOM_PLACES, [
    {
      id: 'cp_1',
      label: 'Bike Rack B3',
      buildingId: 'turing',
      note: 'Covered rack right outside south robotics door',
      category: 'Bike & Gear',
    },
    {
      id: 'cp_2',
      label: 'Window Study Desk',
      buildingId: 'library',
      note: 'Floor 3 northeast corner with dual outlets',
      category: 'Study Spot',
    },
  ]);
}

export function saveCustomPlaces(places) {
  safeWrite(KEYS.CUSTOM_PLACES, places);
}

export function loadFavorites() {
  return safeRead(KEYS.FAVORITES, ['library', 'turing', 'union']);
}

export function saveFavorites(ids) {
  safeWrite(KEYS.FAVORITES, ids);
}

export function loadSchedule() {
  return safeRead(KEYS.SCHEDULE, DEFAULT_SCHEDULE);
}

export function saveSchedule(items) {
  safeWrite(KEYS.SCHEDULE, items);
}

export function loadBarriers() {
  return safeRead(KEYS.BARRIERS, DEFAULT_BARRIERS);
}

export function saveBarriers(barriers) {
  safeWrite(KEYS.BARRIERS, barriers);
}

export function loadPreferences() {
  return safeRead(KEYS.PREFERENCES, {
    pace: 'standard',
    defaultOriginId: 'transit_hub',
    stepFreePreferred: false,
    simulatedHour: 11,
  });
}

export function savePreferences(prefs) {
  safeWrite(KEYS.PREFERENCES, prefs);
}

export function loadSavedRoutes() {
  return safeRead(KEYS.SAVED_ROUTES, [
    { id: 'sr_1', fromId: 'transit_hub', toId: 'turing', mode: 'fastest', label: 'Morning Commute' },
    { id: 'sr_2', fromId: 'turing', toId: 'library', mode: 'sheltered', label: 'Covered Study Walk' },
  ]);
}

export function saveSavedRoutes(routes) {
  safeWrite(KEYS.SAVED_ROUTES, routes);
}
