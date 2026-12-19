import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Catalogo, Categoria, categorias, media, normalizar, Obra } from '../catalogo';

type Dimension = 'generos' | 'paises' | 'autor' | 'plataformas';

function grupos(obras: Obra[], campo: Dimension) {
  const tabla = new Map<string, { nombre: string; total: number }>();
  for (const obra of obras) {
    const etiquetas = campo === 'autor' ? [obra.autor ?? ''] : (obra[campo] ?? '').split(/[,;]+/);
    const vistas = new Set<string>();
    for (const etiqueta of etiquetas) {
      const clave = normalizar(etiqueta);
      if (!clave || vistas.has(clave)) continue;
      vistas.add(clave);
      const fila = tabla.get(clave) ?? { nombre: etiqueta.trim(), total: 0 };
      fila.total++;
      tabla.set(clave, fila);
    }
  }
  return [...tabla.values()].sort((a, b) => b.total - a.total || a.nombre.localeCompare(b.nombre, 'es'));
}

function porAnio(obras: Obra[]) {
  const tabla = new Map<number, number>();
  for (const { anio } of obras) {
    if (anio) tabla.set(anio, (tabla.get(anio) ?? 0) + 1);
  }
  const maximo = Math.max(...tabla.values(), 1);
  return [...tabla].sort(([a], [b]) => a - b).map(([anio, total]) => ({
    anio, total, altura: 100 * total / maximo
  }));
}

const comunes = new Set('para como pero porque donde sobre este esta estos estas unos unas desde todo toda todos todas tiene entre otra otro cuando hasta mientras tambien tiene quien tras bajo cada solo nunca'.split(' '));

function palabras(obras: Obra[]) {
  const usos = new Map<string, number>();
  for (const obra of obras) {
    for (const palabra of obra.descripcion?.toLocaleLowerCase('es').match(/\p{L}{4,}/gu) ?? []) {
      if (!comunes.has(normalizar(palabra))) usos.set(palabra, (usos.get(palabra) ?? 0) + 1);
    }
  }
  return [...usos].sort((a, b) => b[1] - a[1]).slice(0, 15);
}

function resumen(obras: Obra[]) {
  const nota = media(obras.map(o => o.puntos));
  const duracion = media(obras.map(o => o.duraciones));
  const dimensiones: { clave: Dimension; titulo: string }[] = [
    { clave: 'generos', titulo: 'Géneros' }, { clave: 'paises', titulo: 'Países' },
    { clave: 'autor', titulo: 'Autoría' }, { clave: 'plataformas', titulo: 'Plataformas' }
  ];
  return {
    total: obras.length,
    nota: nota?.toLocaleString('es-ES', { maximumFractionDigits: 1 }) ?? '—',
    duracion: duracion != null ? Math.round(duracion) + ' min' : '—',
    anios: porAnio(obras),
    grupos: dimensiones.map(d => ({ ...d, filas: grupos(obras, d.clave).slice(0, 6) }))
      .filter(grupo => grupo.filas.length),
    palabras: palabras(obras),
    mejores: obras.filter(o => o.puntos != null).sort((a, b) => b.puntos! - a.puntos!).slice(0, 5)
  };
}

@Component({
  selector: 'app-estadistica-pelis',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  templateUrl: './estadistica-pelis.component.html',
  styleUrl: './estadistica-pelis.component.css'
})
export class EstadisticaPelisComponent implements OnInit {
  private readonly catalogo = inject(Catalogo);
  private readonly destroyRef = inject(DestroyRef);
  readonly categoria: Categoria = inject(ActivatedRoute).snapshot.data['categoria'] ?? categorias[0];
  private obras: Obra[] = [];
  estado: 'cargando' | 'error' | 'listo' = 'cargando';
  datos = resumen([]);
  filtro = '';

  ngOnInit(): void { this.cargar(); }

  cargar(): void {
    this.estado = 'cargando';
    this.catalogo.listar(this.categoria).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ obras }) => {
        this.obras = obras;
        this.filtrar();
        this.estado = 'listo';
      },
      error: () => this.estado = 'error'
    });
  }

  filtrar(campo?: Dimension, nombre = ''): void {
    this.filtro = nombre;
    const seleccion = campo ? this.obras.filter(obra => {
      const valores = campo === 'autor' ? [obra.autor] : obra[campo]?.split(/[,;]+/);
      return valores?.some(valor => normalizar(valor) === normalizar(nombre));
    }) : this.obras;
    this.datos = resumen(seleccion);
  }
}
