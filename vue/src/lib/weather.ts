import type {
  CurrentConditions,
  DayPoint,
  Forecast,
  Glyph,
  HourPoint,
  IconKind,
  SkyKind,
  Unit,
} from './types';

const SUN = 'M32 18a14 14 0 1 1 0 28a14 14 0 1 1 0-28';
const SUN_RAYS = 'M32 4v7M32 53v7M4 32h7M53 32h7M12 12l5 5M47 47l5 5M12 52l5-5M47 17l5-5';
const MOON = 'M40 12a16 16 0 1 0 10 28 12 12 0 1 1-10-28z';
const STAR = 'M50 14l1 2.4 2.6.2-2 1.7.7 2.5-2.3-1.4-2.3 1.4.7-2.5-2-1.7 2.6-.2z';
const CLOUD = 'M18 46h26c6 0 10-5 8-11-1-4-5-7-9-7 0-8-7-13-14-11-6 2-8 8-7 13-5 1-9 5-8 11 1 4 3 5 4 5z';
const PEEK_SUN = 'M22 12a8 8 0 1 1 0 16a8 8 0 1 1 0-16';
const PEEK_RAYS = 'M22 2v5M8 20H3M13 9l-4-4';
const PEEK_MOON = 'M30 12a8 8 0 1 0 2 15.2A6.2 6.2 0 1 1 30 12z';
const DRIZZLE = 'M24 50v5M32 49v5M40 50v5';
const RAIN = 'M24 49v8M32 47v10M40 49v8';
const BOLT = 'M34 38h-8l7-14h-9l14 20h-8l6 12 10-18z';
const FOG = 'M14 26h36M11 34h42M16 42h32';

const LABELS: Record<number, string> = {
  0: 'Céu limpo',
  1: 'Quase limpo',
  2: 'Parcialmente nublado',
  3: 'Nublado',
  45: 'Neblina',
  48: 'Neblina gelada',
  51: 'Garoa leve',
  53: 'Garoa',
  55: 'Garoa forte',
  56: 'Garoa congelante',
  57: 'Garoa congelante forte',
  61: 'Chuva leve',
  63: 'Chuva',
  65: 'Chuva forte',
  66: 'Chuva congelante',
  67: 'Chuva congelante forte',
  71: 'Neve leve',
  73: 'Neve',
  75: 'Neve forte',
  77: 'Grãos de neve',
  80: 'Pancadas de chuva',
  81: 'Pancadas moderadas',
  82: 'Pancadas fortes',
  85: 'Pancadas de neve',
  86: 'Neve forte em pancadas',
  95: 'Trovoada',
  96: 'Trovoada com granizo',
  99: 'Trovoada com granizo forte',
};

export function conditionLabel(code: number): string {
  return LABELS[code] ?? 'Condição desconhecida';
}

export function iconKind(code: number): IconKind {
  if (code === 0 || code === 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code === 51 || code === 53 || code === 55 || code === 56 || code === 57) return 'drizzle';
  if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) return 'snow';
  if (code === 95 || code === 96 || code === 99) return 'storm';
  if (
    code === 61 ||
    code === 63 ||
    code === 65 ||
    code === 66 ||
    code === 67 ||
    code === 80 ||
    code === 81 ||
    code === 82
  ) {
    return 'rain';
  }
  return 'cloudy';
}

export function skyKind(code: number, isDay: boolean): SkyKind {
  const icon = iconKind(code);
  if (icon === 'storm') return 'storm';
  const family = icon === 'clear' ? 'clear' : icon === 'partly' ? 'partly' : icon === 'cloudy' ? 'cloudy' : icon === 'fog' ? 'fog' : icon === 'snow' ? 'snow' : 'rain';
  return `${family}-${isDay ? 'day' : 'night'}`;
}

export function describeWeather(code: number, isDay: boolean): { label: string; icon: IconKind; sky: SkyKind } {
  return {
    label: conditionLabel(code),
    icon: iconKind(code),
    sky: skyKind(code, isDay),
  };
}

export function weatherGlyph(icon: IconKind, isDay: boolean): Glyph {
  if (icon === 'clear') {
    return isDay
      ? { fills: [SUN], strokes: [{ d: SUN_RAYS, width: 3 }] }
      : { fills: [MOON, STAR], strokes: [] };
  }
  if (icon === 'partly') {
    return isDay
      ? { fills: [PEEK_SUN, CLOUD], strokes: [{ d: PEEK_RAYS, width: 3 }] }
      : { fills: [PEEK_MOON, CLOUD], strokes: [] };
  }
  if (icon === 'cloudy') return { fills: [CLOUD], strokes: [] };
  if (icon === 'fog') return { fills: [], strokes: [{ d: FOG, width: 3.2 }] };
  if (icon === 'drizzle') return { fills: [CLOUD], strokes: [{ d: DRIZZLE, width: 3 }] };
  if (icon === 'rain') return { fills: [CLOUD], strokes: [{ d: RAIN, width: 3 }] };
  if (icon === 'snow') {
    return {
      fills: [CLOUD, 'M22 51a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0', 'M31 55.2a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0', 'M40 49.6a2.1 2.1 0 1 0 4.2 0a2.1 2.1 0 1 0-4.2 0'],
      strokes: [],
    };
  }
  return { fills: [CLOUD, BOLT], strokes: [] };
}

