import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FoeKind } from '../core/models';

@Component({
  selector: 'aw-foe-art',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.--fc]': 'color()' },
  template: `
    @if (art(); as src) {
      <div class="art" [style.width.px]="size()" [style.height.px]="size()" [style.--art]="'url(' + src + ')'"></div>
    } @else {
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 100 100">
      @if (boss()) {
        <path class="aura" d="M50 2 L58 16 L72 6 L73 22 L90 18 L84 34 L98 42 L86 52 L96 68 L80 70 L80 88 L64 82 L50 98 L36 82 L20 88 L20 70 L4 68 L14 52 L2 42 L16 34 L10 18 L27 22 L28 6 L42 16Z" />
      }
      <g [attr.transform]="boss() ? 'translate(13 14) scale(.74)' : null">
        @switch (kind()) {
          @case ('beast') {
            <path class="body" d="M14 8 L36 30 L50 26 L64 30 L86 8 L84 44 L92 58 L74 68 L62 90 L50 96 L38 90 L26 68 L8 58 L16 44Z" />
            <path class="shade" d="M50 26 L64 30 L86 8 L84 44 L92 58 L74 68 L62 90 L50 96Z" />
            <path class="eye" d="M24 46 L43 54 L38 60 L27 56Z M76 46 L57 54 L62 60 L73 56Z" />
            <path class="fang" d="M40 78 L44 90 L48 79Z M60 78 L56 90 L52 79Z" />
          }
          @case ('spider') {
            <path class="limb" d="M34 48 L16 28 L4 44 M32 56 L10 54 L2 74 M36 66 L18 76 L14 94 M66 48 L84 28 L96 44 M68 56 L90 54 L98 74 M64 66 L82 76 L86 94" />
            <path class="body" d="M50 16 L70 34 L74 58 L62 82 L50 90 L38 82 L26 58 L30 34Z" />
            <path class="shade" d="M50 16 L70 34 L74 58 L62 82 L50 90Z" />
            <path class="eye" d="M36 44 L46 50 L42 56 L35 52Z M64 44 L54 50 L58 56 L65 52Z M42 33 L47 37 L43 40Z M58 33 L53 37 L57 40Z" />
            <path class="fang" d="M42 70 L46 86 L49 72Z M58 70 L54 86 L51 72Z" />
          }
          @case ('golem') {
            <path class="body" d="M26 14 L56 8 L78 18 L90 44 L84 76 L64 94 L32 92 L14 72 L10 40Z" />
            <path class="shade" d="M56 8 L78 18 L90 44 L84 76 L64 94 L54 60 L60 34Z" />
            <path class="crack" d="M56 8 L60 34 L50 44 L54 60 L46 74 M10 40 L26 46 M84 76 L70 70" />
            <path class="eye" d="M24 44 H42 V53 H28Z M76 44 H58 V53 H72Z" />
            <path class="eye" d="M36 74 H64 L60 79 H40Z" />
          }
          @case ('specter') {
            <path class="body" d="M50 4 L74 20 L84 50 L80 78 L90 96 L70 88 L60 97 L50 88 L40 97 L30 88 L10 96 L20 78 L16 50 L26 20Z" />
            <path class="void" d="M50 20 L68 34 L70 58 L50 78 L30 58 L32 34Z" />
            <path class="eye" d="M36 44 L47 51 L44 57 L36 53Z M64 44 L53 51 L56 57 L64 53Z" />
          }
          @case ('knight') {
            <path class="body" d="M50 4 L56 18 L78 26 L82 56 L70 84 L50 96 L30 84 L18 56 L22 26 L44 18Z" />
            <path class="shade" d="M50 4 L56 18 L78 26 L82 56 L70 84 L50 96Z" />
            <path class="void" d="M26 42 L50 50 L74 42 L72 56 L54 60 V84 H46 V60 L28 56Z" />
            <path class="eye" d="M31 47 L45 52 L43 55 L32 53Z M69 47 L55 52 L57 55 L68 53Z" />
          }
          @case ('demon') {
            <path class="limb horn" d="M28 34 L10 24 L8 4 M72 34 L90 24 L92 4" />
            <path class="body" d="M28 26 L50 18 L72 26 L82 50 L70 76 L50 97 L30 76 L18 50Z" />
            <path class="shade" d="M50 18 L72 26 L82 50 L70 76 L50 97Z" />
            <path class="eye" d="M26 44 L46 54 L40 61 L28 55Z M74 44 L54 54 L60 61 L72 55Z M50 28 L54 37 L50 46 L46 37Z" />
            <path class="fang" d="M34 72 L39 83 L43 75 L47 86 L50 76 L53 86 L57 75 L61 83 L66 72 L50 77Z" />
          }
        }
      </g>
    </svg>
    }
  `,
  styles: `
    :host { display: inline-flex; filter: drop-shadow(0 0 10px color-mix(in srgb, var(--fc) 55%, transparent)); }
    .art { background: linear-gradient(#fff, var(--fc) 85%); -webkit-mask: var(--art) center / contain no-repeat; mask: var(--art) center / contain no-repeat; }
    svg { display: block; overflow: visible; }
    .body { fill: color-mix(in srgb, var(--fc) 26%, #0a0f1c); stroke: var(--fc); stroke-width: 2.4; stroke-linejoin: round; }
    .shade { fill: rgba(3, 5, 12, .45); }
    .void { fill: #04060c; }
    .limb { fill: none; stroke: var(--fc); stroke-width: 5; stroke-linejoin: miter; }
    .horn { stroke-width: 9; }
    .crack { fill: none; stroke: var(--fc); stroke-width: 2; opacity: .8; }
    .eye { fill: #eafaff; filter: drop-shadow(0 0 3px var(--fc)); }
    .fang { fill: #cfd9ea; }
    .aura { fill: color-mix(in srgb, var(--fc) 20%, transparent); stroke: color-mix(in srgb, var(--fc) 60%, transparent); stroke-width: 1.4; }
  `,
})
export class FoeArtComponent {
  readonly kind = input.required<FoeKind>();
  /** Gravura pronta; sem ela, usa o desenho do tipo. */
  readonly art = input<string | null>(null);
  readonly color = input('#5CC8FF');
  readonly boss = input(false);
  readonly size = input(120);
}
