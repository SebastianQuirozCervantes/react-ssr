/**
 * Acceso a la API pública de Rick and Morty. SOLO corre en el servidor: el navegador nunca la llama directo.
 * Si la API necesitara una key (por ejemplo `Ocp-Apim-Subscription-Key` de Azure APIM), se configura con
 * API_KEY_HEADER y API_KEY y se agrega aquí, así que nunca llega al bundle del navegador.
 */
const BASE = process.env.API_BASE ?? "https://rickandmortyapi.com/api"
const MAX_PAGINA = 10_000
const MAX_NOMBRE = 60

export class ErrorFuente extends Error {
  constructor(status, mensaje = `La API respondió ${status}`) {
    super(mensaje)
    this.status = status
  }
}

/** Normaliza y acota lo que llega por query string (`?page=2&name=rick`). */
export function leerConsulta(query = {}) {
  const n = Number.parseInt(String(query.page ?? "1"), 10)
  const pagina = Number.isFinite(n) ? Math.min(Math.max(n, 1), MAX_PAGINA) : 1
  const nombre = String(query.name ?? "").trim().slice(0, MAX_NOMBRE)
  return { pagina, nombre }
}

export const normalizarPersonaje = (p) => ({
  id: p.id,
  nombre: p.name,
  estado: p.status,
  especie: p.species,
  genero: p.gender,
  imagen: p.image,
  origen: p.origin?.name ?? null,
  ubicacion: p.location?.name ?? null,
  episodios: Array.isArray(p.episode) ? p.episode.length : 0,
})

export function crearFuentePersonajes({
  base = BASE,
  fetchImpl = globalThis.fetch,
  ttlMs = 60_000,
  timeoutMs = 8_000,
  maxEntradas = 500,
  ahora = () => Date.now(),
} = {}) {
  const cache = new Map()
  const headerKey = process.env.API_KEY_HEADER
  const key = process.env.API_KEY

  async function listar({ pagina, nombre }) {
    const url = new URL(`${base.replace(/\/$/, "")}/character`)
    url.searchParams.set("page", String(pagina))
    if (nombre) url.searchParams.set("name", nombre)

    const enCache = cache.get(url.href)
    if (enCache && enCache.vence > ahora()) return enCache.valor

    const headers = { accept: "application/json" }
    if (headerKey && key) headers[headerKey] = key

    let r
    try {
      r = await fetchImpl(url, { headers, signal: AbortSignal.timeout(timeoutMs) })
    } catch (e) {
      throw new ErrorFuente(504, `No se pudo contactar la API: ${e.message}`)
    }

    let valor
    if (r.status === 404) {
      // La API responde 404 cuando la búsqueda no tiene resultados o la página no existe
      valor = { items: [], pagina, paginas: 0, total: 0, nombre }
    } else if (!r.ok) {
      throw new ErrorFuente(r.status)
    } else {
      const j = await r.json()
      valor = {
        items: (j.results ?? []).map(normalizarPersonaje),
        pagina,
        paginas: j.info?.pages ?? 0,
        total: j.info?.count ?? 0,
        nombre,
      }
    }

    if (cache.size >= maxEntradas) cache.delete(cache.keys().next().value)
    cache.set(url.href, { valor, vence: ahora() + ttlMs })
    return valor
  }

  return { listar }
}
