import axios from "axios";

const api = axios.create({
  baseURL:
    (window as any).__ENV__?.BASE_URL ||
    import.meta.env.VITE_BASE_URL ||
    "http://localhost:3001",
  withCredentials: true,
});

export default api;