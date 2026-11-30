import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { iconKind, weatherGlyph } from '../lib/weather';

@Component({
  selector: 'app-weather-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex' },
  template: `
    <svg viewBox="0 0 64 64" [class]="iconClass()" aria-hidden="true">
      @for (shape of glyph().fills; track shape) {
        <path [attr.d]="shape" fill="currentColor" />
      }
      @for (stroke of glyph().strokes; track stroke.d) {
        <path
          [attr.d]="stroke.d"
          fill="none"
          stroke="currentColor"
          [attr.stroke-width]="stroke.width"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      }
    </svg>
  `,
})
export class WeatherIcon {
  readonly code = input.required<number>();
  readonly day = input(true);
  readonly iconClass = input('h-8 w-8');
  protected readonly glyph = computed(() => weatherGlyph(iconKind(this.code()), this.day()));
}