export function toUnit(celsius: number, unit: Unit): number {
  if (unit === 'fahrenheit') return (celsius * 9) / 5 + 32;
  return celsius;
}

export function formatTemp(celsius: number, unit: Unit): string {
  return `${Math.round(toUnit(celsius, unit))}°`;
}

export function formatWind(kmh: number): string {
  return `${Math.round(kmh)} km/h`;
}

export function formatPercent(value: number | null): string {
  if (value === null || Number.isNaN(value)) return '—';
  return `${Math.round(value)}%`;
}

export function nextHours(hours: HourPoint[], currentTime: string, count = 24): HourPoint[] {
  const hourKey = currentTime.slice(0, 13);
  const index = hours.findIndex((hour) => hour.time.slice(0, 13) === hourKey);
  const start = index === -1 ? 0 : index;
  return hours.slice(start, start + count);
}

export function todayKey(currentTime: string): string {
  return currentTime.slice(0, 10);
}

export function addIsoDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

export function dayLabel(date: string, today: string): string {
  if (date === today) return 'Hoje';
  if (date === addIsoDays(today, 1)) return 'Amanhã';
  return weekdayLabel(date);
}

export function weekdayLabel(date: string): string {
  const [year, month, day] = date.split('-').map(Number);
  const utc = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
  const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' }).format(utc);
  const clean = label.replace('.', '');
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function longDate(currentTime: string): string {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(utcDate(currentTime.slice(0, 10)));
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function clockLabel(iso: string): string {
  const time = iso.split('T')[1] ?? '';
  return time.slice(0, 5);
}

export function temperatureDomain(days: DayPoint[]): { min: number; max: number } {
  if (days.length === 0) return { min: 0, max: 1 };
  const min = Math.min(...days.map((day) => day.tempMin));
  const max = Math.max(...days.map((day) => day.tempMax));
  if (min === max) return { min: min - 1, max: max + 1 };
  return { min, max };
}

export function rangePercents(
  min: number,
  max: number,
  domainMin: number,
  domainMax: number,
): { left: number; width: number } {
  const span = Math.max(domainMax - domainMin, 1);
  const left = clamp(((min - domainMin) / span) * 100, 0, 100);
  const width = clamp(((max - min) / span) * 100, 6, 100);
  return { left, width: Math.min(width, 100 - left) };
}

export function parseForecast(payload: unknown): Forecast {
  if (!isRecord(payload)) throw new Error('Resposta inválida');
  const current = payload['current'];
  const hourly = payload['hourly'];
  const daily = payload['daily'];
  if (!isRecord(current) || !isRecord(hourly) || !isRecord(daily)) {
    throw new Error('Previsão incompleta');
  }

  const parsedCurrent: CurrentConditions = {
    time: asString(current['time']),
    temperature: asNumber(current['temperature_2m']),
    apparentTemperature: asNumber(current['apparent_temperature']),
    humidity: asNumber(current['relative_humidity_2m']),
    windSpeed: asNumber(current['wind_speed_10m']),
    weatherCode: asNumber(current['weather_code']),
    isDay: asBool(current['is_day'], true),
  };

  const hourlyTimes = asArray(hourly['time']);
  const hourlyTemps = asArray(hourly['temperature_2m']);
  const hourlyCodes = asArray(hourly['weather_code']);
  const hourlyPrecip = asArray(hourly['precipitation_probability']);
  const hourlyDay = asArray(hourly['is_day']);
  const hours: HourPoint[] = hourlyTimes.map((time, index) => ({
    time: asString(time),
    temperature: asNumber(hourlyTemps[index]),
    weatherCode: asNumber(hourlyCodes[index]),
    precipitationProbability: asNumberOrNull(hourlyPrecip[index]),
    isDay: asBool(hourlyDay[index], true),
  }));

  const dailyTimes = asArray(daily['time']);
  const dailyCodes = asArray(daily['weather_code']);
  const dailyMax = asArray(daily['temperature_2m_max']);
  const dailyMin = asArray(daily['temperature_2m_min']);
  const dailyPrecip = asArray(daily['precipitation_probability_max']);
  const sunrise = asArray(daily['sunrise']);
  const sunset = asArray(daily['sunset']);
  const days: DayPoint[] = dailyTimes.map((date, index) => ({
    date: asString(date),
    weatherCode: asNumber(dailyCodes[index]),
    tempMax: asNumber(dailyMax[index]),
    tempMin: asNumber(dailyMin[index]),
    precipitationProbability: asNumberOrNull(dailyPrecip[index]),
    sunrise: asString(sunrise[index]),
    sunset: asString(sunset[index]),
  }));

  return {
    timezone: asString(payload['timezone']),
    current: parsedCurrent,
    hourly: hours,
    daily: days,
  };
}

function utcDate(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function asNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function asBool(value: unknown, fallback: boolean): boolean {
  if (value === 1 || value === true) return true;
  if (value === 0 || value === false) return false;
  return fallback;
}
