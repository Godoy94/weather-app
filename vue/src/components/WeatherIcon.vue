<script setup lang="ts">
import { computed } from 'vue';
import { iconKind, weatherGlyph } from '../lib/weather';

const props = withDefaults(
  defineProps<{
    code: number;
    day?: boolean;
    iconClass?: string;
  }>(),
  { day: true, iconClass: 'h-8 w-8' },
);

const glyph = computed(() => weatherGlyph(iconKind(props.code), props.day));
</script>

<template>
  <svg viewBox="0 0 64 64" :class="iconClass" aria-hidden="true">
    <path v-for="shape in glyph.fills" :key="shape" :d="shape" fill="currentColor" />
    <path
      v-for="stroke in glyph.strokes"
      :key="stroke.d"
      :d="stroke.d"
      fill="none"
      stroke="currentColor"
      :stroke-width="stroke.width"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>
</template>
