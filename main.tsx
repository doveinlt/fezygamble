import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { setBaseUrl, setAuthTokenGetter } from "@workspace/api-client-react";

const base = import.meta.env.BASE_URL.replace(/\/$/, "");
// The Orval-generated client already uses paths like /api/auth/register
// (the OpenAPI server URL /api is baked into the generated paths).
// setBaseUrl should only provide the app's subpath prefix, not add /api again.
setBaseUrl(base || null);

// Supply JWT token from localStorage for API calls
setAuthTokenGetter(() => localStorage.getItem("token"));

createRoot(document.getElementById("root")!).render(<App />);
