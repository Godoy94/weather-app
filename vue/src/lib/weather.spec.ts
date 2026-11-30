import { describe, expect, it } from 'vitest';
import { buildUrl, forecastParams } from './api';
import { forecastFixture, lisbon } from './fixture';
import {
  DEFAULT_CITY,
  cityFromCoords,
  cityLabel,
  cityMeta,
  formatCoordinates,
  geolocationErrorMessage,
  initialCity,
  parseCities,
  readState,
  rememberCity,
  toggleFavorite,
  writeState,
} from './storage';
import type { City, SavedCity } from './types';
import {
  conditionLabel,
  dayLabel,
  describeWeather,
  formatTemp,
  nextHours,
  parseForecast,
  rangePercents,
  skyKind,
  weekdayLabel,
} from './weather';

describe('condição do tempo', () => {
  it('traduz códigos conhecidos e o fallback', () => {
    expect(conditionLabel(0)).toBe('Céu limpo');
    expect(conditionLabel(63)).toBe('Chuva');
    expect(conditionLabel(95)).toBe('Trovoada');
    expect(conditionLabel(1234)).toBe('Condição desconhecida');
  });

  it('escolhe o céu pelo código e pelo dia ou noite', () => {
    expect(describeWeather(0, true)).toMatchObject({ icon: 'clear', sky: 'clear-day' });
    expect(describeWeather(0, false).sky).toBe('clear-night');
    expect(skyKind(2, true)).toBe('partly-day');
    expect(skyKind(3, false)).toBe('cloudy-night');
    expect(skyKind(45, true)).toBe('fog-day');
    expect(skyKind(61, false)).toBe('rain-night');
    expect(skyKind(73, true)).toBe('snow-day');
    expect(skyKind(99, true)).toBe('storm');
    expect(describeWeather(51, true).icon).toBe('drizzle');
  });
});

describe('formatação', () => {
  it('converte Celsius para Fahrenheit', () => {
    expect(formatTemp(0, 'celsius')).toBe('0°');
    expect(formatTemp(25.4, 'celsius')).toBe('25°');
    expect(formatTemp(0, 'fahrenheit')).toBe('32°');
    expect(formatTemp(100, 'fahrenheit')).toBe('212°');
  });

  it('rotula hoje, amanhã e o dia da semana', () => {
    expect(dayLabel('2026-11-30', '2026-11-30')).toBe('Hoje');
    expect(dayLabel('2026-12-01', '2026-11-30')).toBe('Amanhã');
    expect(weekdayLabel('2026-12-02')).toBe('Qua');
  });

  it('posiciona a faixa de temperatura da semana', () => {
    expect(rangePercents(15, 25, 10, 30)).toEqual({ left: 25, width: 50 });
  });
});

describe('previsão', () => {
  it('interpreta o JSON da Open-Meteo e recorta as próximas 24 horas', () => {
    const forecast = parseForecast(forecastFixture);
    expect(forecast.current.temperature).toBe(25.4);
    expect(forecast.current.isDay).toBe(true);
    expect(forecast.daily).toHaveLength(7);
    const hours = nextHours(forecast.hourly, forecast.current.time);
    expect(hours).toHaveLength(24);
    expect(hours[0]?.time).toBe('2026-11-30T10:00');
    expect(hours[23]?.time).toBe('2026-12-01T09:00');
  });

  it('rejeita uma resposta incompleta', () => {
    expect(() => parseForecast(null)).toThrow(/inválida/);
    expect(() => parseForecast({ current: {} })).toThrow(/incompleta/);
  });

  it('começa do início quando a hora atual não existe', () => {
    const forecast = parseForecast(forecastFixture);
    expect(nextHours(forecast.hourly, '2020-01-01T00:00', 2)).toHaveLength(2);
  });
});

describe('cidades e armazenamento', () => {
  const memory = () => {
    const data = new Map<string, string>();
    return {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => {
        data.set(key, value);
      },
    };
  };

  const sample = (id: number, name = `Cidade ${id}`): City => ({
    ...DEFAULT_CITY,
    id,
    name,
    admin1: 'Estado',
  });

  it('lê, grava e ignora JSON corrompido', () => {
    const storage = memory();
    writeState(storage, { unit: 'fahrenheit', cities: [], lastCityId: 9 });
    expect(readState(storage)).toMatchObject({ unit: 'fahrenheit', lastCityId: 9 });
    expect(readState({ getItem: () => '{', setItem: () => undefined }).unit).toBe('celsius');
    expect(initialCity(readState(storage)).id).toBe(DEFAULT_CITY.id);
  });

  it('monta o endereço e a busca', () => {
    expect(cityLabel({ ...DEFAULT_CITY, admin1: 'São Paulo' })).toBe('São Paulo, Brasil');
    expect(cityLabel({ ...lisbon, admin1: 'Lisboa' })).toBe('Lisboa, Portugal');
    expect(cityMeta({ ...DEFAULT_CITY, name: 'Curitiba', admin1: 'Paraná' })).toBe('Paraná, Brasil');
    expect(parseCities({ results: [lisbon, { id: 'x' }, null] })).toEqual([lisbon]);
    expect(parseCities({})).toEqual([]);
    expect(buildUrl('https://example.test/forecast', forecastParams(DEFAULT_CITY))).toContain('latitude=-23.5475');
  });

  it('lembra cidades recentes sem perder favoritas', () => {
    let cities: SavedCity[] = toggleFavorite([], sample(50, 'Favorita'), 1);
    for (let id = 0; id < 10; id += 1) {
      cities = rememberCity(cities, sample(id), 10 + id);
    }
    expect(cities.some((city) => city.id === 50 && city.favorite)).toBe(true);
    expect(cities.filter((city) => !city.favorite)).toHaveLength(6);
    expect(cities[0]?.id).toBe(50);

    cities = rememberCity(cities, sample(3), 100);
    const again = cities.find((city) => city.id === 3);
    expect(again?.visitedAt).toBe(100);
    expect(cities.filter((city) => city.id === 3)).toHaveLength(1);
  });

  it('alterna o favorito e descreve a localização', () => {
    const saved = toggleFavorite([], lisbon, 5);
    expect(saved[0]?.favorite).toBe(true);
    expect(toggleFavorite(saved, lisbon, 6)[0]?.favorite).toBe(false);
    expect(formatCoordinates(-23.55, -46.63)).toBe('23,55° S, 46,63° O');
    const located = cityFromCoords(-23.547, -46.636);
    expect(located.name).toBe('Minha localização');
    expect(located.latitude).toBe(-23.55);
    expect(located.id).toBeLessThan(0);
    expect(cityFromCoords(-23.547, -46.636).id).toBe(located.id);
  });

  it('explica falhas de geolocalização', () => {
    expect(geolocationErrorMessage(null)).toMatch(/navegador/);
    expect(geolocationErrorMessage(1)).toMatch(/Permissão/);
    expect(geolocationErrorMessage(3)).toMatch(/demorou/);
  });
});
