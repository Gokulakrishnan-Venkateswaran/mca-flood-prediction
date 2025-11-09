import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import './styles.css'; // Changed to SCSS
import 'bootstrap/dist/css/bootstrap.min.css'; // Redundant if using CDN in index.html, but good practice if using local bootstrap

const container = document.getElementById("root")!;
const root = createRoot(container);
root.render(<App />);