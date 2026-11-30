import { ChangeDetectionStrategy, Component, effect, input, output, signal } from '@angular/core';
import { cityMeta } from '../lib/storage';
import type { City, SearchPhase } from '../lib/types';

@Component({
  selector: 'app-search-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  templateUrl: './search-field.html',
})
export class SearchField {
  readonly query = input.required<string>();
  readonly phase = input<SearchPhase>('idle');
  readonly suggestions = input<City[]>([]);
  readonly queryChange = output<string>();
  readonly citySelected = output<City>();

  protected readonly open = signal(false);
  protected readonly active = signal(0);
  protected readonly cityMeta = cityMeta;

  constructor() {
    effect(() => {
      this.suggestions();
      this.active.set(0);
    });
  }

  protected onInput(event: Event): void {
    const value = event.target instanceof HTMLInputElement ? event.target.value : '';
    this.queryChange.emit(value);
    this.open.set(true);
  }

  protected onFocus(): void {
    this.open.set(true);
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    const host = event.currentTarget;
    if (next instanceof Node && host instanceof Node && host.contains(next)) return;
    this.open.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const items = this.suggestions();
    if (event.key === 'ArrowDown' && items.length > 0) {
      event.preventDefault();
      this.open.set(true);
      this.active.update((index) => (index + 1) % items.length);
      return;
    }
    if (event.key === 'ArrowUp' && items.length > 0) {
      event.preventDefault();
      this.open.set(true);
      this.active.update((index) => (index - 1 + items.length) % items.length);
      return;
    }
    if (event.key === 'Escape') {
      this.open.set(false);
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const city = items[this.active()] ?? items[0];
      if (city && this.phase() === 'ready') this.choose(city);
    }
  }

  protected choose(city: City): void {
    this.citySelected.emit(city);
    this.open.set(false);
  }

  protected showPanel(): boolean {
    return this.open() && this.query().trim().length >= 2;
  }

  protected optionId(city: City): string {
    return `city-option-${city.id}`;
  }

  protected activeDescendant(): string | null {
    if (!this.showPanel()) return null;
    const city = this.suggestions()[this.active()];
    return city ? this.optionId(city) : null;
  }
}
