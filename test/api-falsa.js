/**
 * Imitación local de https://rickandmortyapi.com/api/character para probar sin red:
 * 826 personajes, 20 por página, filtro `name`, 404 {"error":"There is nothing here"} sin resultados.
 * Uso: node test/api-falsa.js  →  API_BASE=http://localhost:4010/api npm run dev
 */
import express from "express"

const NOMBRES = ["Rick Sanchez", "Morty Smith", "Summer Smith", "Beth Smith", "Jerry Smith", "Birdperson", "Squanchy", "Mr. Meeseeks"]
const ESTADOS = ["Alive", "Dead", "unknown"]
export const personajes = Array.from({ length: 826 }, (_, i) => ({
  id: i + 1,
  name: `${NOMBRES[i % NOMBRES.length]}${i >= NOMBRES.length ? ` #${i + 1}` : ""}`,
  status: ESTADOS[i % 3],
  species: i % 4 ? "Human" : "Alien",
  gender: i % 2 ? "Female" : "Male",
  origin: { name: i % 5 ? "Earth (C-137)" : "unknown" },
  location: { name: "Citadel of Ricks" },
  image: `/img/${i + 1}.svg`,
  episode: Array.from({ length: (i % 7) + 1 }, (_, e) => `ep/${e}`),
}))

export function crearApiFalsa() {
  const app = express()
  app.get("/api/character", (req, res) => {
    const nombre = String(req.query.name ?? "").toLowerCase()
    const lista = nombre ? personajes.filter((p) => p.name.toLowerCase().includes(nombre)) : personajes
    const paginas = Math.ceil(lista.length / 20)
    const pagina = Number(req.query.page ?? 1)
    if (!lista.length || pagina < 1 || pagina > paginas) return res.status(404).json({ error: "There is nothing here" })
    // Como la API real, las imágenes van con URL absoluta (el navegador las pide directo a la API)
    const origen = `${req.protocol}://${req.get("host")}`
    const results = lista.slice((pagina - 1) * 20, pagina * 20).map((p) => ({ ...p, image: origen + p.image }))
    res.json({ info: { count: lista.length, pages: paginas }, results })
  })
  app.get("/img/:id.svg", (req, res) => {
    const h = (Number(req.params.id) * 47) % 360
    res.type("image/svg+xml").send(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect width="300" height="300" fill="hsl(${h} 55% 45%)"/><text x="150" y="170" font-size="64" text-anchor="middle" fill="#fff" font-family="sans-serif">${req.params.id}</text></svg>`)
  })
  return app
}

if (process.argv[1]?.endsWith("api-falsa.js")) {
  const puerto = Number(process.env.PORT ?? 4010)
  crearApiFalsa().listen(puerto, () => console.log(`API falsa en http://localhost:${puerto}/api`))
}
