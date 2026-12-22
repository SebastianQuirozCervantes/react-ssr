import { esClicNormal, hrefLista, rangoPaginas } from "../url.js"

function Flecha({ destino, paginas, nombre, onIr, etiqueta, children }) {
  if (destino < 1 || destino > paginas) return <span className="pag-flecha" aria-disabled="true">{children}</span>
  return (
    <a className="pag-flecha" href={hrefLista({ pagina: destino, nombre })} onClick={onIr(destino)} aria-label={etiqueta}>
      {children}
    </a>
  )
}

/** Enlaces reales (<a href>): funcionan sin JavaScript; con JS, `onIr` evita recargar la página. */
export default function Paginacion({ pagina, paginas, nombre, onIr }) {
  if (paginas <= 1) return null
  const ir = (p) => (e) => {
    if (!esClicNormal(e)) return
    e.preventDefault()
    onIr(p)
  }
  const comun = { paginas, nombre, onIr: ir }

  return (
    <nav className="paginacion" aria-label="Paginación">
      <Flecha {...comun} destino={pagina - 1} etiqueta="Página anterior">‹ Anterior</Flecha>
      <ol>
        {rangoPaginas(pagina, paginas).map((p) =>
          typeof p === "string" ? (
            <li key={p} className="pag-salto" aria-hidden="true">…</li>
          ) : (
            <li key={p}>
              <a href={hrefLista({ pagina: p, nombre })} onClick={ir(p)} aria-current={p === pagina ? "page" : undefined}>
                {p}
              </a>
            </li>
          ),
        )}
      </ol>
      <Flecha {...comun} destino={pagina + 1} etiqueta="Página siguiente">Siguiente ›</Flecha>
    </nav>
  )
}
