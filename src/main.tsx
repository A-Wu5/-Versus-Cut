import React from "react";
import ReactDOM from "react-dom/client";
// Fonts for the VS lettering and the player names (bundled, so exports work offline)
import "@fontsource/jersey-25";
import "@fontsource/bebas-neue";
import "@fontsource/anton";
import "@fontsource/russo-one";
import "@fontsource/orbitron";
import "@fontsource/bangers";
import "@fontsource/permanent-marker";
import "@fontsource/press-start-2p";
import App from "./App";
import "./index.css";
import { Analytics } from "@vercel/analytics/react";

import React from "react";
import ReactDOM from "react-dom/client";
// Fonts for the VS lettering and the player names (bundled, so exports work offline)
import "@fontsource/jersey-25";
import "@fontsource/bebas-neue";
import "@fontsource/anton";
import "@fontsource/russo-one";
import "@fontsource/orbitron";
import "@fontsource/bangers";
import "@fontsource/permanent-marker";
import "@fontsource/press-start-2p";
import App from "./App";
import "./index.css";
import { Analytics } from "@vercel/analytics/react";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
    ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
      <Analytics />
    </React.StrictMode>
    , )
  </React.StrictMode>,
);
