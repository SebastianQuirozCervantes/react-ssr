import { useEffect, useRef, useState, useTransition } from "react"
import Paginacion from "./componentes/Paginacion.jsx"
import Tarjeta from "./componentes/Tarjeta.jsx"
import { hrefLista, leerUrl } from "./url.js"

/** Formato fijo (no toLocaleString): servidor y navegador pueden tener ICU distinto y romper la hidratación */
const miles = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".")
const tituloPara = ({ pagina, nombre }) => `${nombre ? `"${nombre}" · ` : ""}Personajes · página ${pagina}`

export default function App({ datosIniciales }) {
  const [datos, setDatos] = useState(datosIniciales)
  const [isPending, startTransition] = useTransition()
  const peticion = useRef(null)
  const lista = useRef(null)

  /** Pide la página al BFF (/api/personajes), nunca a la API externa. */
  function cargar({ pagina, nombre }, { push = true } = {}) {
    peticion.current?.abort()
    const ctrl = new AbortController()
    peticion.current = ctrl
    if (push) history.pushState(null, "", hrefLista({ pagina, nombre }))
    document.title = tituloPara({ pagina, nombre })

    // React 19: transición asíncrona; isPending queda en true hasta que termina
    startTransition(async () => {
      let nuevos
      try {
        const qs = new URLSearchParams({ page: String(pagina), name: nombre })
        const r = await fetch(`/api/personajes?${qs}`, { signal: ctrl.signal })
        nuevos = await r.json()
      } catch (e) {
        if (e.name === "AbortError") return
        nuevos = { items: [], pagina, paginas: 0, total: 0, nombre, error: "Sin conexión con el servidor. Intenta de nuevo." }
      }
      if (ctrl.signal.aborted) return
      startTransition(() => setDatos(nuevos))
      lista.current?.scrollIntoView({ block: "start", behavior: "smooth" })
    })
  }

  // Botones atrás/adelante del navegador
  useEffect(() => {
    const alVolver = () => cargar(leerUrl(location.search), { push: false })
    window.addEventListener("popstate", alVolver)
    return () => window.removeEventListener("popstate", alVolver)
  }, [])

  function buscar(e) {
    e.preventDefault()
    const nombre = String(new FormData(e.currentTarget).get("name") ?? "").trim()
    cargar({ pagina: 1, nombre })
  }

  const { items, pagina, paginas, total, nombre, error } = datos

  return (
    <div className="contenedor">
      <header className="cabecera">
        <h1>Personajes de Rick and Morty</h1>
        <p className="sub">React 19 con SSR (Vite + Express, sin Next). La primera página llega renderizada desde el servidor.</p>
        {/* Formulario GET real: sin JavaScript recarga con ?name=; con JavaScript pagina sin recargar */}
        <form className="buscador" method="get" action="/" role="search" onSubmit={buscar}>
          <label htmlFor="name">Buscar por nombre</label>
          <div className="buscador-fila">
            <input id="name" name="name" type="search" defaultValue={nombre} key={nombre} maxLength={60} placeholder="rick, morty, summer…" autoComplete="off" />
            <button type="submit">Buscar</button>
          </div>
        </form>
      </header>

      <main ref={lista} aria-busy={isPending} className={isPending ? "cargando" : undefined}>
        <p className="resumen" role="status">
          {error
            ? null
            : total > 0
              ? `${miles(total)} personajes${nombre ? ` para "${nombre}"` : ""} · página ${pagina} de ${paginas}`
              : null}
          {isPending ? " · cargando…" : null}
        </p>

        {error ? (
          <div className="aviso aviso-error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => cargar({ pagina, nombre }, { push: false })}>Reintentar</button>
          </div>
        ) : items.length === 0 ? (
          <div className="aviso">
            <p>{pagina > 1 ? `La página ${pagina} no existe.` : `No hay personajes${nombre ? ` llamados "${nombre}"` : ""}.`}</p>
            <a href="/" onClick={(e) => { e.preventDefault(); cargar({ pagina: 1, nombre: "" }) }}>Ver todos</a>
          </div>
        ) : (
          <ul className="grilla">
            {items.map((p, i) => (
              <Tarjeta key={p.id} personaje={p} prioridad={i < 4} />
            ))}
          </ul>
        )}

        <Paginacion pagina={pagina} paginas={paginas} nombre={nombre} onIr={(p) => cargar({ pagina: p, nombre })} />
      </main>

      <footer className="pie">
        Datos de <a href="https://rickandmortyapi.com" rel="noopener noreferrer">The Rick and Morty API</a>, consultados desde el servidor.
      </footer>
    </div>
  )
}
