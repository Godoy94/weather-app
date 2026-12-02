import { useEffect, useMemo, useRef, useState } from 'react';
import { FORECAST_URL, GEOCODING_URL, buildUrl, forecastParams, searchParams } from '../lib/api';
import {
  cityFromCoords,
  errorCode,
  geolocationErrorMessage,
  initialCity,
  parseCities,
  readState,
  rememberCity,
  requestCoordinates,
  splitSaved,
  toggleFavorite,
  writeState,
} from '../lib/storage';
import type { City, Forecast, SearchPhase, Unit } from '../lib/types';
import { parseForecast } from '../lib/weather';

const EMPTY_CITIES: City[] = [];

export function useHorizonte() {
  const initial = useMemo(() => readState(localStorage), []);
  const [unit, setUnit] = useState<Unit>(initial.unit);
  const [cities, setCities] = useState(initial.cities);
  const [city, setCity] = useState<City>(initialCity(initial));
  const [query, setQueryState] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [forecastStatus, setForecastStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const [suggestions, setSuggestions] = useState<City[]>(EMPTY_CITIES);
  const [searchStatus, setSearchStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    writeState(localStorage, { unit, cities, lastCityId: city.id });
  }, [unit, cities, city.id]);

  useEffect(() => {
    timer.current = setTimeout(() => setDebouncedQuery(query), 280);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    setForecast(null);
    setForecastStatus('loading');
    fetch(buildUrl(FORECAST_URL, forecastParams(city)), { signal: controller.signal })
      .then(async (response) => {
        if (controller.signal.aborted) return null;
        if (!response.ok) throw new Error('forecast');
        return parseForecast(await response.json());
      })
      .then((data) => {
        if (data === null || controller.signal.aborted) return;
        setForecast(data);
        setForecastStatus('ready');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbort(error)) return;
        setForecast(null);
        setForecastStatus('error');
      });
    return () => controller.abort();
  }, [city, reloadKey]);

  useEffect(() => {
    const name = debouncedQuery.trim();
    if (name.length < 2) {
      setSuggestions(EMPTY_CITIES);
      setSearchStatus('idle');
      return;
    }
    const controller = new AbortController();
    setSearchStatus('loading');
    fetch(buildUrl(GEOCODING_URL, searchParams(name)), { signal: controller.signal })
      .then(async (response) => {
        if (controller.signal.aborted) return null;
        if (!response.ok) throw new Error('search');
        return parseCities(await response.json());
      })
      .then((found) => {
        if (found === null || controller.signal.aborted) return;
        setSuggestions(found);
        setSearchStatus('ready');
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || isAbort(error)) return;
        setSuggestions(EMPTY_CITIES);
        setSearchStatus('error');
      });
    return () => controller.abort();
  }, [debouncedQuery]);

  const searchPhase: SearchPhase = useMemo(() => {
    const typed = query.trim();
    if (typed.length < 2) return 'idle';
    if (typed !== debouncedQuery.trim() || searchStatus === 'loading' || searchStatus === 'idle') return 'loading';
    if (searchStatus === 'error') return 'error';
    return 'ready';
  }, [query, debouncedQuery, searchStatus]);

  const visibleSuggestions = searchPhase === 'ready' ? suggestions : EMPTY_CITIES;
  const saved = useMemo(() => splitSaved(cities), [cities]);
  const favoriteActive = cities.some((item) => item.id === city.id && item.favorite);

  function setQuery(value: string) {
    setQueryState(value);
  }

  function selectCity(next: City) {
    if (timer.current) clearTimeout(timer.current);
    setCity(next);
    setCities((list) => rememberCity(list, next));
    setQueryState('');
    setDebouncedQuery('');
    setNotice(null);
  }

  function toggleCityFavorite(target: City = city) {
    setCities((list) => toggleFavorite(list, target));
  }

  function retry() {
    setReloadKey((value) => value + 1);
  }

  async function useMyLocation() {
    setNotice(null);
    if (!navigator.geolocation) {
      setNotice(geolocationErrorMessage(null));
      return;
    }
    setLocating(true);
    try {
      const position = await requestCoordinates(navigator.geolocation);
      selectCity(cityFromCoords(position.coords.latitude, position.coords.longitude));
    } catch (error: unknown) {
      setNotice(geolocationErrorMessage(errorCode(error)));
    } finally {
      setLocating(false);
    }
  }

  return {
    unit,
    setUnit,
    city,
    query,
    setQuery,
    notice,
    locating,
    forecast,
    forecastStatus,
    searchPhase,
    suggestions: visibleSuggestions,
    saved,
    favoriteActive,
    selectCity,
    toggleCityFavorite,
    retry,
    useMyLocation,
  };
}

function isAbort(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}
