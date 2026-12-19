import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API } from '../catalogo';
import { EstadisticaPelisComponent } from './estadistica-pelis.component';

describe('Estadísticas', () => {
  const pelis = [
    { id: 1, nombre: 'Uno', autor: 'Pérez, Ana', anio: 2020, puntos: 0, duraciones: 110,
      generos: 'Acción; accion, Drama', paises: 'España', descripcion: 'Una aventura sobre el mar' },
    { id: 2, nombre: 'Dos', autor: 'Pérez, Ana', anio: 2005, puntos: 9, duraciones: null,
      generos: 'ACCIÓN', paises: 'España; Portugal', descripcion: 'Otra aventura' },
    { id: 3, nombre: 'Tres', autor: null, anio: 2020, puntos: null, duraciones: 90, generos: null }
  ];

  function cargar() {
    const fixture = TestBed.createComponent(EstadisticaPelisComponent);
    fixture.detectChanges();
    TestBed.inject(HttpTestingController).expectOne(API + '/pelis').flush({ pelis });
    fixture.detectChanges();
    return { fixture, estadisticas: fixture.componentInstance, vista: fixture.nativeElement as HTMLElement };
  }

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('calcula las medias con valores conocidos y ordena los años y las notas', () => {
    const { estadisticas } = cargar();
    const datos = estadisticas.datos;
    expect(datos.total).toBe(3);
    expect(datos.nota).toBe('4,5');
    expect(datos.duracion).toBe('100 min');
    expect(datos.anios).toEqual([
      { anio: 2005, total: 1, altura: 50 },
      { anio: 2020, total: 2, altura: 100 }
    ]);
    expect(datos.mejores.map(obra => obra.id)).toEqual([2, 1]);
    expect(datos.palabras).toEqual([['aventura', 2]]);
  });

  it('cuenta cada género una vez por título sin dividir los nombres de autores por comas', () => {
    const { estadisticas } = cargar();
    const grupos = estadisticas.datos.grupos;
    expect(grupos.find(g => g.clave === 'generos')?.filas).toEqual([
      { nombre: 'Acción', total: 2 }, { nombre: 'Drama', total: 1 }
    ]);
    expect(grupos.find(g => g.clave === 'autor')?.filas).toEqual([{ nombre: 'Pérez, Ana', total: 2 }]);
  });

  it('filtra los gráficos pulsando una barra y recupera las cifras sin repetir la consulta', () => {
    const { fixture, vista, estadisticas } = cargar();
    Array.from(vista.querySelectorAll('button')).find(b => b.textContent?.includes('Portugal'))!.click();
    fixture.detectChanges();
    expect(estadisticas.datos.total).toBe(1);
    expect(estadisticas.datos.nota).toBe('9');
    expect(estadisticas.datos.duracion).toBe('—');
    Array.from(vista.querySelectorAll('button')).find(b => b.textContent?.includes('Quitar filtro'))!.click();
    fixture.detectChanges();
    expect(estadisticas.datos.total).toBe(3);
    expect(estadisticas.filtro).toBe('');
  });
});
