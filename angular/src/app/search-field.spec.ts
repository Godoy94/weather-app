import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { lisbon } from '../lib/fixture';
import type { City, SearchPhase } from '../lib/types';
import { SearchField } from './search-field';

@Component({
  imports: [SearchField],
  template: `
    <app-search-field
      [query]="query"
      [phase]="phase"
      [suggestions]="suggestions"
      (queryChange)="query = $event"
      (citySelected)="selected = $event"
    />
  `,
})
class Host {
  query = 'Lis';
  phase: SearchPhase = 'ready';
  suggestions: City[] = [lisbon];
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
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Lisboa');
    expect(fixture.nativeElement.textContent).toContain('Portugal');
    const option = fixture.nativeElement.querySelector('[role="option"] button') as HTMLButtonElement;
    option.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.selected?.id).toBe(lisbon.id);
  });

  it('avisa quando não há resultados', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.suggestions = [];
    fixture.componentInstance.query = 'zzz';
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Nenhuma cidade encontrada');
  });
});
