import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import Philosophy from "./Philosophy"
import "./index.css"
import "./auth.css"

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    {/^\/philosophy\/?$/.test(window.location.pathname) ? (
      <Philosophy />
    ) : (
      <App />
    )}
  </React.StrictMode>,
)
import "./modes.css"
import "./operations.css"
