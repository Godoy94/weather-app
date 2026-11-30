import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';
import { lisbon } from '../lib/fixture';
import type { City, SearchPhase } from '../lib/types';
import { SearchField } from './SearchField';

function Harness({ phase = 'ready', suggestions = [lisbon] }: { phase?: SearchPhase; suggestions?: City[] }) {
  const [query, setQuery] = useState('Lis');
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
    </>
  );
}

it('mostra a sugestão e emite a cidade', async () => {
  const user = userEvent.setup();
  render(<Harness />);
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByRole('option', { name: /Lisboa/ })).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /Lisboa/ }));
  expect(screen.getByTestId('picked')).toHaveTextContent('Lisboa');
});

it('avisa quando a busca não encontra cidades', async () => {
  const user = userEvent.setup();
  render(<Harness phase="ready" suggestions={[]} />);
  await user.click(screen.getByRole('combobox'));
  expect(screen.getByText('Nenhuma cidade encontrada.')).toBeInTheDocument();
});
