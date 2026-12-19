import { Routes } from '@angular/router';
import { categorias } from './catalogo';
import { HomeComponent } from './home/home.component';
import { ListapelisComponent } from './listapelis/listapelis.component';
import { EstadisticaPelisComponent } from './estadistica-pelis/estadistica-pelis.component';

export const routes: Routes = [
  { path: '', component: HomeComponent, title: 'Fotograma · Mi colección' },
  ...categorias.flatMap(categoria => [
    { path: 'lista' + categoria.ruta, component: ListapelisComponent,
      title: categoria.nombre + ' · Fotograma', data: { categoria } },
    { path: 'estadistica' + categoria.ruta, component: EstadisticaPelisComponent,
      title: 'Estadísticas de ' + categoria.nombre + ' · Fotograma', data: { categoria } }
  ]),
  { path: '**', redirectTo: '' }
];
