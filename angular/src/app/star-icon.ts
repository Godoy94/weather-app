import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-star-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex text-[var(--accent)]' },
  template: `
    <svg viewBox="0 0 24 24" class="h-5 w-5" aria-hidden="true">
      <path
        d="M12 3.4 14.7 9l6.1.6-4.6 4 1.4 6-5.6-3.3L6.4 19.6 7.8 13.6 3.2 9.6 9.3 9z"
        [attr.fill]="filled() ? 'currentColor' : 'none'"
        stroke="currentColor"
        stroke-width="1.6"
        stroke-linejoin="round"
      />
    </svg>
  `,
})
export class StarIcon {
  readonly filled = input(false);
}
