import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, isDevMode, signal } from '@angular/core';
import { map, Observable, of, tap, throwError } from 'rxjs';

export const API = isDevMode() ? 'http://localhost:8081/v1' : '/v1';

export interface Categoria {
  recurso: string;
  nombre: string;
  ruta: string;
  color: string;
}

// Los sufijos conservan las URL originales, incluidas las mayúsculas de AnimeVose.
export const categorias: Categoria[] = [
  { recurso: 'pelis', nombre: 'Películas', ruta: 'pelis', color: '#ffac72' },
  { recurso: 'series', nombre: 'Series', ruta: 'series', color: '#e3badd' },
  { recurso: 'animes', nombre: 'Anime', ruta: 'animes', color: '#a1d6cd' },
  { recurso: 'anime_vose', nombre: 'Anime VOSE', ruta: 'AnimeVose', color: '#9ab8e9' },
  { recurso: 'libros', nombre: 'Libros', ruta: 'libros', color: '#ffd578' },
  { recurso: 'comics', nombre: 'Cómics', ruta: 'comics', color: '#f48f86' },
  { recurso: 'mangas', nombre: 'Manga', ruta: 'manga', color: '#b5c3f5' },
  { recurso: 'manga_vose', nombre: 'Manga VOSE', ruta: 'mangavose', color: '#d3bbff' },
  { recurso: 'juegos', nombre: 'Videojuegos', ruta: 'juegos', color: '#c9dd92' },
  { recurso: 'emuladores', nombre: 'Juegos emulados', ruta: 'juegosemulador', color: '#90cbe9' }
];

export interface Obra {
  id: number;
  nombre: string;
  autor?: string | null;
  imagen?: string | null;
  descripcion?: string | null;
  generos?: string | null;
  plataformas?: string | null;
  paises?: string | null;
  anio?: number | null;
  duraciones?: number | null;
  puntos?: number | null;
}

export type Borrador = Omit<Obra, 'id'>;
export type Campo = keyof Borrador;
export const campos: Campo[] = ['nombre', 'autor', 'anio', 'generos', 'paises', 'plataformas', 'duraciones', 'puntos', 'imagen', 'descripcion'];
type Respuesta = Record<string, Obra[] | string[]>;
type Instantanea = Record<string, Respuesta>;
interface Acceso { editor: boolean; demo: boolean }

export function normalizar(texto: string | null | undefined): string {
  return (texto ?? '').trim().toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function media(valores: (number | null | undefined)[]): number | null {
  const validos = valores.filter((v): v is number => v != null && Number.isFinite(v));
  return validos.length ? validos.reduce((suma, n) => suma + n, 0) / validos.length : null;
}

@Injectable({ providedIn: 'root' })
export class Catalogo {
  private readonly http = inject(HttpClient);
  private readonly copia = (globalThis as typeof globalThis & { CATALOGO_DEMO?: Instantanea }).CATALOGO_DEMO;
  readonly estatico = !!this.copia;
  readonly demo = signal(this.estatico);
  readonly editor = signal(false);
  readonly disponible = signal(this.estatico);
  private clave = '';

  comprobar(clave = ''): Observable<Acceso> {
    if (this.estatico) return of({ demo: true, editor: false });
    const headers: Record<string, string> = {};
    if (clave) headers['Authorization'] = 'Bearer ' + clave;
    return this.http.get<Acceso>(API + '/acceso', { headers }).pipe(tap(datos => {
      this.disponible.set(true);
      this.demo.set(datos.demo);
      this.editor.set(datos.editor);
      this.clave = datos.editor && !datos.demo ? clave : '';
    }));
  }

  salir(): void {
    this.clave = '';
    this.editor.set(false);
  }

  listar(categoria: Categoria) {
    const recurso = categoria.recurso;
    const origen = this.copia ? of(this.copia[recurso]) : this.http.get<Respuesta>(API + '/' + recurso);
    return origen.pipe(map(datos => {
      if (!Array.isArray(datos?.[recurso])) throw new Error('Colección no disponible');
      const permitidos = datos['campos'] as string[] | undefined;
      return {
        obras: datos[recurso] as Obra[],
        campos: permitidos ? campos.filter(c => permitidos.includes(c)) : campos
      };
    }));
  }

  guardar(categoria: Categoria, datos: Borrador, id?: number): Observable<Obra> {
    const url = API + '/' + categoria.recurso;
    return this.escribir<Obra>(id ? 'PUT' : 'POST', id ? url + '/' + id : url, datos);
  }

  borrar(categoria: Categoria, id: number): Observable<void> {
    return this.escribir<void>('DELETE', API + '/' + categoria.recurso + '/' + id);
  }

  private escribir<T>(metodo: string, url: string, body?: Borrador): Observable<T> {
    if (this.estatico || !this.editor()) return throwError(() => new HttpErrorResponse({ status: 401 }));
    const headers: Record<string, string> = {};
    if (this.clave) headers['Authorization'] = 'Bearer ' + this.clave;
    return this.http.request<T>(metodo, url, { body, headers }).pipe(tap({
      error: err => { if (err.status === 401) this.salir(); }
    }));
  }
}
