import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, type TestRequest } from '@angular/common/http/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FORECAST_URL, GEOCODING_URL } from '../lib/api';
import { forecastFixture, lisbon } from '../lib/fixture';
import { App } from './app';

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
    expect(fixture.nativeElement.querySelectorAll('article').length).toBe(24);
  });

  it('converte a temperatura para Fahrenheit', async () => {
    const fixture = await renderForecast();
    const button = buttonByText(fixture.nativeElement, '°F');
    button.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[data-testid="current-temp"]')?.textContent).toContain('78°');
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('fixa a cidade nos favoritos', async () => {
    const fixture = await renderForecast();
    const star = fixture.nativeElement.querySelector('[aria-label="Adicionar São Paulo aos favoritos"]') as HTMLButtonElement;
    star.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Favoritos');
    expect(fixture.nativeElement.querySelector('[aria-label="Remover São Paulo dos favoritos"]')).toBeTruthy();
  });

  it('mostra o erro e tenta de novo', async () => {
    const fixture = await renderForecast(500);
    expect(fixture.nativeElement.textContent).toContain('Não foi possível carregar a previsão');
    buttonByText(fixture.nativeElement, 'Tentar novamente').click();
    await flushForecast();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('25°');
  });

  it('busca uma cidade e carrega a previsão dela', async () => {
    const fixture = await renderForecast();
    const input = fixture.nativeElement.querySelector('#city-search') as HTMLInputElement;
    input.value = 'Lis';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new FocusEvent('focus'));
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
  });

  it('mantém a previsão quando a localização é negada', async () => {
    const fixture = await renderForecast();
    const original = navigator.geolocation;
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

    buttonByText(fixture.nativeElement, 'Usar minha localização').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Permissão de localização negada');
    expect(fixture.nativeElement.textContent).toContain('São Paulo');

    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: original });
  });
});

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
