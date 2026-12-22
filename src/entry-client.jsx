import { StrictMode } from "react"
import { hydrateRoot } from "react-dom/client"
import App from "./App.jsx"

// Hidrata el HTML que mandó el servidor con los mismos datos que usó para renderizarlo
hydrateRoot(
  document.getElementById("root"),
  <StrictMode>
    <App datosIniciales={window.__DATOS__} />
  </StrictMode>,
)
