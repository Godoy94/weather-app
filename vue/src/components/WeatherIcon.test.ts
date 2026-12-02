import { render } from '@testing-library/vue';
import { expect, it } from 'vitest';
import WeatherIcon from './WeatherIcon.vue';

it('desenha sol de dia e lua de noite', () => {
  const day = render(WeatherIcon, { props: { code: 0, day: true } });
  expect(day.container.querySelector('path[stroke]')).toBeTruthy();
  expect(day.container.querySelectorAll('path').length).toBeGreaterThan(1);

  const night = render(WeatherIcon, { props: { code: 0, day: false } });
  expect(night.container.querySelector('path[stroke]')).toBeNull();
  expect(night.container.querySelectorAll('path')).toHaveLength(2);
});

it('desenha neblina só com traços, trovoada com raio e nuvem no código desconhecido', () => {
  const fog = render(WeatherIcon, { props: { code: 45, day: true } });
  expect(fog.container.querySelector('path[fill="currentColor"]')).toBeNull();
  expect(fog.container.querySelector('path[stroke]')).toBeTruthy();

  const storm = render(WeatherIcon, { props: { code: 95, day: false } });
  const shapes = [...storm.container.querySelectorAll('path')].map((path) => path.getAttribute('d'));
  expect(shapes.some((shape) => shape?.includes('M34 38h-8'))).toBe(true);

  const unknown = render(WeatherIcon, { props: { code: 100, day: true } });
  expect(unknown.container.querySelectorAll('path')).toHaveLength(1);
  expect(unknown.container.querySelector('path[stroke]')).toBeNull();
});
