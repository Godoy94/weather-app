import { httpResource } from '@angular/common/http';
import { DestroyRef, Injectable, InjectionToken, computed, effect, inject, signal } from '@angular/core';
import { FORECAST_URL, GEOCODING_URL, forecastParams, searchParams } from '../lib/api';
import {
  cityFromCoords,
  errorCode,
  geolocationErrorMessage,
  initialCity,
  requestCoordinates,
  parseCities,
  readState,
  rememberCity,
  splitSaved,
  toggleFavorite,
  writeState,
  type KeyValueStore,
} from '../lib/storage';
import type { City, Unit } from '../lib/types';
import { parseForecast } from '../lib/weather';

export const LOCAL_STORAGE = new InjectionToken<KeyValueStore>('LOCAL_STORAGE', {
  providedIn: 'root',
  factory: () => localStorage,
});

const emptyCities: City[] = [];

@Injectable({ providedIn: 'root' })
export class WeatherStore {
  private readonly storage = inject(LOCAL_STORAGE);
  private readonly initial = readState(this.storage);
  private timer: ReturnType<typeof setTimeout> | undefined;

  readonly unit = signal<Unit>(this.initial.unit);
  readonly cities = signal(this.initial.cities);
  readonly city = signal<City>(initialCity(this.initial));
  readonly query = signal('');
  readonly debouncedQuery = signal('');
  readonly notice = signal<string | null>(null);
  readonly locating = signal(false);

  readonly forecastResource = httpResource(
    () => ({
      url: FORECAST_URL,
      params: forecastParams(this.city()),
    }),
    { parse: (raw: unknown) => parseForecast(raw) },
  );

  readonly searchResource = httpResource(
    () => {
      const name = this.debouncedQuery().trim();
      if (name.length < 2) return undefined;
      return { url: GEOCODING_URL, params: searchParams(name) };
    },
    {
      parse: (raw: unknown) => parseCities(raw),
      defaultValue: emptyCities,
    },
  );

  readonly forecast = computed(() => {
    const status = this.forecastResource.status();
    if (status === 'error' || status === 'idle') return null;
    return this.forecastResource.value() ?? null;
  });

  readonly forecastStatus = computed(() => this.forecastResource.status());

  readonly searchPhase = computed(() => {
    const typed = this.query().trim();
    if (typed.length < 2) return 'idle' as const;
    if (typed !== this.debouncedQuery().trim() || this.searchResource.isLoading()) return 'loading' as const;
    if (this.searchResource.status() === 'error') return 'error' as const;
    return 'ready' as const;
  });

  readonly suggestions = computed(() => {
    if (this.searchPhase() !== 'ready') return emptyCities;
    return this.searchResource.value();
  });

  readonly saved = computed(() => splitSaved(this.cities()));
  readonly favoriteActive = computed(() =>
    this.cities().some((item) => item.id === this.city().id && item.favorite),
  );

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.timer !== undefined) clearTimeout(this.timer);
    });

    effect(() => {
      writeState(this.storage, {
        unit: this.unit(),
        cities: this.cities(),
        lastCityId: this.city().id,
      });
    });
  }

  setQuery(value: string): void {
    this.query.set(value);
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.debouncedQuery.set(value), 280);
  }

  setUnit(unit: Unit): void {
    this.unit.set(unit);
  }

  selectCity(city: City): void {
    if (this.timer !== undefined) clearTimeout(this.timer);
    this.city.set(city);
    this.cities.update((list) => rememberCity(list, city));
    this.query.set('');
    this.debouncedQuery.set('');
    this.notice.set(null);
  }

  toggleFavorite(city: City = this.city()): void {
    this.cities.update((list) => toggleFavorite(list, city));
  }

  retry(): void {
    this.forecastResource.reload();
  }

  async useMyLocation(): Promise<void> {
    this.notice.set(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.notice.set(geolocationErrorMessage(null));
      return;
    }
    this.locating.set(true);
    try {
      const position = await requestCoordinates(navigator.geolocation);
      this.selectCity(cityFromCoords(position.coords.latitude, position.coords.longitude));
    } catch (error: unknown) {
      this.notice.set(geolocationErrorMessage(errorCode(error)));
    } finally {
      this.locating.set(false);
    }
  }
}
