import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import App from './App';
import { forecastFixture, lisbon } from './lib/fixture';

beforeEach(() => {
  localStorage.clear();
});

it('mostra São Paulo, converte a unidade e salva um favorito', async () => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  expect(await screen.findByTestId('current-temp')).toHaveTextContent('25°');
  expect(screen.getByRole('heading', { name: 'São Paulo' })).toBeInTheDocument();
  expect(screen.getByText('Parcialmente nublado')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Próximas 24 horas' })).toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(24);

  await user.click(screen.getByRole('button', { name: '°F' }));
  expect(screen.getByTestId('current-temp')).toHaveTextContent('78°');
  expect(screen.getByRole('button', { name: '°F' })).toHaveAttribute('aria-pressed', 'true');

  await user.click(screen.getByRole('button', { name: 'Adicionar São Paulo aos favoritos' }));
  expect(screen.getAllByRole('button', { name: 'Remover São Paulo dos favoritos' })).toHaveLength(2);
});

it('busca Lisboa e carrega a cidade escolhida', async () => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  await user.type(screen.getByRole('combobox'), 'Lis');
  await user.click(await screen.findByRole('button', { name: /Lisboa/ }));
  expect(await screen.findByRole('heading', { name: 'Lisboa' })).toBeInTheDocument();
});

it('explica a falha de localização sem apagar a previsão', async () => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  Object.defineProperty(navigator, 'geolocation', {
    configurable: true,
    value: {
      getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) => {
        error({
          code: 1,
          message: 'denied',
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        } as GeolocationPositionError);
      },
    },
  });
  await user.click(screen.getByRole('button', { name: /Usar minha localização/ }));
  expect(await screen.findByRole('status')).toHaveTextContent('Permissão de localização negada');
  expect(screen.getByRole('heading', { name: 'São Paulo' })).toBeInTheDocument();
});

it('mostra o erro e tenta de novo', async () => {
  let calls = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      calls += 1;
      if (calls === 1) return new Response('erro', { status: 500 });
      return json(forecastFixture);
    }),
  );
  const user = userEvent.setup();
  render(<App />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar a previsão');
  await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByTestId('current-temp')).toHaveTextContent('25°');
});

function mockApis() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('geocoding-api.open-meteo.com')) return json({ results: [lisbon] });
      if (url.includes('api.open-meteo.com')) return json(forecastFixture);
      return new Response('no', { status: 404 });
    }),
  );
}

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
