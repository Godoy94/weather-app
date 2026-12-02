import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';
import App from './App';
import { forecastFixture, lisbon } from './lib/fixture';
import { STORAGE_KEY } from './lib/storage';
import type { City } from './lib/types';

const porto: City = {
  id: 2735943,
  name: 'Porto',
  country: 'Portugal',
  admin1: 'Porto',
  latitude: 41.14961,
  longitude: -8.61099,
  timezone: 'Europe/Lisbon',
};

beforeEach(() => {
  localStorage.clear();
});

it('mostra São Paulo, converte a unidade e salva um favorito', async () => {
  const fetchMock = mockApis();
  const user = userEvent.setup();
  render(<App />);
  expect(await screen.findByTestId('current-temp')).toHaveTextContent('25°');
  expect(screen.getByRole('heading', { name: 'São Paulo' })).toBeInTheDocument();
  expect(screen.getByText('Parcialmente nublado')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Próximas 24 horas' })).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'Próximos 7 dias' })).toBeInTheDocument();
  expect(screen.getAllByRole('article')).toHaveLength(24);
  expect(document.querySelectorAll('ol li')).toHaveLength(7);
  expect(screen.getByText('Hoje')).toBeInTheDocument();
  expect(screen.getByText('Amanhã')).toBeInTheDocument();
  expect(screen.getByRole('article', { name: '10:00, Chuva leve, 21°, precipitação 70%' })).toBeInTheDocument();
  expect(screen.getByText('Sensação').closest('div')).toHaveTextContent('29°');
  expect(screen.getByText('Umidade').closest('div')).toHaveTextContent('71%');
  expect(screen.getByText('Vento').closest('div')).toHaveTextContent('12 km/h');
  expect(screen.getByText(/Nascer 05:12/)).toHaveTextContent('Pôr do sol 18:34');
  expect(screen.getByText('Toque na estrela para fixar uma cidade.')).toBeInTheDocument();
  expect(screen.getByText('Suas buscas aparecem aqui.')).toBeInTheDocument();

  const calls = fetchMock.mock.calls.length;
  await user.click(screen.getByRole('button', { name: '°F' }));
  expect(screen.getByTestId('current-temp')).toHaveTextContent('78°');
  expect(screen.getByRole('button', { name: '°F' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getByRole('button', { name: '°C' })).toHaveAttribute('aria-pressed', 'false');
  expect(fetchMock).toHaveBeenCalledTimes(calls);

  await user.click(screen.getByRole('button', { name: '°C' }));
  expect(screen.getByTestId('current-temp')).toHaveTextContent('25°');
  expect(fetchMock).toHaveBeenCalledTimes(calls);

  await user.click(screen.getByRole('button', { name: 'Adicionar São Paulo aos favoritos' }));
  expect(screen.getAllByRole('button', { name: 'Remover São Paulo dos favoritos' })).toHaveLength(2);
  expect(screen.queryByText('Toque na estrela para fixar uma cidade.')).not.toBeInTheDocument();
});

it('busca Lisboa e carrega a cidade escolhida', async () => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  await user.type(screen.getByRole('combobox'), 'Lis');
  expect(screen.getByRole('status')).toHaveTextContent('Buscando…');
  await user.click(await screen.findByRole('button', { name: /Lisboa/ }));
  await shownCity('Lisboa');
  expect(screen.getByRole('heading', { name: 'Lisboa' }).parentElement).toHaveTextContent('Portugal');
  expect(screen.getByRole('combobox')).toHaveValue('');
});

it.each([
  [1, 'Permissão de localização negada'],
  [2, 'Não foi possível determinar sua posição'],
  [3, 'A localização demorou demais'],
] as const)('mantém a previsão quando a localização falha com o código %s', async (code, message) => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  stubGeolocation({
    getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) => {
      error({
        code,
        message: 'falhou',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError);
    },
  });
  await user.click(screen.getByRole('button', { name: /Usar minha localização/ }));
  expect(await screen.findByRole('status')).toHaveTextContent(message);
  expect(screen.getByRole('heading', { name: 'São Paulo' })).toBeInTheDocument();
  expect(screen.getByTestId('current-temp')).toHaveTextContent('25°');
  expect(screen.getByRole('button', { name: /Usar minha localização/ })).toBeEnabled();
});

it('explica quando o navegador não oferece geolocalização', async () => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  Reflect.deleteProperty(navigator, 'geolocation');
  await user.click(screen.getByRole('button', { name: /Usar minha localização/ }));
  expect(await screen.findByRole('status')).toHaveTextContent('não oferece geolocalização');
  expect(screen.getByRole('heading', { name: 'São Paulo' })).toBeInTheDocument();
});

