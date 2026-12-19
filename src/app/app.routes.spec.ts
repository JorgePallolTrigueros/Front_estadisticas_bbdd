import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API } from './catalogo';
import { routes } from './app.routes';
import { ListapelisComponent } from './listapelis/listapelis.component';
import { EstadisticaPelisComponent } from './estadistica-pelis/estadistica-pelis.component';

// Enlaces públicos anteriores a la unificación de los componentes.
const destinos = [
  ['pelis', 'pelis'],
  ['series', 'series'],
  ['libros', 'libros'],
  ['manga', 'mangas'],
  ['mangavose', 'manga_vose'],
  ['juegos', 'juegos'],
  ['juegosemulador', 'emuladores'],
  ['comics', 'comics'],
  ['animes', 'animes'],
  ['AnimeVose', 'anime_vose']
];

describe.each(destinos)('Rutas de %s', (sufijo, recurso) => {
  let router: RouterTestingHarness;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    http = TestBed.inject(HttpTestingController);
    router = await RouterTestingHarness.create();
  });

  afterEach(() => http.verify());

  it('carga únicamente el catálogo solicitado', async () => {
    await router.navigateByUrl('/lista' + sufijo, ListapelisComponent);
    http.expectOne({ method: 'GET', url: API + '/' + recurso })
      .flush({ [recurso]: [{ id: 1, nombre: 'Registro de prueba', autor: null }] });
    router.detectChanges();
    expect(router.routeNativeElement?.textContent).toContain('Registro de prueba');
  });

  it('admite estadísticas con la colección vacía', async () => {
    await router.navigateByUrl('/estadistica' + sufijo, EstadisticaPelisComponent);
    http.expectOne({ method: 'GET', url: API + '/' + recurso }).flush({ [recurso]: [] });
    router.detectChanges();
    expect(router.routeNativeElement?.textContent).not.toMatch(/NaN|Infinity|undefined/);
  });
});
