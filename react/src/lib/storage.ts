import type { City, PersistedState, SavedCity, Unit } from './types';

export const STORAGE_KEY = 'horizonte.v1';
export const MAX_FAVORITES = 8;
export const MAX_RECENTS = 6;

export const DEFAULT_CITY: City = {
  id: 3448439,
  name: 'São Paulo',
  country: 'Brasil',
  admin1: 'São Paulo',
  latitude: -23.5475,
  longitude: -46.63611,
  timezone: 'America/Sao_Paulo',
};

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

export function emptyState(): PersistedState {
  return { unit: 'celsius', cities: [], lastCityId: null };
}

export function readState(storage: KeyValueStore | null): PersistedState {
  if (!storage) return emptyState();
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return emptyState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return emptyState();
  }
}

export function writeState(storage: KeyValueStore | null, state: PersistedState): void {
  if (!storage) return;
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Private mode or a full quota should not break the forecast.
  }
}

export function initialCity(state: PersistedState): City {
  return state.cities.find((city) => city.id === state.lastCityId) ?? DEFAULT_CITY;
}

export function rememberCity(cities: SavedCity[], city: City, now = Date.now()): SavedCity[] {
  const existing = cities.find((item) => item.id === city.id);
  const next: SavedCity = {
    ...city,
    favorite: existing?.favorite ?? false,
    visitedAt: now,
  };
  const merged = [next, ...cities.filter((item) => item.id !== city.id)];
  return capCities(merged);
}

export function toggleFavorite(cities: SavedCity[], city: City, now = Date.now()): SavedCity[] {
  const existing = cities.find((item) => item.id === city.id);
  if (existing?.favorite) {
    return capCities(cities.map((item) => (item.id === city.id ? { ...item, favorite: false } : item)));
  }
  const next: SavedCity = {
    ...city,
    favorite: true,
    visitedAt: existing?.visitedAt ?? now,
  };
  return capCities([next, ...cities.filter((item) => item.id !== city.id)]);
}

export function splitSaved(cities: SavedCity[]): { favorites: SavedCity[]; recents: SavedCity[] } {
  const byVisit = (left: SavedCity, right: SavedCity) => right.visitedAt - left.visitedAt;
  return {
    favorites: cities.filter((city) => city.favorite).sort(byVisit),
    recents: cities.filter((city) => !city.favorite).sort(byVisit),
  };
}

export function cityFromCoords(latitude: number, longitude: number): City {
  const lat = Math.round(latitude * 100) / 100;
  const lon = Math.round(longitude * 100) / 100;
  return {
    id: coordinateId(lat, lon),
    name: 'Minha localização',
    country: formatCoordinates(lat, lon),
    admin1: '',
    latitude: lat,
    longitude: lon,
    timezone: '',
  };
}

export function formatCoordinates(latitude: number, longitude: number): string {
  const latHemisphere = latitude >= 0 ? 'N' : 'S';
  const lonHemisphere = longitude >= 0 ? 'L' : 'O';
  return `${formatDegree(latitude)}° ${latHemisphere}, ${formatDegree(longitude)}° ${lonHemisphere}`;
}

export function cityRegion(city: City): string {
  return city.admin1 && city.admin1 !== city.name ? city.admin1 : '';
}

export function cityLabel(city: City): string {
  return [city.name, cityRegion(city), city.country].filter(Boolean).join(', ');
}

export function cityMeta(city: City): string {
  return [cityRegion(city), city.country].filter(Boolean).join(', ');
}

export function requestCoordinates(geolocation: Geolocation): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 60_000,
    });
  });
}

export function errorCode(error: unknown): number {
  if (typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'number') {
    return error.code;
  }
  return -1;
}

export function geolocationErrorMessage(code: number | null): string {
  if (code === null) return 'Seu navegador não oferece geolocalização. Busque uma cidade.';
  if (code === 1) return 'Permissão de localização negada. A previsão atual foi mantida.';
  if (code === 2) return 'Não foi possível determinar sua posição. A previsão atual foi mantida.';
  if (code === 3) return 'A localização demorou demais. Tente de novo ou busque uma cidade.';
  return 'Não foi possível usar sua localização. A previsão atual foi mantida.';
}

export function parseCities(payload: unknown): City[] {
  if (!isRecord(payload) || !Array.isArray(payload['results'])) return [];
  return payload['results'].flatMap((item) => {
    if (!isRecord(item)) return [];
    if (typeof item['id'] !== 'number' || typeof item['name'] !== 'string') return [];
    if (typeof item['latitude'] !== 'number' || typeof item['longitude'] !== 'number') return [];
    const city: City = {
      id: item['id'],
      name: item['name'],
      country: typeof item['country'] === 'string' ? item['country'] : '',
      admin1: typeof item['admin1'] === 'string' ? item['admin1'] : '',
      latitude: item['latitude'],
      longitude: item['longitude'],
      timezone: typeof item['timezone'] === 'string' ? item['timezone'] : '',
    };
    return [city];
  });
}

function capCities(cities: SavedCity[]): SavedCity[] {
  const favorites = cities.filter((city) => city.favorite).slice(0, MAX_FAVORITES);
  const favoriteIds = new Set(favorites.map((city) => city.id));
  const recents = cities.filter((city) => !city.favorite && !favoriteIds.has(city.id)).slice(0, MAX_RECENTS);
  return [...favorites, ...recents];
}

function coordinateId(latitude: number, longitude: number): number {
  const latPart = Math.round((latitude + 90) * 100);
  const lonPart = Math.round((longitude + 180) * 100);
  return -(latPart * 100000 + lonPart);
}

function formatDegree(value: number): string {
  return Math.abs(value).toFixed(2).replace('.', ',');
}

function normalizeState(value: unknown): PersistedState {
  if (!isRecord(value)) return emptyState();
  const unit: Unit = value['unit'] === 'fahrenheit' ? 'fahrenheit' : 'celsius';
  const cities = Array.isArray(value['cities']) ? value['cities'].filter(isSavedCity) : [];
  const lastCityId = typeof value['lastCityId'] === 'number' ? value['lastCityId'] : null;
  return { unit, cities, lastCityId };
}

function isSavedCity(value: unknown): value is SavedCity {
  if (!isRecord(value)) return false;
  return (
    typeof value['id'] === 'number' &&
    typeof value['name'] === 'string' &&
    typeof value['latitude'] === 'number' &&
    typeof value['longitude'] === 'number' &&
    typeof value['favorite'] === 'boolean' &&
    typeof value['visitedAt'] === 'number'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
