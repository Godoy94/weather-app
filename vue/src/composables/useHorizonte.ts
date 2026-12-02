import { computed, onScopeDispose, ref, watch } from 'vue';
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
  const initial = readState(localStorage);
  const unit = ref<Unit>(initial.unit);
  const cities = ref(initial.cities);
  const city = ref<City>(initialCity(initial));
  const query = ref('');
  const debouncedQuery = ref('');
  const notice = ref<string | null>(null);
  const locating = ref(false);
  const forecast = ref<Forecast | null>(null);
  const forecastStatus = ref<'loading' | 'ready' | 'error'>('loading');
  const reloadKey = ref(0);
  const suggestions = ref<City[]>(EMPTY_CITIES);
  const searchStatus = ref<'idle' | 'loading' | 'ready' | 'error'>('idle');
  let timer: ReturnType<typeof setTimeout> | undefined;
  let forecastAbort: AbortController | undefined;
  let searchAbort: AbortController | undefined;

  watch(
    [unit, cities, () => city.value.id],
    () => {
      writeState(localStorage, { unit: unit.value, cities: cities.value, lastCityId: city.value.id });
    },
    { deep: true, immediate: true },
  );

  watch(query, (value) => {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => {
      debouncedQuery.value = value;
    }, 280);
  });

  watch(
    [() => city.value.id, () => city.value.latitude, () => city.value.longitude, reloadKey],
    () => {
      void loadForecast();
    },
    { immediate: true },
  );

  watch(debouncedQuery, () => {
    void loadSearch();
  });

  const searchPhase = computed<SearchPhase>(() => {
    const typed = query.value.trim();
    if (typed.length < 2) return 'idle';
    if (typed !== debouncedQuery.value.trim() || searchStatus.value === 'loading' || searchStatus.value === 'idle') {
      return 'loading';
    }
    if (searchStatus.value === 'error') return 'error';
    return 'ready';
  });

  const visibleSuggestions = computed(() => (searchPhase.value === 'ready' ? suggestions.value : EMPTY_CITIES));
  const saved = computed(() => splitSaved(cities.value));
  const favoriteActive = computed(() => cities.value.some((item) => item.id === city.value.id && item.favorite));

  function setQuery(value: string) {
    query.value = value;
  }

  function setUnit(next: Unit) {
    unit.value = next;
  }

  function selectCity(next: City) {
    if (timer !== undefined) clearTimeout(timer);
    city.value = next;
    cities.value = rememberCity(cities.value, next);
    query.value = '';
    debouncedQuery.value = '';
    notice.value = null;
  }

  function toggleCityFavorite(target: City = city.value) {
    cities.value = toggleFavorite(cities.value, target);
  }

  function retry() {
    reloadKey.value += 1;
  }

  async function useMyLocation() {
    notice.value = null;
    if (!navigator.geolocation) {
      notice.value = geolocationErrorMessage(null);
      return;
    }
    locating.value = true;
    try {
      const position = await requestCoordinates(navigator.geolocation);
      selectCity(cityFromCoords(position.coords.latitude, position.coords.longitude));
    } catch (error: unknown) {
      notice.value = geolocationErrorMessage(errorCode(error));
    } finally {
      locating.value = false;
    }
  }

  async function loadForecast() {
    forecastAbort?.abort();
    const controller = new AbortController();
    forecastAbort = controller;
    forecast.value = null;
    forecastStatus.value = 'loading';
    try {
      const response = await fetch(buildUrl(FORECAST_URL, forecastParams(city.value)), { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error('forecast');
      const data = parseForecast(await response.json());
      if (controller.signal.aborted) return;
      forecast.value = data;
      forecastStatus.value = 'ready';
    } catch (error: unknown) {
      if (isAbort(error) || controller.signal.aborted) return;
      forecast.value = null;
      forecastStatus.value = 'error';
    }
  }

  async function loadSearch() {
    const name = debouncedQuery.value.trim();
    searchAbort?.abort();
    if (name.length < 2) {
      suggestions.value = EMPTY_CITIES;
      searchStatus.value = 'idle';
      return;
    }
    const controller = new AbortController();
    searchAbort = controller;
    searchStatus.value = 'loading';
    try {
      const response = await fetch(buildUrl(GEOCODING_URL, searchParams(name)), { signal: controller.signal });
      if (controller.signal.aborted) return;
      if (!response.ok) throw new Error('search');
      const found = parseCities(await response.json());
      if (controller.signal.aborted) return;
      suggestions.value = found;
      searchStatus.value = 'ready';
    } catch (error: unknown) {
      if (isAbort(error) || controller.signal.aborted) return;
      suggestions.value = EMPTY_CITIES;
      searchStatus.value = 'error';
    }
  }

  onScopeDispose(() => {
    if (timer !== undefined) clearTimeout(timer);
    forecastAbort?.abort();
    searchAbort?.abort();
  });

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
