import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./app";
import { SocProvider } from "./store/useSocStore";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <SocProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </SocProvider>
  </React.StrictMode>
);
