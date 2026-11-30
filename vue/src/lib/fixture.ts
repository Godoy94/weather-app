import type { City } from './types';

export const lisbon: City = {
  id: 2267057,
  name: 'Lisboa',
  country: 'Portugal',
  admin1: 'Lisboa',
  latitude: 38.71667,
  longitude: -9.13333,
  timezone: 'Europe/Lisbon',
};

function hourlySeries(length: number): Record<string, unknown[]> {
  const time: string[] = [];
  const temperature: number[] = [];
  const codes: number[] = [];
  const precip: number[] = [];
  const isDay: number[] = [];
  const start = Date.UTC(2026, 10, 30, 0, 0, 0);
  for (let index = 0; index < length; index += 1) {
    const stamp = new Date(start + index * 60 * 60 * 1000).toISOString().slice(0, 16);
    const hour = Number(stamp.slice(11, 13));
    time.push(stamp);
    temperature.push(18 + (index % 7));
    codes.push(index % 5 === 0 ? 61 : 2);
    precip.push((index * 7) % 100);
    isDay.push(hour >= 6 && hour < 18 ? 1 : 0);
  }
  return {
    time,
    temperature_2m: temperature,
    weather_code: codes,
    precipitation_probability: precip,
    is_day: isDay,
  };
}

export const forecastFixture = {
  timezone: 'America/Sao_Paulo',
  current: {
    time: '2026-11-30T10:45',
    temperature_2m: 25.4,
    relative_humidity_2m: 71,
    apparent_temperature: 29.1,
    weather_code: 2,
    wind_speed_10m: 12.4,
    is_day: 1,
  },
  hourly: hourlySeries(48),
  daily: {
    time: ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06'],
    weather_code: [2, 3, 61, 0, 95, 45, 1],
    temperature_2m_max: [29, 28, 24, 30, 26, 22, 27],
    temperature_2m_min: [19, 18, 17, 18, 16, 15, 17],
    precipitation_probability_max: [10, 20, 80, 0, 60, 30, 5],
    sunrise: [
      '2026-11-30T05:12',
      '2026-12-01T05:12',
      '2026-12-02T05:12',
      '2026-12-03T05:13',
      '2026-12-04T05:13',
      '2026-12-05T05:13',
      '2026-12-06T05:14',
    ],
    sunset: [
      '2026-11-30T18:34',
      '2026-12-01T18:35',
      '2026-12-02T18:35',
      '2026-12-03T18:36',
      '2026-12-04T18:36',
      '2026-12-05T18:37',
      '2026-12-06T18:37',
    ],
  },
};
