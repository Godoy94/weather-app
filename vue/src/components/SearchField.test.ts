import { render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { expect, it } from 'vitest';
import { lisbon } from '../lib/fixture';
import type { City } from '../lib/types';
import SearchField from './SearchField.vue';

it('mostra a sugestão e emite a cidade', async () => {
  const user = userEvent.setup();
  let picked = '';
  render(SearchField, {
    props: {
      query: 'Lis',
      phase: 'ready',
      suggestions: [lisbon],
      onCitySelected: (city: City) => {
        picked = city.name;
      },
    },
  });
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('option', { name: /Lisboa/ })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Lisboa/ }));
  expect(picked).toBe('Lisboa');
});

it('avisa quando a busca não encontra cidades', async () => {
  const user = userEvent.setup();
  render(SearchField, {
    props: {
      query: 'zzz',
      phase: 'ready',
      suggestions: [],
    },
  });
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByText('Nenhuma cidade encontrada.')).toBeInTheDocument();
});
