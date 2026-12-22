import { StrictMode } from "react"
import { renderToPipeableStream } from "react-dom/server"
import App from "./App.jsx"

/** Renderiza la app con streaming (React 19). `opciones` son las de renderToPipeableStream. */
export function render(datos, opciones) {
  return renderToPipeableStream(
    <StrictMode>
      <App datosIniciales={datos} />
    </StrictMode>,
    opciones,
  )
}
