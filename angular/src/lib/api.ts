import type { City } from './types';

export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

export const CURRENT_FIELDS =
  'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day';
export const HOURLY_FIELDS = 'temperature_2m,weather_code,precipitation_probability,is_day';
export const DAILY_FIELDS =
  'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset';

export function forecastParams(city: City): Record<string, string | number> {
  return {
    latitude: roundCoord(city.latitude),
    longitude: roundCoord(city.longitude),
    current: CURRENT_FIELDS,
    hourly: HOURLY_FIELDS,
    daily: DAILY_FIELDS,
    timezone: 'auto',
    forecast_days: 7,
    wind_speed_unit: 'kmh',
  };
}

export function searchParams(name: string): Record<string, string | number> {
  return {
    name: name.trim(),
    count: 6,
    language: 'pt',
    format: 'json',
  };
}

export function buildUrl(base: string, params: Record<string, string | number>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    search.set(key, String(value));
  }
  return `${base}?${search.toString()}`;
}

function roundCoord(value: number): number {
  return Math.round(value * 10000) / 10000;
}
