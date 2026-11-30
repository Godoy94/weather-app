<script setup lang="ts">
import { computed, watch } from 'vue';
import SearchField from './components/SearchField.vue';
import StarIcon from './components/StarIcon.vue';
import WeatherIcon from './components/WeatherIcon.vue';
import { useHorizonte } from './composables/useHorizonte';
import { cityMeta } from './lib/storage';
import type { DayPoint, HourPoint, Unit } from './lib/types';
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
} from './lib/weather';

const {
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
  suggestions,
  saved,
  favoriteActive,
  selectCity,
  toggleCityFavorite,
  retry,
  useMyLocation,
} = useHorizonte();

const sky = computed(() => {
  const current = forecast.value;
  if (!current) return 'partly-day';
  return describeWeather(current.current.weatherCode, current.current.isDay).sky;
});

watch(
  sky,
  (value) => {
    document.documentElement.dataset['sky'] = value;
  },
  { immediate: true },
);

const hours = computed(() => {
  const current = forecast.value;
  if (!current) return [];
  return nextHours(current.hourly, current.current.time);
});

const showError = computed(() => forecastStatus.value === 'error');
const showLoading = computed(() => !showError.value && forecast.value === null);

function rangeFor(day: DayPoint, days: DayPoint[]) {
  const domain = temperatureDomain(days);
  return rangePercents(day.tempMin, day.tempMax, domain.min, domain.max);
}

function hourAria(hour: HourPoint, currentUnit: Unit) {
  return `${clockLabel(hour.time)}, ${conditionLabel(hour.weatherCode)}, ${formatTemp(hour.temperature, currentUnit)}, precipitação ${formatPercent(hour.precipitationProbability)}`;
}

function favoriteLabel(name: string, favorite: boolean) {
  return favorite ? `Remover ${name} dos favoritos` : `Adicionar ${name} aos favoritos`;
}
</script>

