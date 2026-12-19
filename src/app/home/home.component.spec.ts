import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API, categorias } from '../catalogo';
import { HomeComponent } from './home.component';

describe('Resumen de la colección', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('conserva las colecciones disponibles si una falla y calcula la media por obra', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    const obras: Record<string, object[]> = {
      pelis: [{ id: 1, nombre: 'Duna', puntos: 9 }, { id: 2, nombre: 'Solaris', puntos: 6 }],
      libros: [{ id: 1, nombre: 'Ficciones', puntos: 3 }, { id: 2, nombre: 'Rayuela', puntos: null }]
    };
    for (const { recurso } of categorias) {
      const consulta = http.expectOne({ method: 'GET', url: API + '/' + recurso });
      if (recurso === 'mangas') consulta.flush(null, { status: 500, statusText: 'Error' });
      else consulta.flush({ [recurso]: obras[recurso] ?? [] });
    }
    fixture.detectChanges();
    const resumen = fixture.componentInstance;
    expect(resumen.fallos).toBe(1);
    expect(resumen.total).toBe(4);
    expect(resumen.nota).toBe('6');
    expect(resumen.favoritas.map(f => f.obra.nombre)).toEqual(['Duna', 'Solaris', 'Ficciones']);
    const vista: HTMLElement = fixture.nativeElement;
    expect(vista.querySelector('[role=alert]')?.textContent).toContain('Reintentar');
    expect(vista.querySelector('a.favorita[href="/listalibros?id=1"]')?.textContent).toContain('Ficciones');
  });

  it('vuelve a consultar las categorías si se recupera la conexión', () => {
    const fixture = TestBed.createComponent(HomeComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    for (const { recurso } of categorias) {
      http.expectOne(API + '/' + recurso).flush(null, { status: 503, statusText: 'Unavailable' });
    }
    fixture.detectChanges();
    const vista: HTMLElement = fixture.nativeElement;
    vista.querySelector<HTMLButtonElement>('[role=alert] button')!.click();
    for (const { recurso } of categorias) {
      http.expectOne(API + '/' + recurso).flush({ [recurso]: [] });
    }
    fixture.detectChanges();
    expect(vista.querySelector('[role=alert]')).toBeNull();
    expect(fixture.componentInstance.nota).toBe('—');
    expect(fixture.componentInstance.total).toBe(0);
  });
});
