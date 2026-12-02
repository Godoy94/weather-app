import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { WeatherIcon } from './WeatherIcon';

it('desenha sol de dia e lua de noite', () => {
  const day = render(<WeatherIcon code={0} day />);
  expect(day.container.querySelector('path[stroke]')).toBeTruthy();
  expect(day.container.querySelectorAll('path').length).toBeGreaterThan(1);

  const night = render(<WeatherIcon code={0} day={false} />);
  expect(night.container.querySelector('path[stroke]')).toBeNull();
  expect(night.container.querySelectorAll('path')).toHaveLength(2);
});

it('desenha neblina só com traços, trovoada com raio e nuvem no código desconhecido', () => {
  const fog = render(<WeatherIcon code={45} day />);
  expect(fog.container.querySelector('path[fill="currentColor"]')).toBeNull();
  expect(fog.container.querySelector('path[stroke]')).toBeTruthy();

  const storm = render(<WeatherIcon code={95} day={false} />);
  const shapes = [...storm.container.querySelectorAll('path')].map((path) => path.getAttribute('d'));
  expect(shapes.some((shape) => shape?.includes('M34 38h-8'))).toBe(true);

  const unknown = render(<WeatherIcon code={100} day />);
  expect(unknown.container.querySelectorAll('path')).toHaveLength(1);
  expect(unknown.container.querySelector('path[stroke]')).toBeNull();
});
