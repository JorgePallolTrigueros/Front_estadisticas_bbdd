import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API, Catalogo, categorias, media, normalizar } from './catalogo';

describe('Catálogo y permisos', () => {
  const categoria = categorias.find(c => c.recurso === 'pelis')!;
  const pelicula = { id: 8, nombre: 'Duna' };

  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.inject(HttpTestingController).verify();
  });

  it('solo usa la clave de edición al comprobar el acceso y al escribir', () => {
    const servicio = TestBed.inject(Catalogo);
    const http = TestBed.inject(HttpTestingController);
    servicio.comprobar('prueba').subscribe();
    const acceso = http.expectOne({ method: 'GET', url: API + '/acceso' });
    expect(acceso.request.headers.get('Authorization')).toBe('Bearer prueba');
    acceso.flush({ editor: true, demo: false });

    servicio.listar(categoria).subscribe();
    const lectura = http.expectOne(API + '/pelis');
    expect(lectura.request.headers.has('Authorization')).toBe(false);
    lectura.flush({ pelis: [pelicula] });

    servicio.guardar(categoria, { nombre: 'Duna II' }, 8).subscribe({ error: () => {} });
    const cambio = http.expectOne({ method: 'PUT', url: API + '/pelis/8' });
    expect(cambio.request.headers.get('Authorization')).toBe('Bearer prueba');
    cambio.flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(servicio.editor()).toBe(false);
  });

  it('bloquea las escrituras sin permisos antes de enviar peticiones', async () => {
    const servicio = TestBed.inject(Catalogo);
    await expect(firstValueFrom(servicio.borrar(categoria, 8))).rejects.toMatchObject({ status: 401 });
    await expect(firstValueFrom(servicio.guardar(categoria, pelicula))).rejects.toMatchObject({ status: 401 });
  });

  it('admite una copia local de solo lectura sin contactar con la API', async () => {
    vi.stubGlobal('CATALOGO_DEMO', { pelis: { pelis: [pelicula], campos: ['id', 'nombre', 'otro'] } });
    const servicio = TestBed.inject(Catalogo);
    expect(await firstValueFrom(servicio.comprobar())).toEqual({ editor: false, demo: true });
    const respuesta = await firstValueFrom(servicio.listar(categoria));
    expect(respuesta).toEqual({ obras: [pelicula], campos: ['nombre'] });
    await expect(firstValueFrom(servicio.borrar(categoria, 8))).rejects.toMatchObject({ status: 401 });
  });

  it('distingue una colección vacía de una respuesta sin la categoría solicitada', async () => {
    const servicio = TestBed.inject(Catalogo);
    const resultado = firstValueFrom(servicio.listar(categoria));
    TestBed.inject(HttpTestingController).expectOne(API + '/pelis').flush({ series: [] });
    await expect(resultado).rejects.toThrow();
  });
});

describe('Preparación de datos', () => {
  it('la media incluye el cero y descarta valores ausentes o no finitos', () => {
    expect(media([0, null, 2, NaN, Infinity])).toBe(1);
    expect(media([undefined, null])).toBeNull();
    expect(media([])).toBeNull();
  });

  it('normaliza mayúsculas, tildes y valores vacíos para las búsquedas', () => {
    expect(normalizar('  CÓMIC  ')).toBe('comic');
    expect(normalizar(null)).toBe('');
  });
});
