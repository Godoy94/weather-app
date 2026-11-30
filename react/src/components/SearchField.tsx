import { useEffect, useState, type KeyboardEvent } from 'react';
import { cityMeta } from '../lib/storage';
import type { City, SearchPhase } from '../lib/types';

export function SearchField({
  query,
  phase,
  suggestions,
  onQueryChange,
  onSelect,
}: {
  query: string;
  phase: SearchPhase;
  suggestions: City[];
  onQueryChange: (value: string) => void;
  onSelect: (city: City) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const showPanel = open && query.trim().length >= 2;
  const activeCity = suggestions[active];

  useEffect(() => {
    setActive(0);
  }, [suggestions]);

  function choose(city: City) {
    onSelect(city);
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'ArrowDown' && suggestions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index + 1) % suggestions.length);
      return;
    }
    if (event.key === 'ArrowUp' && suggestions.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index - 1 + suggestions.length) % suggestions.length);
      return;
    }
    if (event.key === 'Escape') {
      setOpen(false);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const city = suggestions[active] ?? suggestions[0];
      if (city && phase === 'ready') choose(city);
    }
  }

  return (
    <form
      className="search-card panel relative p-2"
      role="search"
      onSubmit={(event) => event.preventDefault()}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label className="sr-only" htmlFor="city-search">
        Buscar cidade
      </label>
      <input
        id="city-search"
        className="w-full bg-transparent px-4 py-3 text-lg outline-none placeholder:text-[var(--muted)]"
        type="search"
        role="combobox"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="Buscar cidade"
        value={query}
        aria-expanded={showPanel}
        aria-controls="city-results"
        aria-autocomplete="list"
        aria-activedescendant={showPanel && activeCity ? `city-option-${activeCity.id}` : undefined}
        onChange={(event) => {
          onQueryChange(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      {showPanel ? (
        <div
          id="city-results"
          className="absolute top-[calc(100%+0.4rem)] right-0 left-0 z-20 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] shadow-[0_22px_55px_var(--shadow)] backdrop-blur-xl"
        >
          {phase === 'loading' ? (
            <p className="px-4 py-3 text-sm text-[var(--muted)]" role="status">
              Buscando…
            </p>
          ) : null}
          {phase === 'error' ? (
            <p className="px-4 py-3 text-sm" role="alert">
              Não foi possível buscar cidades agora.
            </p>
          ) : null}
          {phase === 'ready' && suggestions.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[var(--muted)]">Nenhuma cidade encontrada.</p>
          ) : null}
          {phase === 'ready' && suggestions.length > 0 ? (
            <ul className="max-h-72 overflow-auto py-1" role="listbox" aria-label="Cidades">
              {suggestions.map((city, index) => (
                <li key={city.id} id={`city-option-${city.id}`} role="option" aria-selected={index === active}>
                  <button
                    type="button"
                    className={`w-full px-4 py-2.5 text-left hover:bg-[var(--chip)] ${index === active ? 'is-active' : ''}`}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      choose(city);
                    }}
                    onMouseEnter={() => setActive(index)}
                  >
                    <span className="block font-medium">{city.name}</span>
                    <span className="block text-sm text-[var(--muted)]">{cityMeta(city)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
