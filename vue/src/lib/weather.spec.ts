import { describe, expect, it } from 'vitest';
import { buildUrl, forecastParams, searchParams } from './api';
import { forecastFixture, lisbon } from './fixture';
import {
  DEFAULT_CITY,
  MAX_FAVORITES,
  MAX_RECENTS,
  cityFromCoords,
  cityLabel,
  cityMeta,
  emptyState,
  errorCode,
  formatCoordinates,
  geolocationErrorMessage,
  initialCity,
  parseCities,
  readState,
  rememberCity,
  requestCoordinates,
  splitSaved,
  toggleFavorite,
  writeState,
} from './storage';
import type { City, DayPoint, SavedCity } from './types';
import {
  addIsoDays,
  clockLabel,
  conditionLabel,
  dayLabel,
  describeWeather,
  formatPercent,
  formatTemp,
  formatWind,
  iconKind,
  longDate,
  nextHours,
  parseForecast,
  rangePercents,
  skyKind,
  temperatureDomain,
  todayKey,
  weatherGlyph,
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
    expect(describeWeather(0, true)).toMatchObject({ label: 'Céu limpo', icon: 'clear', sky: 'clear-day' });
    expect(describeWeather(0, false).sky).toBe('clear-night');
    expect(skyKind(2, true)).toBe('partly-day');
    expect(skyKind(3, false)).toBe('cloudy-night');
    expect(skyKind(45, true)).toBe('fog-day');
    expect(skyKind(61, false)).toBe('rain-night');
    expect(skyKind(73, true)).toBe('snow-day');
    expect(skyKind(99, true)).toBe('storm');
    expect(skyKind(95, false)).toBe('storm');
    expect(describeWeather(51, true).icon).toBe('drizzle');
    expect(skyKind(100, false)).toBe('cloudy-night');
  });

  it('classifica cada família de código, inclusive o desconhecido', () => {
    const kinds: Record<number, string> = {
      0: 'clear',
      1: 'clear',
      2: 'partly',
      3: 'cloudy',
      45: 'fog',
      48: 'fog',
      51: 'drizzle',
      53: 'drizzle',
      55: 'drizzle',
      56: 'drizzle',
      57: 'drizzle',
      61: 'rain',
      63: 'rain',
      65: 'rain',
      66: 'rain',
      67: 'rain',
      80: 'rain',
      81: 'rain',
      82: 'rain',
      71: 'snow',
      73: 'snow',
      75: 'snow',
      77: 'snow',
      85: 'snow',
      86: 'snow',
      95: 'storm',
      96: 'storm',
      99: 'storm',
      100: 'cloudy',
    };
    for (const [code, kind] of Object.entries(kinds)) {
      expect(iconKind(Number(code))).toBe(kind);
    }
  });

  it('monta o desenho do sol, da lua, da chuva e da neblina', () => {
    expect(weatherGlyph('clear', true).strokes).toHaveLength(1);
    expect(weatherGlyph('clear', false)).toEqual(expect.objectContaining({ strokes: [] }));
    expect(weatherGlyph('clear', false).fills).toHaveLength(2);
    expect(weatherGlyph('partly', true).strokes).toHaveLength(1);
    expect(weatherGlyph('partly', false).strokes).toHaveLength(0);
    expect(weatherGlyph('cloudy', true).fills).toHaveLength(1);
    expect(weatherGlyph('cloudy', true).strokes).toEqual([]);
    expect(weatherGlyph('fog', false).fills).toEqual([]);
    expect(weatherGlyph('fog', true).strokes[0]?.width).toBe(3.2);
    expect(weatherGlyph('drizzle', true).strokes).toHaveLength(1);
    expect(weatherGlyph('rain', true).strokes[0]?.width).toBe(3);
    expect(weatherGlyph('snow', true).fills.length).toBeGreaterThan(1);
    expect(weatherGlyph('storm', false).fills).toHaveLength(2);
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

  it('formata umidade, vento, hora e data por extenso', () => {
    expect(formatPercent(71)).toBe('71%');
    expect(formatPercent(12.6)).toBe('13%');
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(Number.NaN)).toBe('—');
    expect(formatWind(12.4)).toBe('12 km/h');
    expect(formatWind(12.5)).toBe('13 km/h');
    expect(clockLabel('2026-11-30T05:12')).toBe('05:12');
    expect(clockLabel('sem-hora')).toBe('');
    expect(todayKey('2026-11-30T10:45')).toBe('2026-11-30');
    expect(longDate('2026-11-30T10:45')).toBe('Segunda-feira, 30 de novembro');
  });

  it('posiciona a faixa de temperatura da semana', () => {
    expect(rangePercents(15, 25, 10, 30)).toEqual({ left: 25, width: 50 });
    expect(rangePercents(0, 1, 0, 100)).toEqual({ left: 0, width: 6 });
    expect(rangePercents(-10, 0, 0, 100)).toEqual({ left: 0, width: 10 });
    expect(rangePercents(99, 100, 0, 100)).toEqual({ left: 99, width: 1 });
  });

  it('abre o domínio quando o dia não tem variação ou a lista vem vazia', () => {
    expect(temperatureDomain([])).toEqual({ min: 0, max: 1 });
    const flat: DayPoint = {
      date: '2026-11-30',
      weatherCode: 0,
      tempMin: 18,
      tempMax: 18,
      precipitationProbability: null,
      sunrise: '',
      sunset: '',
    };
    expect(temperatureDomain([flat])).toEqual({ min: 17, max: 19 });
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
    expect(() => parseForecast([])).toThrow(/inválida/);
    expect(() => parseForecast('x')).toThrow(/inválida/);
    expect(() => parseForecast({ current: {} })).toThrow(/incompleta/);
    expect(() => parseForecast({ current: {}, hourly: {}, daily: null })).toThrow(/incompleta/);
  });

  it('preenche com zero o que vier torto e aceita lista vazia', () => {
    const forecast = parseForecast({
      timezone: 5,
      current: { time: 1, temperature_2m: 'quente', relative_humidity_2m: null, is_day: 0 },
      hourly: {
        time: ['2026-11-30T10:00'],
        temperature_2m: [null],
        weather_code: [],
        precipitation_probability: [null],
        is_day: [2],
      },
      daily: { time: ['2026-11-30'] },
    });
    expect(forecast.timezone).toBe('');
    expect(forecast.current.temperature).toBe(0);
    expect(forecast.current.time).toBe('');
    expect(forecast.current.isDay).toBe(false);
    expect(forecast.hourly[0]).toMatchObject({
      temperature: 0,
      weatherCode: 0,
      precipitationProbability: null,
      isDay: true,
    });
    expect(forecast.daily[0]).toMatchObject({ tempMax: 0, tempMin: 0, sunrise: '', sunset: '', precipitationProbability: null });
    expect(parseForecast({ current: {}, hourly: {}, daily: {} }).hourly).toEqual([]);
  });

  it('começa do início quando a hora atual não existe', () => {
    const forecast = parseForecast(forecastFixture);
    expect(nextHours(forecast.hourly, '2020-01-01T00:00', 2)).toHaveLength(2);
  });

  it('devolve só o que resta quando a hora atual está no fim da série', () => {
    const forecast = parseForecast(forecastFixture);
    expect(nextHours(forecast.hourly, '2026-12-01T23:10')).toHaveLength(1);
    expect(nextHours([], '2026-11-30T10:00')).toEqual([]);
    expect(addIsoDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addIsoDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(dayLabel('2027-01-01', '2026-12-31')).toBe('Amanhã');
    expect(dayLabel('2026-12-02', '2026-11-30')).toBe('Qua');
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
    expect(readState(null)).toEqual(emptyState());
    expect(initialCity(readState(storage)).id).toBe(DEFAULT_CITY.id);
    writeState(null, emptyState());
    expect(() =>
      writeState(
        {
          getItem: () => null,
          setItem: () => {
            throw new Error('quota');
          },
        },
        emptyState(),
      ),
    ).not.toThrow();
  });

  it('descarta unidade e cidades que não têm o formato esperado', () => {
    const storage = memory();
    storage.setItem(
      'horizonte.v1',
      JSON.stringify({
        unit: 'kelvin',
        lastCityId: '9',
        cities: [{ id: 1, name: 'Incompleta' }, lisbon, null],
      }),
    );
    expect(readState(storage)).toEqual({ unit: 'celsius', cities: [], lastCityId: null });
    const saved = [{ ...lisbon, favorite: true, visitedAt: 3 }];
    expect(initialCity({ unit: 'celsius', cities: saved, lastCityId: lisbon.id }).name).toBe('Lisboa');
    expect(initialCity({ unit: 'celsius', cities: saved, lastCityId: 404 }).id).toBe(DEFAULT_CITY.id);
  });

  it('monta o endereço e a busca', () => {
    expect(cityLabel({ ...DEFAULT_CITY, admin1: 'São Paulo' })).toBe('São Paulo, Brasil');
    expect(cityLabel({ ...lisbon, admin1: 'Lisboa' })).toBe('Lisboa, Portugal');
    expect(cityLabel({ ...DEFAULT_CITY, admin1: '', country: '' })).toBe('São Paulo');
    expect(cityMeta({ ...DEFAULT_CITY, name: 'Curitiba', admin1: 'Paraná' })).toBe('Paraná, Brasil');
    expect(cityMeta({ ...DEFAULT_CITY, admin1: 'São Paulo' })).toBe('Brasil');
    expect(parseCities({ results: [lisbon, { id: 'x' }, null] })).toEqual([lisbon]);
    expect(parseCities({})).toEqual([]);
    expect(parseCities(null)).toEqual([]);
    expect(parseCities({ results: 'nope' })).toEqual([]);
    expect(parseCities({ results: [{ id: 1, name: 'X' }] })).toEqual([]);
    expect(parseCities({ results: [{ ...lisbon, country: 1, admin1: 2, timezone: 3 }] })).toEqual([
      { ...lisbon, country: '', admin1: '', timezone: '' },
    ]);
    expect(buildUrl('https://example.test/forecast', forecastParams(DEFAULT_CITY))).toContain('latitude=-23.5475');
    expect(buildUrl('https://example.test/search', { name: 'São Paulo' })).toContain('name=S%C3%A3o+Paulo');
    expect(searchParams('  Lisboa  ')).toMatchObject({ name: 'Lisboa', count: 6, language: 'pt', format: 'json' });
    expect(forecastParams({ ...DEFAULT_CITY, latitude: -23.54756, longitude: -46.63611 })).toMatchObject({
      latitude: -23.5476,
      longitude: -46.6361,
      forecast_days: 7,
      wind_speed_unit: 'kmh',
      timezone: 'auto',
    });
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
    expect(saved[0]?.visitedAt).toBe(5);
    const removed = toggleFavorite(saved, lisbon, 6);
    expect(removed[0]?.favorite).toBe(false);
    expect(removed[0]?.visitedAt).toBe(5);
    expect(formatCoordinates(-23.55, -46.63)).toBe('23,55° S, 46,63° O');
    expect(formatCoordinates(10, 20.5)).toBe('10,00° N, 20,50° L');
    expect(formatCoordinates(0, 0)).toBe('0,00° N, 0,00° L');
    const located = cityFromCoords(-23.547, -46.636);
    expect(located.name).toBe('Minha localização');
    expect(located.latitude).toBe(-23.55);
    expect(located.longitude).toBe(-46.64);
    expect(located.country).toBe('23,55° S, 46,64° O');
    expect(located.id).toBeLessThan(0);
    expect(cityFromCoords(-23.547, -46.636).id).toBe(located.id);
    expect(cityFromCoords(23.547, 46.636).id).not.toBe(located.id);
  });

  it('separa favoritos e recentes pela visita mais nova', () => {
    const cities: SavedCity[] = [
      { ...sample(1), favorite: true, visitedAt: 1 },
      { ...sample(2), favorite: false, visitedAt: 5 },
      { ...sample(3), favorite: true, visitedAt: 4 },
    ];
    const split = splitSaved(cities);
    expect(split.favorites.map((city) => city.id)).toEqual([3, 1]);
    expect(split.recents.map((city) => city.id)).toEqual([2]);
    expect(splitSaved([]).favorites).toEqual([]);
  });

  it('respeita o teto de favoritos e não apaga a cidade recém-marcada', () => {
    let cities: SavedCity[] = [];
    for (let id = 1; id <= MAX_FAVORITES; id += 1) {
      cities = toggleFavorite(cities, sample(id), id);
    }
    cities = toggleFavorite(cities, sample(MAX_FAVORITES + 1), MAX_FAVORITES + 1);
    const favorites = cities.filter((city) => city.favorite);
    expect(favorites).toHaveLength(MAX_FAVORITES);
    expect(favorites.map((city) => city.id)).toContain(MAX_FAVORITES + 1);
    expect(favorites.map((city) => city.id)).not.toContain(1);

    cities = rememberCity(cities, sample(40, 'Recente'), 50);
    cities = toggleFavorite(cities, sample(40, 'Recente'), 80);
    const saved = cities.find((city) => city.id === 40);
    expect(saved?.favorite).toBe(true);
    expect(saved?.visitedAt).toBe(50);
    expect(cities.filter((city) => city.favorite)).toHaveLength(MAX_FAVORITES);
    expect(cities.filter((city) => city.id === 40)).toHaveLength(1);
  });

  it('ao desfavoritar, a cidade vira recente sem mudar a data da visita', () => {
    let cities = toggleFavorite([], sample(1, 'Fav'), 4);
    for (let id = 2; id <= MAX_RECENTS + 1; id += 1) {
      cities = rememberCity(cities, sample(id), id);
    }
    cities = toggleFavorite(cities, sample(1, 'Fav'), 99);
    const saved = cities.find((city) => city.id === 1);
    expect(saved?.favorite).toBe(false);
    expect(saved?.visitedAt).toBe(4);
    expect(cities.filter((city) => !city.favorite)).toHaveLength(MAX_RECENTS);
  });

  it('explica falhas de geolocalização', () => {
    expect(geolocationErrorMessage(null)).toMatch(/navegador/);
    expect(geolocationErrorMessage(1)).toMatch(/Permissão/);
    expect(geolocationErrorMessage(2)).toMatch(/posição/);
    expect(geolocationErrorMessage(3)).toMatch(/demorou/);
    expect(geolocationErrorMessage(9)).toMatch(/Não foi possível usar/);
    expect(errorCode(null)).toBe(-1);
    expect(errorCode({ code: 2 })).toBe(2);
    expect(errorCode({ code: '1' })).toBe(-1);
    expect(errorCode(new Error('x'))).toBe(-1);
  });

  it('pede a posição com tempo limite e devolve a falha do navegador', async () => {
    const position = { coords: { latitude: 1, longitude: 2 } } as GeolocationPosition;
    const geolocation = {
      getCurrentPosition: (success: PositionCallback, _error: PositionErrorCallback, options?: PositionOptions) => {
        expect(options).toMatchObject({ enableHighAccuracy: false, timeout: 8000, maximumAge: 60_000 });
        success(position);
      },
    } as Geolocation;
    await expect(requestCoordinates(geolocation)).resolves.toBe(position);

    const denied = {
      getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) => {
        error({ code: 1, message: 'denied' } as GeolocationPositionError);
      },
    } as Geolocation;
    await expect(requestCoordinates(denied)).rejects.toMatchObject({ code: 1 });
  });
});
