import { ChangeDetectionStrategy, Component, ElementRef, inject, ViewChild } from '@angular/core';
import { ActivatedRoute, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Catalogo, categorias } from './catalogo';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent {
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);
  readonly catalogo = inject(Catalogo);
  readonly categorias = categorias;
  categoria = categorias[0];
  vista = '';
  error = '';
  comprobando = false;

  constructor() {
    this.router.events.pipe(
      filter(evento => evento instanceof NavigationEnd), takeUntilDestroyed()
    ).subscribe(() => {
      const actual = this.ruta.firstChild?.snapshot;
      this.categoria = actual?.data['categoria'] ?? categorias[0];
      this.vista = actual?.data['categoria']
        ? (actual.routeConfig?.path?.startsWith('lista') ? 'lista' : 'estadistica') : '';
    });
    this.comprobar();
  }

  @ViewChild('acceso') acceso?: ElementRef<HTMLDialogElement>;

  abrirAcceso(): void {
    this.error = '';
    this.acceso?.nativeElement.showModal();
  }

  cambiar(ruta: string): void {
    this.router.navigate(['/' + this.vista + ruta]);
  }

  comprobar(dialogo?: HTMLDialogElement, campo?: HTMLInputElement): void {
    if (this.comprobando) return;
    this.comprobando = true;
    this.error = '';
    this.catalogo.comprobar(campo?.value).subscribe({
      next: acceso => {
        this.comprobando = false;
        if (!dialogo) return;
        if (acceso.editor) dialogo.close();
        else this.error = 'Clave no válida. Vuelve a intentarlo.';
      },
      error: () => {
        this.comprobando = false;
        this.error = 'No se pudo comprobar el acceso a la colección.';
      }
    });
    if (campo) campo.value = '';
  }
}
