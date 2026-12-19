import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API, Catalogo } from '../catalogo';
import { ListapelisComponent } from './listapelis.component';

describe('Catálogo', () => {
  const pelis = Array.from({ length: 12 }, (_, i) => ({
    id: i + 1,
    nombre: i < 9 ? 'Clásico ' + i : 'Acción ' + i,
    autor: i === 9 ? 'María' : null,
    imagen: null,
    descripcion: null
  }));

  function cargar() {
    const fixture = TestBed.createComponent(ListapelisComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url: API + '/pelis' }).flush({ pelis });
    fixture.detectChanges();
    return { lista: fixture.componentInstance, fixture, http };
  }

  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.inject(HttpTestingController).verify();
  });

  it('vuelve a la primera página al buscar desde la segunda sin pedir los datos otra vez', () => {
    const { lista, http } = cargar();
    expect(lista.paginasTotales).toBe(2);
    lista.cambiarPagina(2);
    expect(lista.paginaActual).toBe(2);
    lista.busquedaNombre = 'accion';
    lista.filtrarBusqueda();
    expect(lista.paginaActual).toBe(1);
    expect(lista.paginasTotales).toBe(1);
    expect(lista.registrosPaginados.map(r => r.id)).toEqual([10, 11, 12]);
    http.expectNone(() => true);
  });

  it('combina el nombre y el autor aunque haya autores nulos o con tilde', () => {
    const { lista } = cargar();
    lista.busquedaAutor = ' MARIA ';
    lista.busquedaNombre = 'ACCIÓN';
    lista.filtrarBusqueda();
    expect(lista.registrosPaginados.map(r => r.id)).toEqual([10]);
    lista.busquedaNombre = 'clásico';
    lista.filtrarBusqueda();
    expect(lista.registrosPaginados).toHaveLength(0);
    lista.busquedaNombre = lista.busquedaAutor = '';
    lista.filtrarBusqueda();
    expect(lista.registrosPaginados).toHaveLength(9);
  });

  it('ofrece reintentar si la API falla', () => {
    const fixture = TestBed.createComponent(ListapelisComponent);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(API + '/pelis').flush(null, { status: 500, statusText: 'Error' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('Reintentar');
  });

  function abrirEditor() {
    TestBed.inject(Catalogo).editor.set(true);
    const escenario = cargar();
    const dialogo = escenario.fixture.nativeElement.querySelector('dialog');
    Object.defineProperties(dialogo, {
      showModal: { value: vi.fn() },
      close: { value: vi.fn() }
    });
    return escenario;
  }

  it('no envía un título vacío ni una imagen sin HTTPS', () => {
    const { lista, http } = abrirEditor();
    lista.crear();
    lista.borrador.nombre = ' ';
    lista.guardar();
    expect(lista.error).toContain('título');
    lista.borrador = { nombre: 'Duna', imagen: 'http://example.org/portada.jpg' };
    lista.guardar();
    expect(lista.error).toContain('https://');
    http.expectNone(() => true);
  });

  it('acota los cambios de página y permite ordenar por título antes de paginar', () => {
    const { lista } = cargar();
    lista.cambiarPagina(-1);
    expect(lista.paginaActual).toBe(1);
    lista.cambiarPagina(999);
    expect(lista.paginaActual).toBe(2);
    lista.orden = 'titulo';
    lista.filtrarBusqueda();
    expect(lista.registrosPaginados[0].nombre).toBe('Acción 10');
    expect(lista.paginaActual).toBe(1);
  });

  it('solo envía una petición al crear y muestra el registro que devuelve el servidor', () => {
    const { lista, http } = abrirEditor();
    lista.crear();
    lista.borrador.nombre = 'Nueva película';
    lista.guardar();
    lista.guardar();
    const solicitud = http.expectOne({ method: 'POST', url: API + '/pelis' });
    expect(solicitud.request.body.nombre).toBe('Nueva película');
    solicitud.flush({ id: 13, nombre: 'Nueva película', autor: null }, { status: 201, statusText: 'Created' });
    lista.busquedaNombre = 'Nueva película';
    lista.filtrarBusqueda();
    expect(lista.registrosPaginados.map(r => r.id)).toEqual([13]);
  });

  it('mantiene el registro original ante un error y admite reintentar la edición', () => {
    const { lista, http } = abrirEditor();
    lista.verDetalles(1);
    lista.editar();
    lista.borrador.nombre = 'Actualizada';
    lista.guardar();
    const destino = { method: 'PUT', url: API + '/pelis/1' };
    const solicitud = http.expectOne(destino);
    expect(solicitud.request.body.nombre).toBe('Actualizada');
    solicitud.flush(null, { status: 500, statusText: 'Error' });
    expect(lista.registrosPaginados[0].nombre).toBe('Clásico 0');
    lista.guardar();
    http.expectOne(destino).flush({ ...pelis[0], nombre: 'Actualizada' });
    expect(lista.registrosPaginados[0].nombre).toBe('Actualizada');
  });

  it('no borra si se cancela y reajusta la página al eliminar el último elemento visible', () => {
    const { lista, http } = abrirEditor();
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValue(true);
    lista.cambiarPagina(2);
    lista.verDetalles(10);
    lista.borrar();
    expect(confirmar).toHaveBeenCalledOnce();
    http.expectNone(() => true);
    for (const id of [10, 11, 12]) {
      lista.verDetalles(id);
      lista.borrar();
      http.expectOne({ method: 'DELETE', url: API + '/pelis/' + id })
        .flush(null, { status: 204, statusText: 'No Content' });
    }
    expect(lista.paginaActual).toBe(1);
    expect(lista.paginasTotales).toBe(1);
    expect(lista.registrosPaginados).toHaveLength(9);
  });
});
