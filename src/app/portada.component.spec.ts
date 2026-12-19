import { TestBed } from '@angular/core/testing';
import { PortadaComponent } from './portada.component';

describe('Portada', () => {
  function mostrar(imagen: string | null) {
    const fixture = TestBed.createComponent(PortadaComponent);
    fixture.componentRef.setInput('obra', { id: 5, nombre: 'Duna', imagen });
    fixture.detectChanges();
    return { fixture, vista: fixture.nativeElement as HTMLElement };
  }

  it.each([null, 'http://example.org/portada.jpg'])('sustituye una portada ausente o insegura (%s)', imagen => {
    const { vista } = mostrar(imagen);
    expect(vista.querySelector('img')).toBeNull();
    expect(vista.querySelector('svg')).toBeTruthy();
  });

  it('adapta las imágenes del portfolio y ofrece una alternativa cuando no cargan', () => {
    const { fixture, vista } = mostrar('/assets/caratula.jpg');
    const imagen = vista.querySelector('img')!;
    expect(imagen.getAttribute('src')).toBe('assets/caratula.jpg');
    imagen.dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(vista.querySelector('svg')).toBeTruthy();
    expect(vista.querySelector('img')).toBeNull();
  });
});
