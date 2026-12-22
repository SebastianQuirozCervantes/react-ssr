# react-ssr

SSR con **React 19 sin Next.js**: Vite + Express 5, render con streaming (`renderToPipeableStream`) e hidratación
(`hydrateRoot`). Lista paginada de personajes de [The Rick and Morty API](https://rickandmortyapi.com/documentation),
con búsqueda por nombre.

## Cómo funciona

```
Primera carga
  Navegador ──GET /?page=2&name=rick──> Express (server.js)
                                          ├─ servidor/personajes.js ──> rickandmortyapi.com (con caché de 60 s)
                                          └─ React renderToPipeableStream(<App datos/>)
  Navegador <──HTML con las tarjetas + window.__DATOS__──┘
  hydrateRoot(...) con los mismos datos → la página queda interactiva

Navegación posterior (paginar, buscar, atrás/adelante)
  Navegador ──fetch /api/personajes?page=3──> Express (BFF) ──> rickandmortyapi.com
  React actualiza la lista sin recargar (useTransition asíncrono) y la URL con history.pushState
```

- **El navegador nunca llama a la API externa.** La primera página la arma el servidor y lo demás pasa por
  `/api/personajes` (BFF). Si la API pidiera una key (por ejemplo `Ocp-Apim-Subscription-Key` de Azure APIM),
  se define con `API_KEY_HEADER` y `API_KEY` y solo vive en el servidor.
- **Funciona sin JavaScript:** la paginación son enlaces `<a href="?page=N">` y la búsqueda es un `<form method="get">`.
  Con JavaScript, esos mismos enlaces paginan sin recargar.
- **Hidratación sin diferencias:** el servidor pasa los datos en `window.__DATOS__` (escapado para que un `</script>`
  en la búsqueda no rompa la página) y los números se formatean sin depender del ICU de cada entorno.
- **Status HTTP correctos:** 200, 404 si la página no existe y 502 si la API externa falla (con aviso y botón de reintento).

## Estructura

```
server.js                   Express: Vite en desarrollo, archivos de dist/ en producción, SSR y /api/personajes
servidor/personajes.js      Cliente de la API externa (solo servidor): normaliza, valida, timeout y caché
index.html                  Plantilla (<!--app-head--> y <!--app-html--> se reemplazan en el servidor)
src/entry-server.jsx        render() con renderToPipeableStream
src/entry-client.jsx        hydrateRoot()
src/App.jsx                 Lista, búsqueda y navegación del lado del cliente
src/componentes/            Tarjeta y Paginacion
src/url.js                  Helpers compartidos (URL, rango de páginas)
test/                       Vitest + supertest, y una API falsa para probar sin red
```

## Uso

Requiere Node 20 o superior.

```bash
npm install
npm run dev          # http://localhost:5173 (Vite con HMR)
npm test
npm run build        # dist/client y dist/server
npm start            # producción: NODE_ENV=production node server.js
```

Variables de entorno opcionales:

| Variable | Por defecto | Para qué |
|---|---|---|
| `PORT` | `5173` | Puerto del servidor |
| `API_BASE` | `https://rickandmortyapi.com/api` | Base de la API (útil para apuntar a la API falsa) |
| `API_KEY_HEADER` / `API_KEY` | — | Header y key que el servidor agrega a cada llamada a la API |

Detrás de un proxy corporativo, el `fetch` de Node no lee `HTTPS_PROXY` por sí solo: en Node 22.21 o superior,
arranca con `NODE_USE_ENV_PROXY=1`.

Sin acceso a internet, se puede usar la API falsa incluida (826 personajes, 20 por página, mismo formato):

```bash
node test/api-falsa.js
API_BASE=http://localhost:4010/api npm run dev
```