<template>
  <a class="skip-link" href="#conteudo">Ir para o conteúdo</a>
  <div class="atmosphere" aria-hidden="true">
    <div class="stars"></div>
    <div class="horizon"></div>
  </div>

  <div class="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <span class="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--ink)] text-[var(--bg-0)]" aria-hidden="true">
          <svg viewBox="0 0 32 32" class="h-7 w-7">
            <circle cx="16" cy="14" r="5" fill="currentColor" />
            <path d="M5 21h22" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </span>
        <div>
          <p class="font-display text-2xl leading-none">Horizonte</p>
          <p class="text-sm text-[var(--muted)]">previsão aberta</p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <div class="chip flex p-1" role="group" aria-label="Unidade de temperatura">
          <button type="button" class="rounded-full px-3 py-1.5 text-sm font-medium" :class="{ 'is-selected': unit === 'celsius' }" :aria-pressed="unit === 'celsius'" @click="setUnit('celsius')">°C</button>
          <button type="button" class="rounded-full px-3 py-1.5 text-sm font-medium" :class="{ 'is-selected': unit === 'fahrenheit' }" :aria-pressed="unit === 'fahrenheit'" @click="setUnit('fahrenheit')">°F</button>
        </div>
        <button type="button" class="chip inline-flex items-center gap-2 px-3 py-2 text-sm font-medium disabled:opacity-60" :disabled="locating" @click="useMyLocation()">
          <svg viewBox="0 0 24 24" class="h-4 w-4" aria-hidden="true">
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" />
            <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
          </svg>
          <span class="hidden sm:inline">{{ locating ? 'Localizando…' : 'Usar minha localização' }}</span>
          <span class="sm:hidden">{{ locating ? '…' : 'Localização' }}</span>
        </button>
      </div>
    </header>

    <p v-if="notice" class="panel mt-4 px-4 py-3 text-sm" role="status">{{ notice }}</p>

    <div class="mt-6 grid min-w-0 flex-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <main id="conteudo" class="grid min-w-0 grid-cols-1 gap-5">
        <SearchField :query="query" :phase="searchPhase" :suggestions="suggestions" @query-change="setQuery" @city-selected="selectCity" />

        <section v-if="showError" class="panel px-6 py-10 text-center" role="alert">
          <h1 class="font-display text-3xl">Não foi possível carregar a previsão</h1>
          <p class="mx-auto mt-3 max-w-md text-[var(--muted)]">Verifique a conexão e tente de novo. A busca de cidades continua disponível.</p>
          <button type="button" class="mt-6 rounded-full bg-[var(--accent)] px-5 py-2.5 font-medium text-[var(--on-accent)]" @click="retry()">Tentar novamente</button>
        </section>

        <template v-else-if="showLoading">
          <section class="panel p-6 sm:p-8" aria-busy="true" aria-live="polite">
            <p class="text-sm text-[var(--muted)]">Carregando previsão</p>
            <h1 class="font-display mt-2 text-4xl">{{ city.name }}</h1>
            <div class="skeleton mt-6 h-24 w-48"></div>
            <div class="mt-6 grid grid-cols-3 gap-3">
              <div class="skeleton h-16"></div>
              <div class="skeleton h-16"></div>
              <div class="skeleton h-16"></div>
            </div>
          </section>
          <div class="panel p-5"><div class="skeleton h-28"></div></div>
          <div class="panel p-5"><div class="skeleton h-56"></div></div>
        </template>

        <template v-else-if="forecast">
          <section class="panel p-6 sm:p-8" aria-live="polite">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-xs font-medium tracking-[0.18em] text-[var(--muted)] uppercase">Agora</p>
                <h1 class="font-display mt-2 text-4xl leading-none sm:text-5xl">{{ city.name }}</h1>
                <p class="mt-2 text-[var(--muted)]">{{ cityMeta(city) }}</p>
                <p class="mt-1 text-sm text-[var(--muted)]">{{ longDate(forecast.current.time) }}</p>
              </div>
              <button type="button" class="chip grid h-11 w-11 shrink-0 place-items-center" :aria-pressed="favoriteActive" :aria-label="favoriteLabel(city.name, favoriteActive)" @click="toggleCityFavorite()">
                <StarIcon :filled="favoriteActive" />
              </button>
            </div>
            <div class="mt-6 flex flex-wrap items-end justify-between gap-6">
              <p class="font-display text-[5.25rem] leading-none tracking-tight tabular-nums sm:text-8xl" data-testid="current-temp">
                {{ formatTemp(forecast.current.temperature, unit) }}
              </p>
              <div class="flex items-center gap-3 pb-2">
                <WeatherIcon :code="forecast.current.weatherCode" :day="forecast.current.isDay" icon-class="h-16 w-16 text-[var(--accent)]" />
                <p class="max-w-44 text-lg leading-tight">{{ conditionLabel(forecast.current.weatherCode) }}</p>
              </div>
            </div>
            <dl class="mt-8 grid grid-cols-3 gap-3">
              <div class="chip px-3 py-3">
                <dt class="text-xs tracking-wide text-[var(--muted)] uppercase">Sensação</dt>
                <dd class="mt-1 text-lg font-medium tabular-nums">{{ formatTemp(forecast.current.apparentTemperature, unit) }}</dd>
              </div>
              <div class="chip px-3 py-3">
                <dt class="text-xs tracking-wide text-[var(--muted)] uppercase">Umidade</dt>
                <dd class="mt-1 text-lg font-medium tabular-nums">{{ formatPercent(forecast.current.humidity) }}</dd>
              </div>
              <div class="chip px-3 py-3">
                <dt class="text-xs tracking-wide text-[var(--muted)] uppercase">Vento</dt>
                <dd class="mt-1 text-lg font-medium tabular-nums">{{ formatWind(forecast.current.windSpeed) }}</dd>
              </div>
            </dl>
            <p v-if="forecast.daily[0]?.sunrise && forecast.daily[0]?.sunset" class="mt-4 text-sm text-[var(--muted)]">
              Nascer {{ clockLabel(forecast.daily[0].sunrise) }} · Pôr do sol {{ clockLabel(forecast.daily[0].sunset) }}
            </p>
          </section>

          <section class="panel p-5 sm:p-6" aria-labelledby="hourly-title">
            <div class="mb-4 flex items-baseline justify-between gap-3">
              <h2 id="hourly-title" class="font-display text-2xl">Próximas 24 horas</h2>
              <p v-if="forecastStatus === 'loading'" class="text-sm text-[var(--muted)]">Atualizando…</p>
            </div>
            <div class="filmstrip flex min-w-0 gap-2 overflow-x-auto pb-1 snap-x">
              <article v-for="hour in hours" :key="hour.time" class="chip w-[4.7rem] shrink-0 snap-start px-2 py-3 text-center" :aria-label="hourAria(hour, unit)">
                <p class="text-sm text-[var(--muted)]">{{ clockLabel(hour.time) }}</p>
                <WeatherIcon class="mt-2" :code="hour.weatherCode" :day="hour.isDay" icon-class="mx-auto h-8 w-8" />
                <p class="mt-2 font-medium tabular-nums">{{ formatTemp(hour.temperature, unit) }}</p>
                <p class="text-xs text-[var(--muted)]">{{ formatPercent(hour.precipitationProbability) }}</p>
              </article>
            </div>
          </section>

          <section class="panel p-5 sm:p-6" aria-labelledby="daily-title">
            <h2 id="daily-title" class="font-display text-2xl">Próximos 7 dias</h2>
            <ol class="mt-4 grid gap-2">
              <li v-for="day in forecast.daily" :key="day.date" class="grid grid-cols-[4.4rem_2rem_2.5rem_minmax(0,1fr)_2.5rem_2.5rem] items-center gap-2 sm:gap-3">
                <span class="font-medium">{{ dayLabel(day.date, todayKey(forecast.current.time)) }}</span>
                <WeatherIcon :code="day.weatherCode" :day="true" icon-class="h-7 w-7" />
                <span class="text-sm text-[var(--muted)] tabular-nums">{{ formatPercent(day.precipitationProbability) }}</span>
                <span class="range" aria-hidden="true">
                  <span :style="{ left: `${rangeFor(day, forecast.daily).left}%`, width: `${rangeFor(day, forecast.daily).width}%` }"></span>
                </span>
                <span class="text-right text-sm text-[var(--muted)] tabular-nums">{{ formatTemp(day.tempMin, unit) }}</span>
                <span class="text-right font-medium tabular-nums">{{ formatTemp(day.tempMax, unit) }}</span>
              </li>
            </ol>
          </section>
        </template>
      </main>

      <aside class="grid content-start gap-5" aria-label="Cidades salvas">
        <section class="panel p-5">
          <h2 class="font-display text-2xl">Favoritos</h2>
          <p v-if="saved.favorites.length === 0" class="mt-3 text-sm text-[var(--muted)]">Toque na estrela para fixar uma cidade.</p>
          <ul v-else class="mt-3 grid gap-1">
            <li v-for="item in saved.favorites" :key="item.id" class="flex items-center gap-1">
              <button type="button" class="min-w-0 flex-1 rounded-2xl px-3 py-2 text-left hover:bg-[var(--chip)]" @click="selectCity(item)">
                <span class="block truncate font-medium">{{ item.name }}</span>
                <span class="block truncate text-xs text-[var(--muted)]">{{ cityMeta(item) }}</span>
              </button>
              <button type="button" class="grid h-9 w-9 place-items-center rounded-full" :aria-label="favoriteLabel(item.name, true)" aria-pressed="true" @click="toggleCityFavorite(item)">
                <StarIcon :filled="true" />
              </button>
            </li>
          </ul>
        </section>
        <section class="panel p-5">
          <h2 class="font-display text-2xl">Recentes</h2>
          <p v-if="saved.recents.length === 0" class="mt-3 text-sm text-[var(--muted)]">Suas buscas aparecem aqui.</p>
          <ul v-else class="mt-3 grid gap-1">
            <li v-for="item in saved.recents" :key="item.id" class="flex items-center gap-1">
              <button type="button" class="min-w-0 flex-1 rounded-2xl px-3 py-2 text-left hover:bg-[var(--chip)]" @click="selectCity(item)">
                <span class="block truncate font-medium">{{ item.name }}</span>
                <span class="block truncate text-xs text-[var(--muted)]">{{ cityMeta(item) }}</span>
              </button>
              <button type="button" class="grid h-9 w-9 place-items-center rounded-full" :aria-label="favoriteLabel(item.name, false)" aria-pressed="false" @click="toggleCityFavorite(item)">
                <StarIcon :filled="false" />
              </button>
            </li>
          </ul>
        </section>
      </aside>
    </div>

    <footer class="mt-8 pb-2 text-sm text-[var(--muted)]">
      Dados por
      <a class="link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>
      · Feito por
      <a class="link" href="https://www.linkedin.com/in/gustavogodoy1994/" target="_blank" rel="noreferrer">Gustavo Godoy</a>
    </footer>
  </div>
</template>
