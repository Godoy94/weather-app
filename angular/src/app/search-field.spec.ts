import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { lisbon } from '../lib/fixture';
import type { City, SearchPhase } from '../lib/types';
import { SearchField } from './search-field';

const porto: City = {
  id: 2735943,
  name: 'Porto',
  country: 'Portugal',
  admin1: 'Porto',
  latitude: 41.14961,
  longitude: -8.61099,
  timezone: 'Europe/Lisbon',
};

@Component({
  imports: [SearchField],
  template: `
    <app-search-field
      [query]="query()"
      [phase]="phase()"
      [suggestions]="suggestions()"
      (queryChange)="query.set($event)"
      (citySelected)="selected = $event"
    />
  `,
})
class Host {
  query = signal('Lis');
  phase = signal<SearchPhase>('ready');
  suggestions = signal<City[]>([lisbon, porto]);
  selected: City | null = null;
}

describe('SearchField', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Host],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('mostra a sugestão e emite a cidade escolhida', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.suggestions.set([lisbon]);
    const input = await open(fixture);
    expect(fixture.nativeElement.textContent).toContain('Lisboa');
    expect(fixture.nativeElement.textContent).toContain('Portugal');
    const option = fixture.nativeElement.querySelector('[role="option"] button') as HTMLButtonElement;
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.selected?.id).toBe(lisbon.id);
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('avisa quando não há resultados', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.suggestions.set([]);
    fixture.componentInstance.query.set('zzz');
    await open(fixture);
    expect(fixture.nativeElement.textContent).toContain('Nenhuma cidade encontrada');
    expect(fixture.nativeElement.querySelector('[role="listbox"]')).toBeNull();
  });

  it('navega com o teclado e confirma a cidade destacada', async () => {
    const fixture = TestBed.createComponent(Host);
    const input = await open(fixture);
    expect(input.getAttribute('aria-activedescendant')).toBe(`city-option-${lisbon.id}`);
    press(input, 'ArrowDown');
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toBe(`city-option-${porto.id}`);
    const selected = fixture.nativeElement.querySelector('[aria-selected="true"]');
    expect(selected?.textContent).toContain('Porto');
    press(input, 'ArrowDown');
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toBe(`city-option-${lisbon.id}`);
    press(input, 'ArrowUp');
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toBe(`city-option-${porto.id}`);
    press(input, 'Enter');
    await fixture.whenStable();
    expect(fixture.componentInstance.selected?.id).toBe(porto.id);
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('fecha com Escape e ao perder o foco', async () => {
    const fixture = TestBed.createComponent(Host);
    const input = await open(fixture);
    expect(fixture.nativeElement.querySelector('[role="listbox"]')).toBeTruthy();
    press(input, 'Escape');
    await fixture.whenStable();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.querySelector('[role="listbox"]')).toBeNull();
    expect(fixture.componentInstance.selected).toBeNull();

    input.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    fixture.nativeElement.querySelector('form').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await fixture.whenStable();
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('mostra busca e erro, e esconde o painel com menos de duas letras', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.phase.set('loading');
    const input = await open(fixture);
    expect(fixture.nativeElement.textContent).toContain('Buscando…');
    expect(fixture.nativeElement.querySelector('[role="option"]')).toBeNull();
    press(input, 'Enter');
    await fixture.whenStable();
    expect(fixture.componentInstance.selected).toBeNull();

    fixture.componentInstance.phase.set('error');
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Não foi possível buscar cidades agora.');

    fixture.componentInstance.query.set('L');
    fixture.componentInstance.phase.set('ready');
    await fixture.whenStable();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.textContent).not.toContain('Lisboa');
  });

  it('repassa o texto digitado e volta o destaque ao início', async () => {
    const fixture = TestBed.createComponent(Host);
    const input = await open(fixture);
    press(input, 'ArrowDown');
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toBe(`city-option-${porto.id}`);
    fixture.componentInstance.suggestions.set([lisbon]);
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toBe(`city-option-${lisbon.id}`);

    input.value = 'Curitiba';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.query()).toBe('Curitiba');
  });
});

async function open(fixture: ReturnType<typeof TestBed.createComponent<Host>>): Promise<HTMLInputElement> {
  await fixture.whenStable();
  const input = fixture.nativeElement.querySelector('#city-search') as HTMLInputElement;
  input.dispatchEvent(new FocusEvent('focus'));
  await fixture.whenStable();
  return input;
}

function press(input: HTMLInputElement, key: string): void {
  input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}
