<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { cityMeta } from '../lib/storage';
import type { City, SearchPhase } from '../lib/types';

const props = defineProps<{
  query: string;
  phase: SearchPhase;
  suggestions: City[];
}>();

const emit = defineEmits<{
  queryChange: [value: string];
  citySelected: [city: City];
}>();

const open = ref(false);
const active = ref(0);

watch(
  () => props.suggestions,
  () => {
    active.value = 0;
  },
);

const showPanel = computed(() => open.value && props.query.trim().length >= 2);
const activeCity = computed(() => props.suggestions[active.value]);

function choose(city: City) {
  emit('citySelected', city);
  open.value = false;
}

function onInput(event: Event) {
  const value = event.target instanceof HTMLInputElement ? event.target.value : '';
  emit('queryChange', value);
  open.value = true;
}

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget;
  const host = event.currentTarget;
  if (next instanceof Node && host instanceof Node && host.contains(next)) return;
  open.value = false;
}

function onKeydown(event: KeyboardEvent) {
  const items = props.suggestions;
  if (event.key === 'ArrowDown' && items.length > 0) {
    event.preventDefault();
    open.value = true;
    active.value = (active.value + 1) % items.length;
    return;
  }
  if (event.key === 'ArrowUp' && items.length > 0) {
    event.preventDefault();
    open.value = true;
    active.value = (active.value - 1 + items.length) % items.length;
    return;
  }
  if (event.key === 'Escape') {
    open.value = false;
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    const city = items[active.value] ?? items[0];
    if (city && props.phase === 'ready') choose(city);
  }
}
</script>

<template>
  <form class="search-card panel relative p-2" role="search" @submit.prevent @focusout="onFocusOut">
    <label class="sr-only" for="city-search">Buscar cidade</label>
    <input
      id="city-search"
      class="w-full bg-transparent px-4 py-3 text-lg outline-none placeholder:text-[var(--muted)]"
      type="search"
      role="combobox"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      placeholder="Buscar cidade"
      :value="query"
      :aria-expanded="showPanel"
      aria-controls="city-results"
      aria-autocomplete="list"
      :aria-activedescendant="showPanel && activeCity ? `city-option-${activeCity.id}` : undefined"
      @input="onInput"
      @focus="open = true"
      @keydown="onKeydown"
    />
    <div
      v-if="showPanel"
      id="city-results"
      class="absolute top-[calc(100%+0.4rem)] right-0 left-0 z-20 overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] shadow-[0_22px_55px_var(--shadow)] backdrop-blur-xl"
    >
      <p v-if="phase === 'loading'" class="px-4 py-3 text-sm text-[var(--muted)]" role="status">Buscando…</p>
      <p v-else-if="phase === 'error'" class="px-4 py-3 text-sm" role="alert">Não foi possível buscar cidades agora.</p>
      <p v-else-if="suggestions.length === 0" class="px-4 py-3 text-sm text-[var(--muted)]">Nenhuma cidade encontrada.</p>
      <ul v-else class="max-h-72 overflow-auto py-1" role="listbox" aria-label="Cidades">
        <li
          v-for="(city, index) in suggestions"
          :id="`city-option-${city.id}`"
          :key="city.id"
          role="option"
          :aria-selected="index === active"
        >
          <button
            type="button"
            class="w-full px-4 py-2.5 text-left hover:bg-[var(--chip)]"
            :class="{ 'is-active': index === active }"
            @mousedown.prevent="choose(city)"
            @mouseenter="active = index"
          >
            <span class="block font-medium">{{ city.name }}</span>
            <span class="block text-sm text-[var(--muted)]">{{ cityMeta(city) }}</span>
          </button>
        </li>
      </ul>
    </div>
  </form>
</template>
