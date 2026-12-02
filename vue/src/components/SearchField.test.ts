import { fireEvent, render, screen } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { defineComponent, h, ref } from 'vue';
import { expect, it } from 'vitest';
import { lisbon } from '../lib/fixture';
import type { City, SearchPhase } from '../lib/types';
import SearchField from './SearchField.vue';

const porto: City = {
  id: 2735943,
  name: 'Porto',
  country: 'Portugal',
  admin1: 'Porto',
  latitude: 41.14961,
  longitude: -8.61099,
  timezone: 'Europe/Lisbon',
};

function field(query: string, phase: SearchPhase, suggestions: City[], onCitySelected = (_city: City) => undefined) {
  return {
    query,
    phase,
    suggestions,
    onCitySelected,
  };
}

it('mostra a sugestão e emite a cidade', async () => {
  const user = userEvent.setup();
  let picked = '';
  render(SearchField, { props: field('Lis', 'ready', [lisbon], (city) => { picked = city.name; }) });
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('option', { name: /Lisboa/ })).toBeInTheDocument();
  expect(screen.getByText('Portugal')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Lisboa/ }));
  expect(picked).toBe('Lisboa');
  expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
});

it('avisa quando a busca não encontra cidades', async () => {
  const user = userEvent.setup();
  render(SearchField, { props: field('zzz', 'ready', []) });
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByText('Nenhuma cidade encontrada.')).toBeInTheDocument();
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('navega com o teclado e confirma a cidade destacada', async () => {
  const user = userEvent.setup();
  let picked = '';
  render(SearchField, { props: field('Lis', 'ready', [lisbon, porto], (city) => { picked = city.name; }) });
  const input = screen.getByRole('combobox');
  await user.click(input);
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${lisbon.id}`);
  await user.keyboard('{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${porto.id}`);
  expect(screen.getByRole('option', { name: /Porto/ })).toHaveAttribute('aria-selected', 'true');
  await user.keyboard('{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${lisbon.id}`);
  await user.keyboard('{ArrowUp}');
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${porto.id}`);
  await user.keyboard('{Enter}');
  expect(picked).toBe('Porto');
  expect(input).toHaveAttribute('aria-expanded', 'false');
});

it('fecha com Escape e ao perder o foco, sem escolher cidade', async () => {
  const user = userEvent.setup();
  let picked = '';
  render(SearchField, { props: field('Lis', 'ready', [lisbon, porto], (city) => { picked = city.name; }) });
  const input = screen.getByRole('combobox');
  await user.click(input);
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(picked).toBe('');

  await user.click(input);
  await fireEvent.focusOut(screen.getByRole('search'), { relatedTarget: null });
  expect(input).toHaveAttribute('aria-expanded', 'false');
});

it('mostra busca e erro, e esconde o painel com menos de duas letras', async () => {
  const user = userEvent.setup();
  let picked = '';
  const view = render(SearchField, {
    props: field('Lis', 'loading', [lisbon], (city) => {
      picked = city.name;
    }),
  });
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('status')).toHaveTextContent('Buscando…');
  expect(screen.queryByRole('option')).not.toBeInTheDocument();
  await user.keyboard('{Enter}');
  expect(picked).toBe('');

  await view.rerender(field('Lis', 'error', [lisbon]));
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível buscar cidades agora.');
  view.unmount();

  render(SearchField, { props: field('L', 'ready', [lisbon]) });
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(screen.queryByText('Lisboa')).not.toBeInTheDocument();
});

it('atualiza o texto digitado e volta o destaque para o começo da lista', async () => {
  const user = userEvent.setup();
  const view = render(SearchField, { props: field('Lis', 'ready', [lisbon, porto]) });
  const input = screen.getByRole('combobox');
  await user.click(input);
  await user.keyboard('{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${porto.id}`);
  await view.rerender(field('Lis', 'ready', [lisbon]));
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${lisbon.id}`);
  view.unmount();

  render(TypingHarness);
  await user.type(screen.getByRole('combobox'), 'Curitiba');
  expect(screen.getByTestId('query')).toHaveTextContent('Curitiba');
});

const TypingHarness = defineComponent({
  setup() {
    const query = ref('');
    return () =>
      h('div', [
        h(SearchField, {
          query: query.value,
          phase: 'idle',
          suggestions: [],
          onQueryChange: (value: string) => {
            query.value = value;
          },
        }),
        h('p', { 'data-testid': 'query' }, query.value),
      ]);
  },
});
