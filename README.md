# Fotograma

Fotograma organiza películas, series, anime, libros, cómics, manga y videojuegos en un catálogo personal. El resumen muestra las obras mejor valoradas y el tamaño de cada colección. En la vista de estadísticas puedes pulsar una barra para comparar géneros, países, autorías o plataformas.

La demo incluye **67 obras ficticias en 10 colecciones**, con 12 carteles SVG locales. Prueba a buscar `orbita` en Películas para encontrar *Órbita de sal*. El buscador admite palabras sin tilde y combina el título con la autoría.

## Probar la demo local

Necesitas Git, npm y una versión de Node.js compatible con Angular 22 y TypeScript 6. El proyecto admite Node 22 desde 22.22.3, Node 24 desde 24.15.0 y Node 26.

Coloca este repositorio y [Back_Estadisticas_bbbd](https://github.com/JorgePallolTrigueros/Back_Estadisticas_bbbd) en la misma carpeta. Para probar los cambios antes de su integración, añade `--branch fix/estadisticas` después de `git clone` en los dos comandos. Si ya tienes ambos repositorios en la versión que quieres probar, empieza en `cd Front_estadisticas_bbdd`.

```sh
git clone https://github.com/JorgePallolTrigueros/Front_estadisticas_bbdd.git
git clone https://github.com/JorgePallolTrigueros/Back_Estadisticas_bbbd.git
cd Front_estadisticas_bbdd
npm ci --ignore-scripts
npm run build
cd ../Back_Estadisticas_bbbd
npm ci --ignore-scripts
npm run demo
```

Abre [Fotograma](http://127.0.0.1:8081/) o la [documentación de la API](http://127.0.0.1:8081/docs/). Esta demo permite añadir, editar y eliminar obras en una base SQLite en memoria. Al reiniciar el servidor se recupera el catálogo de ejemplo. Para detenerlo, pulsa `Ctrl+C`.

Si aparece la documentación en la página principal, comprueba que existe `Front_estadisticas_bbdd/dist/barras-frontend/browser/index.html` y reinicia el servidor.

## Desarrollo y datos propios

Con la API en ejecución, abre otra terminal en la raíz de este proyecto y ejecuta `npm start`. Angular sirve la interfaz en [localhost:4200](http://localhost:4200/) y consulta `http://localhost:8081/v1`. La compilación de producción usa `/v1` en el mismo origen. La configuración está en [catalogo.ts](src/app/catalogo.ts).

Para usar MySQL, sigue la [configuración del backend](https://github.com/JorgePallolTrigueros/Back_Estadisticas_bbbd#usar-mysql) y ejecuta `npm start` en ese repositorio. La API indica qué campos se pueden editar en cada colección. Para habilitar la edición, configura `ADMIN_TOKEN` en el servidor e introduce la clave en **Acceso de edición**. La interfaz la conserva en memoria hasta salir de edición o recargar la página. Mantén las credenciales fuera del código y de los archivos publicados.

## Copia estática para el portfolio

La versión de solo lectura permite recorrer las fichas y filtrar los gráficos sin mantener activa la API.

1. Ejecuta `npm run build` en este repositorio y copia el contenido de `dist/barras-frontend/browser/` a una carpeta de publicación independiente. Conserva la carpeta `assets/`.
2. En `Back_Estadisticas_bbbd`, ejecuta `npm run exportar`. Copia el archivo generado `catalogo-demo.js` junto al `index.html` de la carpeta de publicación. La exportación siempre usa los datos ficticios iniciales.
3. Si se sirve desde una subcarpeta, sustituye `<base href="/">` por `<base href="./">` en la copia de `index.html`. Inserta la siguiente línea justo antes de los scripts de Angular.

```html
<script src="catalogo-demo.js"></script>
```

Sirve la copia por HTTP o HTTPS. El script proporciona los datos a través de `globalThis.CATALOGO_DEMO`. La interfaz muestra **Solo lectura** y mantiene la navegación mediante rutas como `#/listapelis` y `#/estadisticapelis`. El enlace de vuelta al portfolio apunta a `../../proyectos.html`. Ajusta esa ruta si cambias la ubicación de la demo.

## Pruebas

Ejecuta estos comandos en la raíz del frontend.

```sh
npm test -- --watch=false
npm test -- --watch=false --coverage --coverage-reporters=text-summary
npm audit
npm run build
```

Las pruebas usan Vitest, jsdom y peticiones HTTP simuladas. Cubren las 20 rutas de catálogo y estadísticas, búsquedas, paginación, edición, permisos, portadas, cálculos, errores de conexión y la copia estática.