it('usa a posição do navegador e apaga o aviso anterior', async () => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  stubGeolocation({
    getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) => {
      error({ code: 1, message: 'denied', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
    },
  });
  await user.click(screen.getByRole('button', { name: /Usar minha localização/ }));
  expect(await screen.findByRole('status')).toHaveTextContent('Permissão de localização negada');

  let finish: PositionCallback = () => undefined;
  stubGeolocation({
    getCurrentPosition: (success: PositionCallback) => {
      finish = success;
    },
  });
  await user.click(screen.getByRole('button', { name: /Usar minha localização/ }));
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Localizando/ })).toBeDisabled();
  finish({ coords: { latitude: -23.547, longitude: -46.636 } } as GeolocationPosition);
  await shownCity('Minha localização');
  expect(screen.getAllByText('23,55° S, 46,64° O').length).toBeGreaterThan(0);
  expect(screen.getByRole('button', { name: /Usar minha localização/ })).toBeEnabled();
  expect(screen.getByTestId('current-temp')).toHaveTextContent('25°');
  expect(screen.queryByText('Suas buscas aparecem aqui.')).not.toBeInTheDocument();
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
  expect(screen.getByRole('combobox')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
  expect(await screen.findByTestId('current-temp')).toHaveTextContent('25°');
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('mostra o carregamento e trata um corpo inválido como falha', async () => {
  let resolveForecast: (response: Response) => void = () => undefined;
  vi.stubGlobal(
    'fetch',
    vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveForecast = resolve;
        }),
    ),
  );
  const { unmount } = render(<App />);
  expect(await screen.findByText('Carregando previsão')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: 'São Paulo' })).toBeInTheDocument();
  expect(screen.queryByTestId('current-temp')).not.toBeInTheDocument();
  resolveForecast(json(forecastFixture));
  expect(await screen.findByTestId('current-temp')).toHaveTextContent('25°');
  unmount();

  vi.stubGlobal('fetch', vi.fn(async () => new Response('{', { status: 200 })));
  render(<App />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar a previsão');
});

it('mostra a lista vazia de horas e traço quando não há chance de chuva', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () =>
      json({
        ...forecastFixture,
        hourly: { time: [], temperature_2m: [], weather_code: [], precipitation_probability: [], is_day: [] },
        daily: { ...forecastFixture.daily, precipitation_probability_max: [null, null, null, null, null, null, null] },
      }),
    ),
  );
  render(<App />);
  expect(await screen.findByTestId('current-temp')).toHaveTextContent('25°');
  expect(screen.getByRole('heading', { name: 'Próximas 24 horas' })).toBeInTheDocument();
  expect(screen.queryAllByRole('article')).toHaveLength(0);
  expect(screen.getAllByText('—')).toHaveLength(7);
});

it('avisa quando a busca falha ou não encontra nada, e não busca com uma letra', async () => {
  const fetchMock = mockApis(async (url) => {
    if (new URL(url).searchParams.get('name') === 'zzz') return json({ results: [] });
    return new Response('erro', { status: 500 });
  });
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  fetchMock.mockClear();

  await user.type(screen.getByRole('combobox'), 'L');
  expect(screen.getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(fetchMock.mock.calls.some(([input]) => String(input).includes('geocoding'))).toBe(false);

  await user.type(screen.getByRole('combobox'), 'is');
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível buscar cidades agora.');
  expect(screen.getByRole('heading', { name: 'São Paulo' })).toBeInTheDocument();

  await user.clear(screen.getByRole('combobox'));
  await user.type(screen.getByRole('combobox'), 'zzz');
  expect(await screen.findByText('Nenhuma cidade encontrada.')).toBeInTheDocument();
});

it('abre um favorito, volta numa recente e desfaz o favorito', async () => {
  mockApis();
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  await user.click(screen.getByRole('button', { name: 'Adicionar São Paulo aos favoritos' }));
  await user.type(screen.getByRole('combobox'), 'Lis');
  await user.click(await screen.findByRole('button', { name: /Lisboa/ }));
  await shownCity('Lisboa');

  const saved = screen.getByRole('complementary', { name: 'Cidades salvas' });
  await user.click(cityButton(saved, 'São Paulo'));
  await shownCity('São Paulo');
  await user.click(cityButton(saved, 'Lisboa'));
  await shownCity('Lisboa');

  await user.click(within(saved).getByRole('button', { name: 'Remover São Paulo dos favoritos' }));
  expect(screen.getByText('Toque na estrela para fixar uma cidade.')).toBeInTheDocument();
  expect(cityButton(saved, 'São Paulo')).toBeTruthy();
  expect(within(saved).getByRole('button', { name: 'Adicionar São Paulo aos favoritos' })).toBeInTheDocument();
});

it('retoma a cidade e a unidade salvas neste aparelho', async () => {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      unit: 'fahrenheit',
      lastCityId: lisbon.id,
      cities: [{ ...lisbon, favorite: true, visitedAt: 5 }],
    }),
  );
  const fetchMock = mockApis();
  render(<App />);
  await shownCity('Lisboa');
  expect(screen.getByTestId('current-temp')).toHaveTextContent('78°');
  expect(screen.getByRole('button', { name: '°F' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getAllByRole('button', { name: 'Remover Lisboa dos favoritos' })).toHaveLength(2);
  expect(screen.getByText('Suas buscas aparecem aqui.')).toBeInTheDocument();
  const forecastUrl = String(fetchMock.mock.calls[0]?.[0]);
  expect(new URL(forecastUrl).searchParams.get('latitude')).toBe('38.7167');
});

