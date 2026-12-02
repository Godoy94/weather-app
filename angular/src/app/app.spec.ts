import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FORECAST_URL, GEOCODING_URL } from '../lib/api';
import { forecastFixture, lisbon } from '../lib/fixture';
import { STORAGE_KEY } from '../lib/storage';
import type { City } from '../lib/types';
import { App } from './app';

const porto: City = {
  id: 2735943,
  name: 'Porto',
  country: 'Portugal',
  admin1: 'Porto',
  latitude: 41.14961,
  longitude: -8.61099,
  timezone: 'Europe/Lisbon',
};

const originalGeolocation = Object.getOwnPropertyDescriptor(navigator, 'geolocation');

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection(), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    localStorage.clear();
    if (originalGeolocation) Object.defineProperty(navigator, 'geolocation', originalGeolocation);
    else Reflect.deleteProperty(navigator, 'geolocation');
  });

  async function renderForecast(status = 200): Promise<ReturnType<typeof TestBed.createComponent<App>>> {
    const fixture = TestBed.createComponent(App);
    await flushForecast(status);
    await fixture.whenStable();
    return fixture;
  }

  it('mostra a cidade padrão, a condição e as próximas horas', async () => {
    const fixture = await renderForecast();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('São Paulo');
    expect(text).toContain('25°');
    expect(text).toContain('Parcialmente nublado');
    expect(text).toContain('Próximas 24 horas');
    expect(text).toContain('Próximos 7 dias');
    expect(text).toContain('Hoje');
    expect(text).toContain('Amanhã');
    expect(text).toContain('Sensação');
    expect(text).toContain('29°');
    expect(text).toContain('71%');
    expect(text).toContain('12 km/h');
    expect(text).toContain('Nascer 05:12');
    expect(text).toContain('Pôr do sol 18:34');
    expect(fixture.nativeElement.querySelector('article')?.getAttribute('aria-label')).toBe(
      '10:00, Chuva leve, 21°, precipitação 70%',
    );
    expect(text).toContain('Toque na estrela para fixar uma cidade.');
    expect(text).toContain('Suas buscas aparecem aqui.');
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(24);
    expect(fixture.nativeElement.querySelectorAll('ol li').length).toBe(7);
  });

  it('converte a temperatura sem pedir a previsão de novo', async () => {
    const fixture = await renderForecast();
    const fahrenheit = buttonByText(fixture.nativeElement, '°F');
    fahrenheit.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[data-testid="current-temp"]')?.textContent).toContain('78°');
    expect(fahrenheit.getAttribute('aria-pressed')).toBe('true');
    expect(buttonByText(fixture.nativeElement, '°C').getAttribute('aria-pressed')).toBe('false');
    TestBed.inject(HttpTestingController).expectNone((req) => req.url === FORECAST_URL);

    buttonByText(fixture.nativeElement, '°C').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[data-testid="current-temp"]')?.textContent).toContain('25°');
  });

  it('fixa a cidade nos favoritos', async () => {
    const fixture = await renderForecast();
    const star = fixture.nativeElement.querySelector('[aria-label="Adicionar São Paulo aos favoritos"]') as HTMLButtonElement;
    star.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Favoritos');
    expect(fixture.nativeElement.querySelector('[aria-label="Remover São Paulo dos favoritos"]')).toBeTruthy();
    expect(fixture.nativeElement.textContent).not.toContain('Toque na estrela para fixar uma cidade.');
  });

  it('mostra o carregamento antes da resposta', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Carregando previsão');
    expect(fixture.nativeElement.textContent).toContain('São Paulo');
    expect(fixture.nativeElement.querySelector('[data-testid="current-temp"]')).toBeNull();
    await flushForecast();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[data-testid="current-temp"]')?.textContent).toContain('25°');
  });

  it('mostra o erro e tenta de novo', async () => {
    const fixture = await renderForecast(500);
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar a previsão');
    expect(fixture.nativeElement.querySelector('#city-search')).toBeTruthy();
    buttonByText(fixture.nativeElement, 'Tentar novamente').click();
    await flushForecast();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('25°');
    expect(fixture.nativeElement.textContent).not.toContain('Não foi possível carregar a previsão');
  });

  it('trata um corpo inválido como falha da previsão', async () => {
    const fixture = TestBed.createComponent(App);
    const request = await waitForRequest(FORECAST_URL);
    request.flush({ nope: true });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar a previsão');
  });

  it('mostra a lista vazia de horas e traço quando não há chance de chuva', async () => {
    const fixture = TestBed.createComponent(App);
    const request = await waitForRequest(FORECAST_URL);
    request.flush({
      ...forecastFixture,
      hourly: { time: [], temperature_2m: [], weather_code: [], precipitation_probability: [], is_day: [] },
      daily: { ...forecastFixture.daily, precipitation_probability_max: [null, null, null, null, null, null, null] },
    });
    await fixture.whenStable();
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('25°');
    expect(text).toContain('Próximas 24 horas');
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(0);
    expect(text.split('—').length - 1).toBe(7);
  });

  it('busca uma cidade e carrega a previsão dela', async () => {
    const fixture = await renderForecast();
    const input = fixture.nativeElement.querySelector('#city-search') as HTMLInputElement;
    input.value = 'Lis';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new FocusEvent('focus'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Buscando…');
    const search = await waitForRequest(GEOCODING_URL);
    expect(search.request.params.get('name')).toBe('Lis');
    search.flush({ results: [lisbon] });
    await fixture.whenStable();
    const option = buttonByText(fixture.nativeElement, 'Lisboa');
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    const next = await waitForRequest(FORECAST_URL);
    expect(next.request.params.get('latitude')).toBe('38.7167');
    next.flush(forecastFixture);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Lisboa');
    expect(fixture.nativeElement.textContent).toContain('Portugal');
    expect(input.value).toBe('');
  });

  it('avisa quando a busca falha ou não encontra nada, e não busca com uma letra', async () => {
    const fixture = await renderForecast();
    const input = fixture.nativeElement.querySelector('#city-search') as HTMLInputElement;
    input.value = 'L';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new FocusEvent('focus'));
    await new Promise((resolve) => setTimeout(resolve, 400));
    TestBed.inject(HttpTestingController).expectNone((req) => req.url === GEOCODING_URL);
    expect(input.getAttribute('aria-expanded')).toBe('false');

    input.value = 'Lis';
    input.dispatchEvent(new Event('input'));
    const failed = await waitForRequest(GEOCODING_URL);
    failed.flush('erro', { status: 500, statusText: 'Erro' });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível buscar cidades agora.');
    expect(fixture.nativeElement.textContent).toContain('São Paulo');

    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    const empty = await waitForRequest(GEOCODING_URL);
    empty.flush({ results: [] });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Nenhuma cidade encontrada');
  });

  it.each([
    [1, 'Permissão de localização negada'],
    [2, 'Não foi possível determinar sua posição'],
    [3, 'A localização demorou demais'],
  ])('mantém a previsão quando a localização falha com o código %s', async (code, message) => {
    const fixture = await renderForecast();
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
    buttonByText(fixture.nativeElement, 'Usar minha localização').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain(message);
    expect(fixture.nativeElement.textContent).toContain('São Paulo');
    expect(fixture.nativeElement.textContent).toContain('25°');
    expect((buttonByText(fixture.nativeElement, 'Usar minha localização') as HTMLButtonElement).disabled).toBe(false);
  });

  it('explica quando o navegador não oferece geolocalização', async () => {
    const fixture = await renderForecast();
    Reflect.deleteProperty(navigator, 'geolocation');
    buttonByText(fixture.nativeElement, 'Usar minha localização').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('não oferece geolocalização');
    expect(fixture.nativeElement.textContent).toContain('São Paulo');
  });

  it('usa a posição do navegador e apaga o aviso anterior', async () => {
    const fixture = await renderForecast();
    stubGeolocation({
      getCurrentPosition: (_success: PositionCallback, error: PositionErrorCallback) => {
        error({ code: 1, message: 'denied', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
      },
    });
    buttonByText(fixture.nativeElement, 'Usar minha localização').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Permissão de localização negada');

    let finish: PositionCallback = () => undefined;
    stubGeolocation({
      getCurrentPosition: (success: PositionCallback) => {
        finish = success;
      },
    });
    const button = buttonByText(fixture.nativeElement, 'Usar minha localização');
    button.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Localizando');
    expect(fixture.nativeElement.textContent).not.toContain('Permissão de localização negada');
    expect(button.disabled).toBe(true);

    finish({ coords: { latitude: -23.547, longitude: -46.636 } } as GeolocationPosition);
    const next = await waitForRequest(FORECAST_URL);
    expect(next.request.params.get('latitude')).toBe('-23.55');
    next.flush(forecastFixture);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Minha localização');
    expect(fixture.nativeElement.textContent).toContain('23,55° S, 46,64° O');
    expect(button.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain('Suas buscas aparecem aqui.');
  });

  it('ignora a previsão da cidade que já foi trocada', async () => {
    const fixture = TestBed.createComponent(App);
    const first = await waitForRequest(FORECAST_URL);
    stubGeolocation({
      getCurrentPosition: (success: PositionCallback) => {
        success({ coords: { latitude: 10, longitude: 20 } } as GeolocationPosition);
      },
    });
    buttonByText(fixture.nativeElement, 'Usar minha localização').click();
    const second = await waitForRequest(FORECAST_URL);
    expect(second.request.params.get('latitude')).toBe('10');
    second.flush(forecastWith(10));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Minha localização');
    expect(fixture.nativeElement.querySelector('[data-testid="current-temp"]')?.textContent).toContain('10°');
    expect(() => first.flush(forecastWith(40))).toThrow(/cancelled/);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[data-testid="current-temp"]')?.textContent).toContain('10°');
  });

  it('ignora uma sugestão de busca que chegou atrasada', async () => {
    const fixture = await renderForecast();
    const input = fixture.nativeElement.querySelector('#city-search') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    input.value = 'Lis';
    input.dispatchEvent(new Event('input'));
    const stale = await waitForRequest(GEOCODING_URL);
    expect(stale.request.params.get('name')).toBe('Lis');
    input.value = 'Por';
    input.dispatchEvent(new Event('input'));
    const latest = await waitForRequest(GEOCODING_URL);
    expect(latest.request.params.get('name')).toBe('Por');
    latest.flush({ results: [porto] });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Porto');
    expect(() => stale.flush({ results: [lisbon] })).toThrow(/cancelled/);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Porto');
    expect(fixture.nativeElement.textContent).not.toContain('Lisboa');
  });

  it('abre um favorito, volta numa recente e desfaz o favorito', async () => {
    const fixture = await renderForecast();
    (fixture.nativeElement.querySelector('[aria-label="Adicionar São Paulo aos favoritos"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    const input = fixture.nativeElement.querySelector('#city-search') as HTMLInputElement;
    input.value = 'Lis';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new FocusEvent('focus'));
    (await waitForRequest(GEOCODING_URL)).flush({ results: [lisbon] });
    await fixture.whenStable();
    buttonByText(fixture.nativeElement, 'Lisboa').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    (await waitForRequest(FORECAST_URL)).flush(forecastFixture);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Lisboa');

    buttonByText(fixture.nativeElement, 'São Paulo').click();
    (await waitForRequest(FORECAST_URL)).flush(forecastFixture);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('São Paulo');

    buttonByText(fixture.nativeElement, 'Lisboa').click();
    (await waitForRequest(FORECAST_URL)).flush(forecastFixture);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain('Lisboa');

    (fixture.nativeElement.querySelector('[aria-label="Remover São Paulo dos favoritos"]') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Toque na estrela para fixar uma cidade.');
    expect(fixture.nativeElement.textContent).toContain('São Paulo');
    expect(fixture.nativeElement.querySelector('[aria-label="Adicionar São Paulo aos favoritos"]')).toBeTruthy();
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
    const fixture = TestBed.createComponent(App);
    const request = await waitForRequest(FORECAST_URL);
    expect(request.request.params.get('latitude')).toBe('38.7167');
    request.flush(forecastFixture);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Lisboa');
    expect(fixture.nativeElement.textContent).toContain('78°');
    expect(buttonByText(fixture.nativeElement, '°F').getAttribute('aria-pressed')).toBe('true');
    expect(fixture.nativeElement.querySelector('[aria-label="Remover Lisboa dos favoritos"]')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Suas buscas aparecem aqui.');
  });

  it('ignora o armazenamento corrompido e começa em São Paulo', async () => {
    localStorage.setItem(STORAGE_KEY, '{');
    const fixture = await renderForecast();
    expect(fixture.nativeElement.textContent).toContain('São Paulo');
    expect(fixture.nativeElement.textContent).toContain('25°');
    expect(buttonByText(fixture.nativeElement, '°C').getAttribute('aria-pressed')).toBe('true');
  });
});

function forecastWith(temperature: number) {
  return { ...forecastFixture, current: { ...forecastFixture.current, temperature_2m: temperature } };
}

function stubGeolocation(value: Pick<Geolocation, 'getCurrentPosition'>): void {
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value });
}

async function flushForecast(status = 200): Promise<void> {
  const request = await waitForRequest(FORECAST_URL);
  if (status === 200) request.flush(forecastFixture);
  else request.flush('erro', { status, statusText: 'Erro' });
}

async function waitForRequest(url: string): Promise<TestRequest> {
  const http = TestBed.inject(HttpTestingController);
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const [request] = http.match((req) => req.url === url);
    if (request) return request;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`Pedido não encontrado: ${url}`);
}

function buttonByText(root: HTMLElement, text: string): HTMLButtonElement {
  const button = [...root.querySelectorAll('button')].find((item) => item.textContent?.includes(text));
  if (!(button instanceof HTMLButtonElement)) throw new Error(`Botão não encontrado: ${text}`);
  return button;
}
