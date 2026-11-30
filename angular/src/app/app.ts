import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject } from '@angular/core';
import { cityLabel, cityMeta } from '../lib/storage';
import type { DayPoint, HourPoint } from '../lib/types';
import {
  clockLabel,
  conditionLabel,
  dayLabel,
  describeWeather,
  formatPercent,
  formatTemp,
  formatWind,
  longDate,
  nextHours,
  rangePercents,
  temperatureDomain,
  todayKey,
} from '../lib/weather';
import { SearchField } from './search-field';
import { StarIcon } from './star-icon';
import { WeatherIcon } from './weather-icon';
import { WeatherStore } from './weather.store';

@Component({
  selector: 'app-root',
  imports: [SearchField, WeatherIcon, StarIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './app.html',
})
export class App {
  protected readonly store = inject(WeatherStore);
  private readonly document = inject(DOCUMENT);

  protected readonly cityLabel = cityLabel;
  protected readonly cityMeta = cityMeta;
  protected readonly formatTemp = formatTemp;
  protected readonly formatWind = formatWind;
  protected readonly formatPercent = formatPercent;
  protected readonly conditionLabel = conditionLabel;
  protected readonly longDate = longDate;
  protected readonly clockLabel = clockLabel;
  protected readonly dayLabel = dayLabel;
  protected readonly todayKey = todayKey;

  protected readonly forecast = this.store.forecast;
  protected readonly unit = this.store.unit;
  protected readonly city = this.store.city;
  protected readonly showError = computed(() => this.store.forecastStatus() === 'error');
  protected readonly showLoading = computed(() => !this.showError() && this.forecast() === null);
  protected readonly sky = computed(() => {
    const forecast = this.forecast();
    if (!forecast) return 'partly-day';
    return describeWeather(forecast.current.weatherCode, forecast.current.isDay).sky;
  });
  protected readonly hours = computed(() => {
    const forecast = this.forecast();
    if (!forecast) return [];
    return nextHours(forecast.hourly, forecast.current.time);
  });

  constructor() {
    effect(() => {
      this.document.documentElement.dataset['sky'] = this.sky();
    });
  }

  protected rangeFor(day: DayPoint, days: DayPoint[]): { left: number; width: number } {
    const domain = temperatureDomain(days);
    return rangePercents(day.tempMin, day.tempMax, domain.min, domain.max);
  }

  protected hourAria(hour: HourPoint): string {
    return `${clockLabel(hour.time)}, ${conditionLabel(hour.weatherCode)}, ${formatTemp(hour.temperature, this.unit())}, precipitação ${formatPercent(hour.precipitationProbability)}`;
  }

  protected favoriteLabel(name: string, favorite: boolean): string {
    return favorite ? `Remover ${name} dos favoritos` : `Adicionar ${name} aos favoritos`;
  }
}
