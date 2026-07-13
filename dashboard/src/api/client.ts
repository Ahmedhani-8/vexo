import axios from "axios";

const API_BASE_URL = "/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
  withCredentials: true,
});

let csrfInitialized = false;

export async function initCsrf(): Promise<void> {
  if (csrfInitialized) return;
  await axios.get("/sanctum/csrf-cookie", { withCredentials: true });
  csrfInitialized = true;
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (!currentPath.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);
