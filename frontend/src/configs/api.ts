import axios from "axios";

const api = axios.create({
  baseURL: (window as any).__ENV__?.BASE_URL || "http://localhost:3000",
  withCredentials: true,
});

export default api;