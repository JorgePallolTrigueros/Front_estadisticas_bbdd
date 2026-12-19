import { HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AppComponent } from './app.component';
import { API } from './catalogo';

describe('Fotograma', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.inject(HttpTestingController).verify();
  });

  it('identifica la demo y muestra los tres apartados de navegación', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne({ method: 'GET', url: API + '/acceso' }).flush({ demo: true, editor: true });
    fixture.detectChanges();
    const cabecera: HTMLElement = fixture.nativeElement.querySelector('header');
    expect(cabecera.textContent).toContain('Fotograma');
    expect(cabecera.textContent).toContain('Demo local');
    expect(Array.from(cabecera.querySelectorAll('nav a'), a => a.textContent?.trim()))
      .toEqual(['Resumen', 'Catálogo', 'Estadísticas']);
  });

  it('limpia la clave y evita envíos simultáneos al solicitar acceso', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const http = TestBed.inject(HttpTestingController);
    http.expectOne(API + '/acceso').flush({ demo: false, editor: false });
    fixture.detectChanges();
    const campo: HTMLInputElement = fixture.nativeElement.querySelector('input[type=password]');
    const dialogo: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    campo.value = 'prueba';
    fixture.componentInstance.comprobar(dialogo, campo);
    fixture.componentInstance.comprobar(dialogo, campo);
    expect(campo.value).toBe('');
    const peticion = http.expectOne(API + '/acceso');
    expect(peticion.request.headers.get('Authorization')).toBe('Bearer prueba');
    peticion.flush({ demo: false, editor: false });
    fixture.detectChanges();
    expect(dialogo.querySelector('[role=alert]')?.textContent).toContain('Clave');
  });

  it('ofrece volver al portfolio y omite los controles de acceso en la copia estática', () => {
    vi.stubGlobal('CATALOGO_DEMO', {});
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const vista: HTMLElement = fixture.nativeElement;
    expect(vista.textContent).toContain('Solo lectura');
    expect(vista.querySelector('a[href$="proyectos.html"]')).toBeTruthy();
    expect(vista.querySelector('input[type=password]')).toBeNull();
  });
});
