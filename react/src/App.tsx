import { useEffect } from 'react';
import { SearchField } from './components/SearchField';
import { StarIcon } from './components/StarIcon';
import { WeatherIcon } from './components/WeatherIcon';
import { useHorizonte } from './hooks/useHorizonte';
import { cityMeta } from './lib/storage';
import type { DayPoint, HourPoint } from './lib/types';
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

export default function App() {
  const weather = useHorizonte();
  const forecast = weather.forecast;
  const sky = forecast ? describeWeather(forecast.current.weatherCode, forecast.current.isDay).sky : 'partly-day';
  const hours = forecast ? nextHours(forecast.hourly, forecast.current.time) : [];
  const showError = weather.forecastStatus === 'error';
  const showLoading = !showError && forecast === null;

  useEffect(() => {
    document.documentElement.dataset['sky'] = sky;
  }, [sky]);

  return (
    <>
      <a className="skip-link" href="#conteudo">
        Ir para o conteúdo
      </a>
      <div className="atmosphere" aria-hidden="true">
        <div className="stars"></div>
        <div className="horizon"></div>
      </div>
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[var(--ink)] text-[var(--bg-0)]" aria-hidden="true">
              <svg viewBox="0 0 32 32" className="h-7 w-7">
                <circle cx="16" cy="14" r="5" fill="currentColor" />
                <path d="M5 21h22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            <div>
              <p className="font-display text-2xl leading-none">Horizonte</p>
              <p className="text-sm text-[var(--muted)]">previsão aberta</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="chip flex p-1" role="group" aria-label="Unidade de temperatura">
              <button
                type="button"
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${weather.unit === 'celsius' ? 'is-selected' : ''}`}
                aria-pressed={weather.unit === 'celsius'}
                onClick={() => weather.setUnit('celsius')}
              >
                °C
              </button>
              <button
                type="button"
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${weather.unit === 'fahrenheit' ? 'is-selected' : ''}`}
                aria-pressed={weather.unit === 'fahrenheit'}
                onClick={() => weather.setUnit('fahrenheit')}
              >
                °F
              </button>
            </div>
            <button
              type="button"
              className="chip inline-flex items-center gap-2 px-3 py-2 text-sm font-medium disabled:opacity-60"
              disabled={weather.locating}
              onClick={() => void weather.useMyLocation()}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M12 3v3M12 18v3M3 12h3M18 12h3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span className="hidden sm:inline">{weather.locating ? 'Localizando…' : 'Usar minha localização'}</span>
              <span className="sm:hidden">{weather.locating ? '…' : 'Localização'}</span>
            </button>
          </div>
        </header>

        {weather.notice ? (
          <p className="panel mt-4 px-4 py-3 text-sm" role="status">
            {weather.notice}
          </p>
        ) : null}

        <div className="mt-6 grid min-w-0 flex-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_19rem]">
          <main id="conteudo" className="grid min-w-0 grid-cols-1 gap-5">
            <SearchField
              query={weather.query}
              phase={weather.searchPhase}
              suggestions={weather.suggestions}
              onQueryChange={weather.setQuery}
              onSelect={weather.selectCity}
            />

            {showError ? (
              <section className="panel px-6 py-10 text-center" role="alert">
                <h1 className="font-display text-3xl">Não foi possível carregar a previsão</h1>
                <p className="mx-auto mt-3 max-w-md text-[var(--muted)]">
                  Verifique a conexão e tente de novo. A busca de cidades continua disponível.
                </p>
                <button
                  type="button"
                  className="mt-6 rounded-full bg-[var(--accent)] px-5 py-2.5 font-medium text-[var(--on-accent)]"
                  onClick={weather.retry}
                >
                  Tentar novamente
                </button>
              </section>
            ) : null}

            {showLoading ? (
              <>
                <section className="panel p-6 sm:p-8" aria-busy="true" aria-live="polite">
                  <p className="text-sm text-[var(--muted)]">Carregando previsão</p>
                  <h1 className="font-display mt-2 text-4xl">{weather.city.name}</h1>
                  <div className="skeleton mt-6 h-24 w-48"></div>
                  <div className="mt-6 grid grid-cols-3 gap-3">
                    <div className="skeleton h-16"></div>
                    <div className="skeleton h-16"></div>
                    <div className="skeleton h-16"></div>
                  </div>
                </section>
                <div className="panel p-5">
                  <div className="skeleton h-28"></div>
                </div>
                <div className="panel p-5">
                  <div className="skeleton h-56"></div>
                </div>
              </>
            ) : null}

            {forecast ? (
              <>
                <section className="panel p-6 sm:p-8" aria-live="polite">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-medium tracking-[0.18em] text-[var(--muted)] uppercase">Agora</p>
                      <h1 className="font-display mt-2 text-4xl leading-none sm:text-5xl">{weather.city.name}</h1>
                      <p className="mt-2 text-[var(--muted)]">{cityMeta(weather.city)}</p>
                      <p className="mt-1 text-sm text-[var(--muted)]">{longDate(forecast.current.time)}</p>
                    </div>
                    <button
                      type="button"
                      className="chip grid h-11 w-11 shrink-0 place-items-center"
                      aria-pressed={weather.favoriteActive}
                      aria-label={favoriteLabel(weather.city.name, weather.favoriteActive)}
                      onClick={() => weather.toggleCityFavorite()}
                    >
                      <StarIcon filled={weather.favoriteActive} />
                    </button>
                  </div>
                  <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
                    <p className="font-display text-[5.25rem] leading-none tracking-tight tabular-nums sm:text-8xl" data-testid="current-temp">
                      {formatTemp(forecast.current.temperature, weather.unit)}
                    </p>
                    <div className="flex items-center gap-3 pb-2">
                      <WeatherIcon code={forecast.current.weatherCode} day={forecast.current.isDay} className="h-16 w-16 text-[var(--accent)]" />
                      <p className="max-w-44 text-lg leading-tight">{conditionLabel(forecast.current.weatherCode)}</p>
                    </div>
                  </div>
                  <dl className="mt-8 grid grid-cols-3 gap-3">
                    <div className="chip px-3 py-3">
                      <dt className="text-xs tracking-wide text-[var(--muted)] uppercase">Sensação</dt>
                      <dd className="mt-1 text-lg font-medium tabular-nums">{formatTemp(forecast.current.apparentTemperature, weather.unit)}</dd>
                    </div>
                    <div className="chip px-3 py-3">
                      <dt className="text-xs tracking-wide text-[var(--muted)] uppercase">Umidade</dt>
                      <dd className="mt-1 text-lg font-medium tabular-nums">{formatPercent(forecast.current.humidity)}</dd>
                    </div>
                    <div className="chip px-3 py-3">
                      <dt className="text-xs tracking-wide text-[var(--muted)] uppercase">Vento</dt>
                      <dd className="mt-1 text-lg font-medium tabular-nums">{formatWind(forecast.current.windSpeed)}</dd>
                    </div>
                  </dl>
                  {forecast.daily[0]?.sunrise && forecast.daily[0].sunset ? (
                    <p className="mt-4 text-sm text-[var(--muted)]">
                      Nascer {clockLabel(forecast.daily[0].sunrise)} · Pôr do sol {clockLabel(forecast.daily[0].sunset)}
                    </p>
                  ) : null}
                </section>

                <section className="panel p-5 sm:p-6" aria-labelledby="hourly-title">
                  <div className="mb-4 flex items-baseline justify-between gap-3">
                    <h2 id="hourly-title" className="font-display text-2xl">
                      Próximas 24 horas
                    </h2>
                    {weather.forecastStatus === 'loading' ? <p className="text-sm text-[var(--muted)]">Atualizando…</p> : null}
                  </div>
                  <div className="filmstrip flex min-w-0 gap-2 overflow-x-auto pb-1 snap-x">
                    {hours.map((hour) => (
                      <article key={hour.time} className="chip w-[4.7rem] shrink-0 snap-start px-2 py-3 text-center" aria-label={hourAria(hour, weather.unit)}>
                        <p className="text-sm text-[var(--muted)]">{clockLabel(hour.time)}</p>
                        <WeatherIcon code={hour.weatherCode} day={hour.isDay} className="mx-auto mt-2 h-8 w-8" />
                        <p className="mt-2 font-medium tabular-nums">{formatTemp(hour.temperature, weather.unit)}</p>
                        <p className="text-xs text-[var(--muted)]">{formatPercent(hour.precipitationProbability)}</p>
                      </article>
                    ))}
                  </div>
                </section>

                <section className="panel p-5 sm:p-6" aria-labelledby="daily-title">
                  <h2 id="daily-title" className="font-display text-2xl">
                    Próximos 7 dias
                  </h2>
                  <ol className="mt-4 grid gap-2">
                    {forecast.daily.map((day) => {
                      const range = rangeFor(day, forecast.daily);
                      return (
                        <li key={day.date} className="grid grid-cols-[4.4rem_2rem_2.5rem_minmax(0,1fr)_2.5rem_2.5rem] items-center gap-2 sm:gap-3">
                          <span className="font-medium">{dayLabel(day.date, todayKey(forecast.current.time))}</span>
                          <WeatherIcon code={day.weatherCode} day className="h-7 w-7" />
                          <span className="text-sm text-[var(--muted)] tabular-nums">{formatPercent(day.precipitationProbability)}</span>
                          <span className="range" aria-hidden="true">
                            <span style={{ left: `${range.left}%`, width: `${range.width}%` }}></span>
                          </span>
                          <span className="text-right text-sm text-[var(--muted)] tabular-nums">{formatTemp(day.tempMin, weather.unit)}</span>
                          <span className="text-right font-medium tabular-nums">{formatTemp(day.tempMax, weather.unit)}</span>
                        </li>
                      );
                    })}
                  </ol>
                </section>
              </>
            ) : null}
          </main>

          <aside className="grid content-start gap-5" aria-label="Cidades salvas">
            <section className="panel p-5">
              <h2 className="font-display text-2xl">Favoritos</h2>
              {weather.saved.favorites.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--muted)]">Toque na estrela para fixar uma cidade.</p>
              ) : (
                <ul className="mt-3 grid gap-1">
                  {weather.saved.favorites.map((item) => (
                    <li key={item.id} className="flex items-center gap-1">
                      <button type="button" className="min-w-0 flex-1 rounded-2xl px-3 py-2 text-left hover:bg-[var(--chip)]" onClick={() => weather.selectCity(item)}>
                        <span className="block truncate font-medium">{item.name}</span>
                        <span className="block truncate text-xs text-[var(--muted)]">{cityMeta(item)}</span>
                      </button>
                      <button
                        type="button"
                        className="grid h-9 w-9 place-items-center rounded-full"
                        aria-label={favoriteLabel(item.name, true)}
                        aria-pressed="true"
                        onClick={() => weather.toggleCityFavorite(item)}
                      >
                        <StarIcon filled />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="panel p-5">
              <h2 className="font-display text-2xl">Recentes</h2>
              {weather.saved.recents.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--muted)]">Suas buscas aparecem aqui.</p>
              ) : (
                <ul className="mt-3 grid gap-1">
                  {weather.saved.recents.map((item) => (
                    <li key={item.id} className="flex items-center gap-1">
                      <button type="button" className="min-w-0 flex-1 rounded-2xl px-3 py-2 text-left hover:bg-[var(--chip)]" onClick={() => weather.selectCity(item)}>
                        <span className="block truncate font-medium">{item.name}</span>
                        <span className="block truncate text-xs text-[var(--muted)]">{cityMeta(item)}</span>
                      </button>
                      <button
                        type="button"
                        className="grid h-9 w-9 place-items-center rounded-full"
                        aria-label={favoriteLabel(item.name, false)}
                        aria-pressed="false"
                        onClick={() => weather.toggleCityFavorite(item)}
                      >
                        <StarIcon filled={false} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>

        <footer className="mt-8 pb-2 text-sm text-[var(--muted)]">
          Dados por{' '}
          <a className="link" href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>{' '}
          · Feito por{' '}
          <a className="link" href="https://www.linkedin.com/in/gustavogodoy1994/" target="_blank" rel="noreferrer">
            Gustavo Godoy
          </a>
        </footer>
      </div>
    </>
  );
}

function rangeFor(day: DayPoint, days: DayPoint[]) {
  const domain = temperatureDomain(days);
  return rangePercents(day.tempMin, day.tempMax, domain.min, domain.max);
}

function hourAria(hour: HourPoint, unit: 'celsius' | 'fahrenheit') {
  return `${clockLabel(hour.time)}, ${conditionLabel(hour.weatherCode)}, ${formatTemp(hour.temperature, unit)}, precipitação ${formatPercent(hour.precipitationProbability)}`;
}

function favoriteLabel(name: string, favorite: boolean) {
  return favorite ? `Remover ${name} dos favoritos` : `Adicionar ${name} aos favoritos`;
}
