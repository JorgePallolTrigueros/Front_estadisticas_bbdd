import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { Obra } from './catalogo';

@Component({
  selector: 'app-portada',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (imagen && fallida !== imagen) {
      <img [src]="imagen" (error)="fallida = imagen" alt="" loading="lazy" referrerpolicy="no-referrer">
    } @else {
      <svg viewBox="0 0 240 350" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="240" height="350" [attr.fill]="color" />
        <path d="M0 0h240v350H0z" fill="#141820" opacity=".48"/>
        <g [attr.transform]="'rotate(' + ((obra.id * 31) % 180) + ' 120 175)'">
          <circle cx="120" cy="175" r="95" [attr.fill]="color"/>
          <path d="M120 80a95 95 0 0 1 0 190z" fill="#15242c"/>
          <path d="M-120 175h480v255h-480z" fill="#091920" opacity=".66"/>
          <circle cx="120" cy="175" r="45" fill="#fff2d6" />
          @for (radio of [56, 68, 80, 107, 120, 133]; track radio) {
            <circle cx="120" cy="175" [attr.r]="radio" fill="none" stroke="#fff4dd" opacity=".58"/>
          }
        </g>
      </svg>
    }
  `,
  styles: `
    :host { display: block; overflow: hidden; aspect-ratio: 24/35; background: var(--panel); }
    img, svg { display: block; width: 100%; height: 100%; object-fit: cover; }
  `
})
export class PortadaComponent {
  @Input({ required: true }) obra!: Obra;
  @Input() color = '#ffb479';
  fallida = '';
  get imagen(): string {
    const url = this.obra.imagen?.trim() ?? '';
    return /^(https:\/\/|\/?assets\/)/i.test(url) ? url.replace(/^\/assets\//, 'assets/') : '';
  }
}
