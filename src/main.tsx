/**
 * src/main.tsx
 * ────────────
 * React application entry point for OmniViz.
 * Mounts the root App component into the DOM.
 * Wrapped in React.StrictMode for development warnings.
 */

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
