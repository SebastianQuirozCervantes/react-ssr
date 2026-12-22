import fs from "node:fs/promises"
import path from "node:path"
import { Transform } from "node:stream"
import { fileURLToPath } from "node:url"
import express from "express"
import { crearFuentePersonajes, ErrorFuente, leerConsulta } from "./servidor/personajes.js"

const raiz = path.dirname(fileURLToPath(import.meta.url))
const ABORTAR_RENDER_MS = 10_000

const escaparHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])
/** JSON seguro dentro de <script>: evita cerrar la etiqueta con "</script>" o romper con U+2028/2029. */
const jsonEnScript = (v) => JSON.stringify(v).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029")

export function tituloPara({ pagina, nombre }) {
  return `${nombre ? `"${nombre}" · ` : ""}Personajes · página ${pagina}`
}

async function obtenerDatos(fuente, consulta) {
  try {
    const datos = await fuente.listar(consulta)
    const status = datos.total === 0 && consulta.pagina > 1 ? 404 : 200
    return { datos: { ...datos, error: null }, status }
  } catch (e) {
    console.error("[api]", e.message)
    const status = e instanceof ErrorFuente ? 502 : 500
    return { datos: { items: [], pagina: consulta.pagina, paginas: 0, total: 0, nombre: consulta.nombre, error: "No pudimos cargar los personajes. Intenta de nuevo en un momento." }, status }
  }
}

export async function crearServidor({ prod = process.env.NODE_ENV === "production", fuente = crearFuentePersonajes() } = {}) {
  const app = express()
  app.disable("x-powered-by")

  let vite
  let templateProd
  let renderProd
  if (prod) {
    templateProd = await fs.readFile(path.join(raiz, "dist/client/index.html"), "utf-8")
    renderProd = (await import("./dist/server/entry-server.js")).render
    app.use((await import("compression")).default())
  } else {
    const { createServer } = await import("vite")
    vite = await createServer({ root: raiz, server: { middlewareMode: true }, appType: "custom" })
    app.use(vite.middlewares)
  }

  // BFF: el navegador pagina contra este endpoint, nunca contra la API externa
  app.get("/api/personajes", async (req, res) => {
    const { datos, status } = await obtenerDatos(fuente, leerConsulta(req.query))
    res.status(datos.error ? status : 200).set("Cache-Control", "public, max-age=30").json(datos)
  })

  // SSR: la página llega con los datos ya renderizados (funciona sin JavaScript)
  app.get("/", async (req, res, next) => {
    try {
      const consulta = leerConsulta(req.query)
      let template, render
      if (prod) {
        template = templateProd
        render = renderProd
      } else {
        template = await vite.transformIndexHtml(req.originalUrl, await fs.readFile(path.join(raiz, "index.html"), "utf-8"))
        render = (await vite.ssrLoadModule("/src/entry-server.jsx")).render
      }

      const { datos, status } = await obtenerDatos(fuente, consulta)
      const head = `<title>${escaparHtml(tituloPara(consulta))}</title>\n    <script>window.__DATOS__=${jsonEnScript(datos)}</script>`
      const [antes, despues] = template.replace("<!--app-head-->", head).split("<!--app-html-->")

      let huboError = false
      const { pipe, abort } = render(datos, {
        onShellReady() {
          res.status(huboError ? 500 : status).set("Content-Type", "text/html; charset=utf-8")
          res.write(antes)
          const salida = new Transform({
            transform(chunk, enc, cb) {
              res.write(chunk, enc)
              cb()
            },
            flush(cb) {
              res.end(despues)
              cb()
            },
          })
          pipe(salida)
        },
        onShellError(e) {
          console.error("[ssr]", e)
          res.status(500).set("Content-Type", "text/html; charset=utf-8").send("<h1>Error al renderizar</h1>")
        },
        onError(e) {
          huboError = true
          console.error("[ssr]", e)
        },
      })
      setTimeout(abort, ABORTAR_RENDER_MS).unref()
    } catch (e) {
      vite?.ssrFixStacktrace(e)
      next(e)
    }
  })

  if (prod) {
    app.get("/index.html", (req, res) => res.redirect(301, "/")) // la plantilla cruda no se sirve
    // Recursos con hash: caché larga. `extensions: []` evita que sirva index.html en "/" (eso lo hace el SSR)
    app.use((await import("sirv")).default(path.join(raiz, "dist/client"), { extensions: [], immutable: true, maxAge: 31536000 }))
  }

  app.use((req, res) => res.status(404).type("text/plain").send("No encontrado"))
  return { app, vite }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const puerto = Number(process.env.PORT ?? 5173)
  const { app } = await crearServidor()
  app.listen(puerto, () => console.log(`Servidor en http://localhost:${puerto} (${process.env.NODE_ENV === "production" ? "producción" : "desarrollo"})`))
}
