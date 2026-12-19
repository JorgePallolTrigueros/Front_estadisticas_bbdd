import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import { Catalogo, Categoria, categorias, media, Obra } from '../catalogo';
import { PortadaComponent } from '../portada.component';

interface Coleccion {
  categoria: Categoria;
  obras: Obra[] | null;
}

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, PortadaComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  readonly catalogo = inject(Catalogo);
  private readonly destroyRef = inject(DestroyRef);
  colecciones: Coleccion[] = [];
  destacadas: { categoria: Categoria; obra: Obra }[] = [];
  favoritas: { categoria: Categoria; obra: Obra }[] = [];
  cargando = true;
  total = 0;
  fallos = 0;
  nota = '—';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.cargando = true;
    const consultas = categorias.map(categoria => this.catalogo.listar(categoria).pipe(
      map(({ obras }) => ({ categoria, obras })),
      catchError(() => of({ categoria, obras: null }))
    ));
    forkJoin(consultas).pipe(takeUntilDestroyed(this.destroyRef)).subscribe(datos => {
      this.cargando = false;
      this.colecciones = datos;
      this.fallos = datos.filter(c => !c.obras).length;
      const todas = datos.flatMap(({ categoria, obras }) => (obras ?? []).map(obra => ({ categoria, obra })));
      this.total = todas.length;
      this.nota = media(todas.map(item => item.obra.puntos))?.toLocaleString('es-ES', { maximumFractionDigits: 1 }) ?? '—';
      this.destacadas = todas.slice(0, 3);
      this.favoritas = todas.filter(item => item.obra.puntos != null)
        .sort((a, b) => b.obra.puntos! - a.obra.puntos!).slice(0, 5);
    });
  }
}
