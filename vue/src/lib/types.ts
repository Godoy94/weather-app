export type Unit = 'celsius' | 'fahrenheit';

export type SearchPhase = 'idle' | 'loading' | 'ready' | 'error';

export type IconKind =
  | 'clear'
  | 'partly'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'storm';

export type SkyKind =
  | 'clear-day'
  | 'clear-night'
  | 'partly-day'
  | 'partly-night'
  | 'cloudy-day'
  | 'cloudy-night'
  | 'fog-day'
  | 'fog-night'
  | 'rain-day'
  | 'rain-night'
  | 'snow-day'
  | 'snow-night'
  | 'storm';

export interface City {
  id: number;
  name: string;
  country: string;
  admin1: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface SavedCity extends City {
  favorite: boolean;
  visitedAt: number;
}

export interface CurrentConditions {
  time: string;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  weatherCode: number;
  isDay: boolean;
}

export interface HourPoint {
  time: string;
  temperature: number;
  weatherCode: number;
  precipitationProbability: number | null;
  isDay: boolean;
}

export interface DayPoint {
  date: string;
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationProbability: number | null;
  sunrise: string;
  sunset: string;
}

export interface Forecast {
  timezone: string;
  current: CurrentConditions;
  hourly: HourPoint[];
  daily: DayPoint[];
}

export interface PersistedState {
  unit: Unit;
  cities: SavedCity[];
  lastCityId: number | null;
}

export interface GlyphStroke {
  d: string;
  width: number;
}

export interface Glyph {
  fills: string[];
  strokes: GlyphStroke[];
}
