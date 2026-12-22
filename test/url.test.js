import { describe, expect, it } from "vitest"
import { hrefLista, leerUrl, rangoPaginas } from "../src/url.js"

describe("url", () => {
  it("hrefLista omite valores por defecto", () => {
    expect(hrefLista({ pagina: 1, nombre: "" })).toBe("/")
    expect(hrefLista({ pagina: 3, nombre: "rick sanchez" })).toBe("/?page=3&name=rick+sanchez")
  })
  it("leerUrl", () => {
    expect(leerUrl("?page=4&name=morty")).toEqual({ pagina: 4, nombre: "morty" })
    expect(leerUrl("?page=0")).toEqual({ pagina: 1, nombre: "" })
  })
  it("rangoPaginas con saltos", () => {
    expect(rangoPaginas(1, 1)).toEqual([1])
    expect(rangoPaginas(5, 42)).toEqual([1, "…4", 4, 5, 6, "…42", 42])
    expect(rangoPaginas(3, 42)).toEqual([1, 2, 3, 4, "…42", 42])
    expect(rangoPaginas(42, 42)).toEqual([1, "…41", 41, 42])
  })
})
