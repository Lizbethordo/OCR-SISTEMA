import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:4000", // backend
});

// 👉 INTERCEPTOR JWT (CLAVE)
api.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});
