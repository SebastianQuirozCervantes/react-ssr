import request from "supertest"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { crearServidor } from "../server.js"
import { crearFuentePersonajes } from "../servidor/personajes.js"
import { crearApiFalsa } from "./api-falsa.js"

let api, servidor, vite
beforeAll(async () => {
  api = crearApiFalsa().listen(0)
  const base = `http://127.0.0.1:${api.address().port}/api`
  ;({ app: servidor, vite } = await crearServidor({ prod: false, fuente: crearFuentePersonajes({ base }) }))
})
afterAll(async () => {
  await vite?.close()
  api?.close()
})

describe("SSR", () => {
  it("la primera página llega renderizada desde el servidor, con los datos para hidratar", async () => {
    const r = await request(servidor).get("/")
    expect(r.status).toBe(200)
    expect(r.text).toContain("<title>Personajes · página 1</title>")
    expect(r.text).toContain("Rick Sanchez")
    expect(r.text).toMatch(/826 personajes/)
    expect(r.text).toContain("window.__DATOS__=")
    expect(r.text).toContain('aria-current="page"')
  })

  it("respeta ?page y ?name", async () => {
    const r = await request(servidor).get("/?page=2&name=morty")
    expect(r.text).toContain("Morty Smith #18") // 2.ª página de los Morty
    expect(r.text).toContain("página 2 de")
  })

  it("una búsqueda con HTML no se inyecta en la página", async () => {
    const r = await request(servidor).get("/?name=%3C%2Fscript%3E%3Cimg%20src%3Dx%3E")
    expect(r.status).toBe(200)
    expect(r.text).not.toContain("</script><img")
    expect(r.text).toContain("\\u003c/script>")
  })

  it("página inexistente responde 404 con un aviso", async () => {
    const r = await request(servidor).get("/?page=999")
    expect(r.status).toBe(404)
    expect(r.text).toContain("La página 999 no existe.")
  })
})

describe("BFF /api/personajes", () => {
  it("devuelve la página normalizada", async () => {
    const r = await request(servidor).get("/api/personajes?page=3")
    expect(r.status).toBe(200)
    expect(r.body).toMatchObject({ pagina: 3, paginas: 42, total: 826, error: null })
    expect(r.body.items).toHaveLength(20)
    expect(r.body.items[0]).toHaveProperty("nombre")
  })

  it("si la API externa falla responde 502 con un mensaje", async () => {
    const { app, vite: v } = await crearServidor({ prod: false, fuente: { listar: async () => { const { ErrorFuente } = await import("../servidor/personajes.js"); throw new ErrorFuente(500) } } })
    const r = await request(app).get("/api/personajes")
    expect(r.status).toBe(502)
    expect(r.body.error).toMatch(/No pudimos cargar/)
    await v.close()
  })
})
