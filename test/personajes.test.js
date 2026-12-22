import { describe, expect, it, vi } from "vitest"
import { crearFuentePersonajes, ErrorFuente, leerConsulta, normalizarPersonaje } from "../servidor/personajes.js"
import { personajes } from "./api-falsa.js"

const respuesta = (status, cuerpo) => ({ status, ok: status >= 200 && status < 300, json: async () => cuerpo })

describe("leerConsulta", () => {
  it("acota página y nombre", () => {
    expect(leerConsulta({})).toEqual({ pagina: 1, nombre: "" })
    expect(leerConsulta({ page: "-3", name: "  rick " })).toEqual({ pagina: 1, nombre: "rick" })
    expect(leerConsulta({ page: "abc" }).pagina).toBe(1)
    expect(leerConsulta({ page: "99999999" }).pagina).toBe(10000)
    expect(leerConsulta({ name: "x".repeat(200) }).nombre).toHaveLength(60)
  })
})

describe("crearFuentePersonajes", () => {
  it("normaliza la respuesta y arma la URL con page y name", async () => {
    const fetchImpl = vi.fn(async () => respuesta(200, { info: { count: 826, pages: 42 }, results: personajes.slice(0, 20) }))
    const f = crearFuentePersonajes({ base: "https://api.test/api", fetchImpl })
    const r = await f.listar({ pagina: 2, nombre: "rick" })
    expect(String(fetchImpl.mock.calls[0][0])).toBe("https://api.test/api/character?page=2&name=rick")
    expect(r).toMatchObject({ pagina: 2, paginas: 42, total: 826, nombre: "rick" })
    expect(r.items[0]).toEqual(normalizarPersonaje(personajes[0]))
    expect(r.items[0]).toMatchObject({ nombre: "Rick Sanchez", episodios: 1, origen: "unknown" })
  })

  it("404 de la API = lista vacía (sin resultados o página inexistente)", async () => {
    const f = crearFuentePersonajes({ fetchImpl: async () => respuesta(404, { error: "There is nothing here" }) })
    expect(await f.listar({ pagina: 1, nombre: "zzz" })).toEqual({ items: [], pagina: 1, paginas: 0, total: 0, nombre: "zzz" })
  })

  it("otros errores y fallas de red lanzan ErrorFuente", async () => {
    await expect(crearFuentePersonajes({ fetchImpl: async () => respuesta(500, {}) }).listar({ pagina: 1, nombre: "" })).rejects.toBeInstanceOf(ErrorFuente)
    const caida = crearFuentePersonajes({ fetchImpl: async () => { throw new Error("ECONNREFUSED") } })
    await expect(caida.listar({ pagina: 1, nombre: "" })).rejects.toMatchObject({ status: 504 })
  })

  it("cachea por URL durante el TTL", async () => {
    let t = 0
    const fetchImpl = vi.fn(async () => respuesta(200, { info: { count: 1, pages: 1 }, results: [personajes[0]] }))
    const f = crearFuentePersonajes({ fetchImpl, ttlMs: 1000, ahora: () => t })
    await f.listar({ pagina: 1, nombre: "" })
    await f.listar({ pagina: 1, nombre: "" })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    t = 2000
    await f.listar({ pagina: 1, nombre: "" })
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})
