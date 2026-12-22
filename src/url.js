/** Utilidades compartidas entre servidor y navegador para la URL de la lista (`?page=2&name=rick`). */
export function hrefLista({ pagina = 1, nombre = "" } = {}) {
  const p = new URLSearchParams()
  if (pagina > 1) p.set("page", String(pagina))
  if (nombre) p.set("name", nombre)
  const qs = p.toString()
  return qs ? `/?${qs}` : "/"
}

export function leerUrl(search) {
  const p = new URLSearchParams(search)
  const n = Number.parseInt(p.get("page") ?? "1", 10)
  return { pagina: Number.isFinite(n) && n > 0 ? n : 1, nombre: (p.get("name") ?? "").trim() }
}

/** Páginas a mostrar: 1 … 4 5 6 … 42 */
export function rangoPaginas(actual, total, vecinos = 1) {
  if (total <= 0) return []
  const ps = new Set([1, total])
  for (let i = actual - vecinos; i <= actual + vecinos; i++) if (i >= 1 && i <= total) ps.add(i)
  const orden = [...ps].sort((a, b) => a - b)
  const res = []
  orden.forEach((p, i) => {
    if (i > 0 && p - orden[i - 1] > 1) res.push(p - orden[i - 1] === 2 ? p - 1 : `…${p}`)
    res.push(p)
  })
  return res
}

export const esClicNormal = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
