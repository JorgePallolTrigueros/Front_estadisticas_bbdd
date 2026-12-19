import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject, OnInit, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Borrador, Campo, Catalogo, Categoria, categorias, normalizar, Obra } from '../catalogo';
import { PortadaComponent } from '../portada.component';

@Component({
  selector: 'app-lista-peli',
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, PortadaComponent, RouterLink],
  templateUrl: './listapelis.component.html',
  styleUrl: './listapelis.component.css'
})
export class ListapelisComponent implements OnInit {
  @ViewChild('ficha', { static: true }) ficha!: ElementRef<HTMLDialogElement>;
  private readonly ruta = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  readonly catalogo = inject(Catalogo);
  readonly categoria: Categoria = this.ruta.snapshot.data['categoria'] ?? categorias[0];
  readonly registrosPorPagina = 9;
  readonly etiquetas: Record<Campo, string> = {
    nombre: 'Título', autor: 'Autoría', imagen: 'Portada (URL https:// o assets/…)', anio: 'Año',
    descripcion: 'Descripción', paises: 'Países', plataformas: 'Plataformas', generos: 'Géneros',
    duraciones: 'Duración (min)', puntos: 'Nota sobre 10'
  };
  private obras: Obra[] = [];
  private filtradas: Obra[] = [];
  campos: Campo[] = [];
  registrosPaginados: Obra[] = [];
  paginaActual = 1;
  paginasTotales = 0;
  paginas: number[] = [];
  total = 0;
  busquedaNombre = '';
  busquedaAutor = '';
  orden = '';
  estado: 'cargando' | 'error' | 'listo' = 'cargando';
  seleccion: Obra | null = null;
  borrador: Borrador = { nombre: '' };
  editando = false;
  enviando = false;
  error = '';
  aviso = '';

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.estado = 'cargando';
    this.catalogo.listar(this.categoria).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ obras, campos }) => {
        this.obras = obras;
        this.campos = campos;
        this.estado = 'listo';
        this.filtrarBusqueda();
        const id = Number(this.ruta.snapshot.queryParamMap.get('id'));
        if (id) this.verDetalles(id);
      },
      error: () => this.estado = 'error'
    });
  }

  filtrarBusqueda(): void {
    this.aviso = '';
    this.actualizar(1);
  }

  limpiar(): void {
    this.busquedaNombre = this.busquedaAutor = '';
    this.filtrarBusqueda();
  }

  private actualizar(pagina: number): void {
    const nombre = normalizar(this.busquedaNombre);
    const autor = normalizar(this.busquedaAutor);
    this.filtradas = this.obras.filter(obra =>
      normalizar(obra.nombre).includes(nombre) && normalizar(obra.autor).includes(autor)
    );
    switch (this.orden) {
      case 'titulo': this.filtradas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); break;
      case 'anio': this.filtradas.sort((a, b) => (b.anio ?? 0) - (a.anio ?? 0)); break;
      case 'nota': this.filtradas.sort((a, b) => (b.puntos ?? -1) - (a.puntos ?? -1)); break;
    }
    this.total = this.filtradas.length;
    this.paginasTotales = Math.ceil(this.total / this.registrosPorPagina);
    this.cambiarPagina(pagina);
  }

  cambiarPagina(nuevaPagina: number): void {
    this.paginaActual = Math.max(1, Math.min(nuevaPagina, this.paginasTotales));
    const inicio = (this.paginaActual - 1) * this.registrosPorPagina;
    this.registrosPaginados = this.filtradas.slice(inicio, inicio + this.registrosPorPagina);
    const primera = Math.max(1, Math.min(this.paginaActual - 2, this.paginasTotales - 4));
    this.paginas = Array.from({ length: Math.min(this.paginasTotales, 5) }, (_, i) => primera + i);
  }

  verDetalles(id: number): void {
    this.seleccion = this.obras.find(obra => obra.id === id) ?? null;
    this.error = '';
    this.editando = false;
    if (this.seleccion) this.ficha.nativeElement.showModal();
  }

  crear(): void {
    if (!this.catalogo.editor()) return;
    this.seleccion = null;
    this.editar();
    this.ficha.nativeElement.showModal();
  }

  editar(): void {
    this.error = '';
    this.editando = true;
    const seleccion = this.seleccion;
    this.borrador = seleccion
      ? Object.fromEntries(this.campos.map(c => [c, seleccion[c] ?? null])) as Borrador
      : { nombre: '' };
  }

  guardar(): void {
    if (!this.editando || this.enviando || !this.catalogo.editor()) return;
    const nombre = this.borrador.nombre.trim();
    if (!nombre) {
      this.error = 'Escribe un título.';
      return;
    }
    const imagen = this.borrador.imagen?.trim();
    if (imagen && !/^(?:https:\/\/[^/\s]+|\/?assets\/[^\s]+)/i.test(imagen)) {
      this.error = 'Usa una dirección https:// o una ruta de assets/.';
      return;
    }
    this.error = '';
    this.enviando = true;
    const id = this.seleccion?.id;
    const datos = { ...this.borrador, nombre };
    if (imagen !== undefined) datos.imagen = imagen;
    this.catalogo.guardar(this.categoria, datos, id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: obra => {
        if (id) {
          this.obras = this.obras.map(anterior => anterior.id === id ? obra : anterior);
          this.actualizar(this.paginaActual);
        } else {
          this.obras = [obra, ...this.obras];
          this.orden = '';
          this.limpiar();
        }
        this.terminar('Se ha guardado «' + obra.nombre + '».');
      },
      error: err => this.fallo(err.status)
    });
  }

  borrar(): void {
    const obra = this.seleccion;
    if (!obra || this.enviando || !this.catalogo.editor()) return;
    if (!window.confirm('¿Eliminar «' + obra.nombre + '» de ' + this.categoria.nombre + '?')) return;
    this.enviando = true;
    this.catalogo.borrar(this.categoria, obra.id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.obras = this.obras.filter(item => item.id !== obra.id);
        this.actualizar(this.paginaActual);
        this.terminar('Se ha eliminado «' + obra.nombre + '».');
      },
      error: err => this.fallo(err.status)
    });
  }

  private terminar(aviso: string): void {
    this.aviso = aviso;
    this.enviando = this.editando = false;
    this.ficha.nativeElement.close();
  }

  private fallo(estado: number): void {
    this.enviando = false;
    this.error = estado === 401 ? 'Vuelve a activar el acceso de edición.' :
      estado === 400 ? 'Revisa los valores del formulario.' : 'No se pudo completar la operación. Vuelve a intentarlo.';
  }
}
