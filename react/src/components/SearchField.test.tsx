import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { lisbon } from '../lib/fixture';
import type { City, SearchPhase } from '../lib/types';
import { SearchField } from './SearchField';

const porto: City = {
  id: 2735943,
  name: 'Porto',
  country: 'Portugal',
  admin1: 'Porto',
  latitude: 41.14961,
  longitude: -8.61099,
  timezone: 'Europe/Lisbon',
};

function Harness({
  phase = 'ready',
  suggestions = [lisbon, porto],
  initialQuery = 'Lis',
}: {
  phase?: SearchPhase;
  suggestions?: City[];
  initialQuery?: string;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [selected, setSelected] = useState('');
  return (
    <>
      <SearchField
        query={query}
        phase={phase}
        suggestions={suggestions}
        onQueryChange={setQuery}
        onSelect={(city) => setSelected(city.name)}
      />
      <p data-testid="picked">{selected}</p>
      <p data-testid="query">{query}</p>
    </>
  );
}

it('mostra a sugestão e emite a cidade', async () => {
  const user = userEvent.setup();
  render(<Harness suggestions={[lisbon]} />);
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('option', { name: /Lisboa/ })).toBeInTheDocument();
  expect(screen.getByText('Portugal')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Lisboa/ }));
  expect(screen.getByTestId('picked')).toHaveTextContent('Lisboa');
  expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
});

it('avisa quando a busca não encontra cidades', async () => {
  const user = userEvent.setup();
  render(<Harness phase="ready" suggestions={[]} />);
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByText('Nenhuma cidade encontrada.')).toBeInTheDocument();
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
});

it('navega com o teclado e confirma a cidade destacada', async () => {
  const user = userEvent.setup();
  render(<Harness />);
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
  expect(screen.getByTestId('picked')).toHaveTextContent('Porto');
  expect(input).toHaveAttribute('aria-expanded', 'false');
});

it('fecha com Escape e ao perder o foco, sem escolher cidade', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  const input = screen.getByRole('combobox');
  await user.click(input);
  expect(screen.getByRole('listbox')).toBeInTheDocument();
  await user.keyboard('{Escape}');
  expect(input).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(screen.getByTestId('picked')).toHaveTextContent('');

  await user.click(input);
  fireEvent.blur(screen.getByRole('search'), { relatedTarget: null });
  expect(input).toHaveAttribute('aria-expanded', 'false');
});

it('mostra busca e erro, e esconde o painel com menos de duas letras', async () => {
  const user = userEvent.setup();
  const { rerender, unmount } = render(<Harness phase="loading" suggestions={[lisbon]} />);
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('status')).toHaveTextContent('Buscando…');
  expect(screen.queryByRole('option')).not.toBeInTheDocument();
  await user.keyboard('{Enter}');
  expect(screen.getByTestId('picked')).toHaveTextContent('');

  rerender(<Harness phase="error" suggestions={[lisbon]} />);
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível buscar cidades agora.');
  unmount();

  render(<Harness phase="ready" suggestions={[lisbon]} initialQuery="L" />);
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  expect(screen.queryByText('Lisboa')).not.toBeInTheDocument();
});

it('atualiza o texto digitado e volta o destaque para o começo da lista', async () => {
  const user = userEvent.setup();
  const { rerender } = render(
    <SearchField query="Lis" phase="ready" suggestions={[lisbon, porto]} onQueryChange={() => undefined} onSelect={() => undefined} />,
  );
  const input = screen.getByRole('combobox');
  await user.click(input);
  await user.keyboard('{ArrowDown}');
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${porto.id}`);

  rerender(
    <SearchField query="Lis" phase="ready" suggestions={[lisbon]} onQueryChange={() => undefined} onSelect={() => undefined} />,
  );
  expect(input).toHaveAttribute('aria-activedescendant', `city-option-${lisbon.id}`);
  rerender(<Harness initialQuery="" suggestions={[]} />);
  await user.type(screen.getByRole('combobox'), 'Curitiba');
  expect(screen.getByTestId('query')).toHaveTextContent('Curitiba');
});