it('ignora o armazenamento corrompido e começa em São Paulo', async () => {
  localStorage.setItem(STORAGE_KEY, '{');
  mockApis();
  render(<App />);
  await shownCity('São Paulo');
  expect(screen.getByTestId('current-temp')).toHaveTextContent('25°');
  expect(screen.getByRole('button', { name: '°C' })).toHaveAttribute('aria-pressed', 'true');
});

it('não trata o cancelamento da previsão como erro', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    }),
  );
  render(<App />);
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  expect(screen.getByText('Carregando previsão')).toBeInTheDocument();
});

it('ignora a previsão de uma cidade que já foi trocada', async () => {
  const pending: Pending[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      return new Promise<Response>((resolve) => {
        pending.push({ url, resolve, signal: init?.signal });
      });
    }),
  );
  const user = userEvent.setup();
  render(<App />);
  expect(await screen.findByText('Carregando previsão')).toBeInTheDocument();
  await user.type(screen.getByRole('combobox'), 'Lis');
  const search = await waitPending(pending, (url) => new URL(url).searchParams.get('name') === 'Lis');
  search.resolve(json({ results: [lisbon] }));
  await user.click(await screen.findByRole('button', { name: /Lisboa/ }));
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: 'Lisboa' })).toBeInTheDocument();
    expect(screen.getByText('Carregando previsão')).toBeInTheDocument();
  });

  const current = pending.find((item) => latitude(item.url) === '38.7167' && !item.signal?.aborted);
  const stale = pending.find((item) => latitude(item.url) === '-23.5475');
  if (!current || !stale) throw new Error('pedidos de previsão não encontrados');
  expect(stale.signal?.aborted).toBe(true);
  current.resolve(json(withTemperature(10)));
  expect(await screen.findByTestId('current-temp')).toHaveTextContent('10°');
  stale.resolve(json(withTemperature(40)));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
  expect(screen.getByTestId('current-temp')).toHaveTextContent('10°');
});

it('ignora uma sugestão de busca que chegou atrasada', async () => {
  const searches: Pending[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('geocoding-api.open-meteo.com')) {
        return new Promise<Response>((resolve) => {
          searches.push({ url, resolve, signal: init?.signal });
        });
      }
      return Promise.resolve(json(forecastFixture));
    }),
  );
  const user = userEvent.setup();
  render(<App />);
  await screen.findByTestId('current-temp');
  const input = screen.getByRole('combobox');
  await user.type(input, 'Lis');
  const stale = await waitPending(searches, (url) => new URL(url).searchParams.get('name') === 'Lis');
  await user.clear(input);
  await user.type(input, 'Por');
  const latest = await waitPending(searches, (url) => new URL(url).searchParams.get('name') === 'Por');
  expect(stale.signal?.aborted).toBe(true);
  latest.resolve(json({ results: [porto] }));
  expect(await screen.findByRole('button', { name: /Porto/ })).toBeInTheDocument();
  stale.resolve(json({ results: [lisbon] }));
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 30));
  });
  expect(screen.queryByRole('button', { name: /Lisboa/ })).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /Porto/ })).toBeInTheDocument();
});

type Pending = {
  url: string;
  resolve: (response: Response) => void;
  signal: AbortSignal | undefined;
};

async function shownCity(name: string) {
  await waitFor(() => {
    expect(screen.getByRole('heading', { name })).toBeInTheDocument();
    expect(screen.getByTestId('current-temp')).toBeInTheDocument();
  });
}

function stubGeolocation(value: Geolocation) {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value });
}

function cityButton(container: HTMLElement, name: string) {
  const button = within(container)
    .getAllByRole('button')
    .find((item) => {
      const label = item.getAttribute('aria-label') ?? '';
      return item.textContent?.includes(name) && !label.startsWith('Adicionar') && !label.startsWith('Remover');
    });
  if (!button) throw new Error(`Cidade não encontrada: ${name}`);
  return button;
}

function latitude(url: string) {
  return new URL(url).searchParams.get('latitude');
}

async function waitPending(pending: Pending[], match: (url: string) => boolean) {
  let found: Pending | undefined;
  await waitFor(() => {
    found = pending.find((item) => match(item.url));
    expect(found).toBeTruthy();
  });
  if (!found) throw new Error('pedido não encontrado');
  return found;
}

function withTemperature(temperature: number) {
  return { ...forecastFixture, current: { ...forecastFixture.current, temperature_2m: temperature } };
}

function mockApis(geocoding?: (url: string) => Response | Promise<Response>) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('geocoding-api.open-meteo.com')) {
      return geocoding ? geocoding(url) : json({ results: [lisbon] });
    }
    if (url.includes('api.open-meteo.com')) return json(forecastFixture);
    return new Response('no', { status: 404 });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function json(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}
